"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CLOTH, clothGeometry, clothTexture, fragment, vertex } from "./clothShader";
import { stage } from "./stage";

/**
 * The club's 2026/27 home shirt, floating beside the pitch at the end of the tunnel.
 * It is the same light cloth as the number 10 shirt in the football section.
 */

/** Three reds and three blues in soft steps, always running left to right. */
const REDS = ["#9f1043", "#930e3f", "#840c39"];
const BLUES = ["#1046a2", "#1354b8", "#1862cf"];
const NAVY = "#0b1036";

function shirtTexture(crest: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = c.height = 1536;
  const g = c.getContext("2d")!;
  g.scale(1.5, 1.5);
  const sides = "L790 116 C846 136 876 170 898 232 L978 452 L826 516 L772 384 C764 560 768 760 782 962 C620 992 404 992 242 962 C256 760 260 560 252 384 L198 516 L46 452 L126 232 C148 170 178 136 234 116 Z";
  const front = new Path2D(`M372 70 C388 112 462 122 512 142 C562 122 636 112 652 70 ${sides}`);
  const whole = new Path2D(`M372 70 C430 90 594 90 652 70 ${sides}`);
  const box = (color: string, x: number, w: number) => {
    g.fillStyle = color;
    g.fillRect(x, 0, w, 1024);
  };

  // The inside of the back, seen through the neck.
  g.save();
  g.clip(whole);
  box("#3d0a26", 0, 1024);
  g.lineWidth = 44;
  g.strokeStyle = "#080c2a";
  g.stroke(new Path2D("M366 62 C430 84 594 84 658 62"));
  g.restore();

  g.save();
  g.clip(front);
  // Four broad stripes with a sliver of the next colour at each side.
  box(BLUES[2], 0, 512);
  box(REDS[0], 512, 512);
  [REDS, BLUES, REDS, BLUES].forEach((shades, i) => shades.forEach((color, k) => box(color, 248 + i * 132 + k * 44, 44.5)));
  // On the sleeves the colours run along the arm.
  for (const m of [1, -1]) {
    g.save();
    if (m < 0) {
      g.translate(1024, 0);
      g.scale(-1, 1);
    }
    g.clip(new Path2D("M786 60 L786 230 C780 290 774 330 768 392 L826 560 L1024 500 L1024 60 Z"));
    const [outer, inner] = m > 0 ? [BLUES, REDS] : [REDS, BLUES];
    const strip = (color: string, a: number, b: number) => {
      // From across the shoulder to across the cuff: 0 is the inner edge, 1 the outer.
      const top = (t: number) => 742 + t * 130, cuff = (t: number) => [826 + t * 152, 516 - t * 64];
      const run = (t: number, d: number) => [cuff(t)[0] + (cuff(t)[0] - top(t)) * d, cuff(t)[1] + (cuff(t)[1] - 120) * d];
      g.fillStyle = color;
      g.beginPath();
      [run(a, -1.2), run(b, -1.2), run(b, 0.2), run(a, 0.2)].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fill();
    };
    strip(inner[1], -0.6, 0.26);
    strip(inner[0], 0.25, 0.51);
    strip(outer[1], 0.5, 0.76);
    strip(outer[2], 0.75, 1.6);
    g.restore();
  }
  // Knit: fine horizontal ribs.
  g.fillStyle = "rgba(255,255,255,.035)";
  for (let y = 0; y < 1024; y += 6) g.fillRect(0, y, 1024, 2);
  g.strokeStyle = "rgba(6,10,40,.28)";
  g.lineWidth = 2;
  g.stroke(new Path2D("M786 116 L786 230 C780 290 774 330 770 392 M238 116 L238 230 C244 290 250 330 254 392"));
  // Trim.
  g.strokeStyle = NAVY;
  g.lineWidth = 26;
  g.stroke(new Path2D("M46 452 L198 516 M978 452 L826 516"));
  g.lineWidth = 38;
  g.stroke(new Path2D("M368 58 C386 110 462 122 512 142 C562 122 638 110 656 58"));
  g.drawImage(crest, 596, 226, 104, 105.5);
  g.restore();
  return clothTexture(c);
}

