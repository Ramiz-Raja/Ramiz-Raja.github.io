"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Stadium } from "./Stadium";
import { ease, lerp, stage, windowStore } from "./stage";

type Key = { p: [number, number, number]; l: [number, number, number]; fov: number };

const mix = (a: Key, b: Key, t: number): Key => ({
  p: [lerp(a.p[0], b.p[0], t), lerp(a.p[1], b.p[1], t), lerp(a.p[2], b.p[2], t)],
  l: [lerp(a.l[0], b.l[0], t), lerp(a.l[1], b.l[1], t), lerp(a.l[2], b.l[2], t)],
  fov: lerp(a.fov, b.fov, t),
});

const TUNNEL: Key = { p: [0, 1.75, 70], l: [0, 2.4, 20], fov: 58 };

function shots(narrow: boolean) {
  const f = narrow ? 16 : 0;
  return {
    pitch: { p: [0, 1.5, 34], l: [0, narrow ? 7 : 10.5, -42], fov: 46 + f } as Key,
    // High enough to read the crowd and the words painted on the grass together.
    crane: (narrow
      ? { p: [0, 36, 44], l: [0, 6, -42], fov: 62 }
      : { p: [0, 33, 40], l: [0, 8, -42], fov: 48 }) as Key,
    walk: { p: [-26, 5, 22], l: [4, 15, -42], fov: 44 + f } as Key,
    tifo: { p: [0, 19, 22], l: [0, 18.5, -42], fov: 40 + f } as Key,
    above: { p: [-46, 142, 128], l: [0, 0, 6], fov: 40 + f } as Key,
  };
}

function Rig() {
  const { camera, size } = useThree();
  const narrow = size.width / size.height < 0.9;
  const keys = useMemo(() => shots(narrow), [narrow]);
  const smooth = useMemo(() => ({ x: 0, y: 0 }), []);
  const held = useRef<{ key: Key; shot: string } | null>(null);

  useFrame((_, dt) => {
    stage.home = keys.pitch;
    let k: Key;
    if (stage.shot === "hero") {
      const h = ease(Math.min(1, stage.hero / 0.62));
      k = mix(keys.pitch, keys.crane, stage.reducedMotion ? Math.round(h) : h);
      if (stage.intro < 1) k = mix(TUNNEL, k, stage.intro);
    } else if (stage.shot === "football") {
      const t = ease(Math.min(1, stage.football / 0.6));
      k = stage.reducedMotion ? keys.tifo : mix(keys.walk, keys.tifo, t);
    } else {
      // Contact ends exactly where the football section begins, so the two join up.
      k = stage.reducedMotion ? keys.above : mix(keys.above, keys.walk, ease(stage.contact));
    }

    // Contact and Football share the screen for a moment; glide between them instead of cutting.
    const last = held.current;
    const joined = last && (last.shot === stage.shot ? last.shot !== "hero" : last.shot !== "hero" && stage.shot !== "hero");
    if (joined && !stage.reducedMotion && dt < 0.2) k = mix(last.key, k, 1 - Math.exp(-dt * 7));
    held.current = { key: k, shot: stage.shot };

    const a = 1 - Math.exp(-dt * 3);
    smooth.x += (stage.pointerX - smooth.x) * a;
    smooth.y += (stage.pointerY - smooth.y) * a;
    const sway = stage.reducedMotion ? 0 : stage.shot === "hero" ? stage.intro : 1;

    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(k.p[0] + smooth.x * 1.1 * sway, k.p[1] - smooth.y * 0.35 * sway, k.p[2]);
    cam.lookAt(k.l[0], k.l[1], k.l[2]);
    if (Math.abs(cam.fov - k.fov) > 0.01) {
      cam.fov = k.fov;
      cam.updateProjectionMatrix();
    }
  }, -1);
  return null;
}

export default function StadiumCanvas({ family, onReady }: { family: string; onReady: () => void }) {
  const visible = useSyncExternalStore(windowStore.subscribe, windowStore.get, () => null);
  const [awake, setAwake] = useState(true);

  useEffect(() => {
    const change = () => setAwake(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);

  return (
    <Canvas
      legacy
      flat
      linear
      dpr={[1, 1.6]}
      frameloop={visible && awake ? "always" : "never"}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
      camera={{ position: [0, 1.75, 70], fov: 58, near: 0.1, far: 900 }}
    >
      <Rig />
      <Stadium family={family} onReady={onReady} />
    </Canvas>
  );
}