const AWAY = 5; // how far in front of the opening camera it hangs

export function HomeShirt({ lights }: { lights: THREE.IUniform }) {
  const group = useRef<THREE.Group>(null);
  const [ready, setReady] = useState(false);
  const geometry = useMemo(clothGeometry, []);
  const { size, camera } = useThree();
  const mat = useMemo(
    () => new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide,
      transparent: true, // Also draws it after the lamp halos, which ignore depth.
      uniforms: { uMap: { value: null }, uTime: { value: 0 }, uPointer: { value: new THREE.Vector2(9, 9) }, uPush: { value: 0 }, uLights: lights },
    }),
    [lights],
  );
  const eye = useMemo(() => new THREE.PerspectiveCamera(), []);
  const spot = useMemo(() => ({ at: new THREE.Vector3(), turn: -0.12, tip: 0, grow: 0, x: 0, y: 0 }), []);

  useEffect(() => {
    let live = true;
    const crest = new Image();
    crest.src = "/img/crest.svg";
    crest.decode()
      .then(() => {
        if (!live) return;
        mat.uniforms.uMap.value = shirtTexture(crest);
        setReady(true);
      })
      .catch(() => {}); // The stadium is complete without it.
    return () => {
      live = false;
      mat.uniforms.uMap.value?.dispose();
      mat.dispose();
    };
  }, [mat]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const box = stage.shirt, home = stage.home;
    g.visible = stage.shot === "hero" && box.h > 0 && camera.position.y < 24;
    if (!g.visible || !home) return;
    const step = Math.min(dt, 0.05);
    const calm = stage.reducedMotion;
    if (!calm) mat.uniforms.uTime.value += step;

    // Find the place in the stadium that lands on the space the page has kept for it.
    eye.fov = home.fov;
    eye.aspect = size.width / size.height;
    eye.position.set(...home.p);
    eye.lookAt(...home.l);
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld();
    const half = Math.tan((home.fov * Math.PI) / 360) * AWAY;
    spot.at.set(((box.x / size.width) * 2 - 1) * half * eye.aspect, (1 - (box.y / size.height) * 2) * half, -AWAY).applyMatrix4(eye.matrixWorld);
    // It is close to the camera, so let it drift with the pointer less than the pitch does.
    const drift = stage.intro > 0.99 ? 0.82 : 0.82 * Math.max(0, stage.intro);
    g.position.set(spot.at.x + camera.position.x * drift, spot.at.y, spot.at.z);
    spot.grow += (1 - spot.grow) * (calm ? 1 : 1 - Math.exp(-step * 5));
    g.scale.setScalar(((box.h / size.height) * 2 * half * spot.grow) / (CLOTH * 0.93));

    const t = mat.uniforms.uTime.value;
    const ease = calm ? 1 : 1 - Math.exp(-step * 3);
    spot.turn += (-0.12 + (calm ? 0 : stage.pointerX * 0.28 + Math.sin(t * 0.45) * 0.07) - spot.turn) * ease;
    spot.tip += ((calm ? 0 : stage.pointerY * 0.08) - spot.tip) * ease;
    g.rotation.set(spot.tip, spot.turn, 0);

    // The cloth gives way where the pointer brushes past it.
    const u = mat.uniforms;
    const speed = Math.hypot(stage.pointerX - spot.x, stage.pointerY - spot.y);
    spot.x = stage.pointerX;
    spot.y = stage.pointerY;
    u.uPush.value += ((calm ? 0 : Math.min(1, speed * 30)) - u.uPush.value) * Math.min(1, step * 3);
    u.uPointer.value.set(
      (((spot.x + 1) / 2) * size.width - box.x) / box.h * CLOTH,
      (box.y - ((spot.y + 1) / 2) * size.height) / box.h * CLOTH,
    );
  });

  return (
    <group ref={group} visible={false}>
      {ready && <mesh geometry={geometry} material={mat} frustumCulled={false} renderOrder={5.5} />}
    </group>
  );
}
