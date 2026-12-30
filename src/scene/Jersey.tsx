"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { prefersReducedMotion } from "@/lib/gsap";
import { clothTexture, fragment, vertex } from "./clothShader";

const NAME = "RAMIZ";
const NUMBER = "10";

/** An original shirt, drawn flat and then hung as cloth. */
function shirtTexture(family: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext("2d")!;
  const body = new Path2D(
    "M372 70 C430 118 594 118 652 70 L790 116 C846 136 876 170 898 232 L978 452 L826 516 L772 384 C764 560 768 760 782 962 C620 992 404 992 242 962 C256 760 260 560 252 384 L198 516 L46 452 L126 232 C148 170 178 136 234 116 Z",
  );
  g.save();
  g.clip(body);
  g.fillStyle = "#1150b4";
  g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = "#a20f49";
  for (const x of [256, 420, 584, 748]) g.fillRect(x - 40, 0, 82, 1024);
  g.fillRect(0, 0, 214, 1024);
  g.fillRect(812, 0, 212, 1024);
  g.fillStyle = "#1150b4";
  g.fillRect(96, 0, 58, 1024);
  g.fillRect(872, 0, 58, 1024);
  // Knit: fine horizontal ribs.
  g.fillStyle = "rgba(255,255,255,.035)";
  for (let y = 0; y < 1024; y += 6) g.fillRect(0, y, 1024, 2);
  // Trim.
  g.lineWidth = 24;
  g.strokeStyle = "#f7c744";
  g.stroke(new Path2D("M46 452 L198 516 M978 452 L826 516"));
  g.lineWidth = 30;
  g.strokeStyle = "#0b1036";
  g.stroke(new Path2D("M364 66 C430 122 594 122 660 66"));
  g.textAlign = "center";
  g.fillStyle = "#f7c744";
  g.font = `850 92px ${family}`;
  const w = g.measureText(NAME).width;
  g.save();
  g.translate(512, 262);
  g.scale(350 / w, 1);
  g.fillText(NAME, 0, 0);
  g.restore();
  g.font = `900 440px ${family}`;
  const nw = g.measureText(NUMBER).width;
  g.save();
  g.translate(512, 650);
  g.scale(400 / nw, 1);
  g.fillText(NUMBER, 0, 0);
  g.restore();
  g.restore();
  return clothTexture(c);
}

function Shirt({ family }: { family: string }) {
  const group = useRef<THREE.Group>(null);
  const { pointer, viewport } = useThree();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        side: THREE.DoubleSide,
        transparent: true,
        uniforms: { uMap: { value: shirtTexture(family) }, uTime: { value: 0 }, uPointer: { value: new THREE.Vector2(9, 9) }, uPush: { value: 0 }, uLights: { value: 1 } },
      }),
    [family],
  );
  const last = useRef({ x: 0, y: 0 });

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    const u = mat.uniforms;
    u.uTime.value += step;
    const speed = Math.hypot(pointer.x - last.current.x, pointer.y - last.current.y);
    last.current = { x: pointer.x, y: pointer.y };
    u.uPush.value += (Math.min(1, speed * 30) - u.uPush.value) * Math.min(1, step * 3);
    u.uPointer.value.set((pointer.x * viewport.width) / 2, (pointer.y * viewport.height) / 2);
    const g = group.current!;
    g.rotation.y += (pointer.x * 0.5 + Math.sin(u.uTime.value * 0.5) * 0.28 - g.rotation.y) * Math.min(1, step * 3);
    g.rotation.x += (-pointer.y * 0.14 - g.rotation.x) * Math.min(1, step * 3);
  });

  return (
    <group ref={group}>
      <mesh material={mat}>
        <planeGeometry args={[2.3, 2.3, 90, 90]} />
      </mesh>
    </group>
  );
}

export default function Jersey() {
  const ref = useRef<HTMLDivElement>(null);
  const [family, setFamily] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    document.fonts.ready.then(() => setFamily(getComputedStyle(document.documentElement).getPropertyValue("--font-display")));
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  const still = typeof window !== "undefined" && prefersReducedMotion();
  return (
    <div ref={ref} style={{ position: "absolute", inset: 0 }}>
      {family && (
        <Canvas legacy flat linear dpr={[1, 1.75]} frameloop={still ? "demand" : visible ? "always" : "never"} gl={{ alpha: true }} camera={{ position: [0, 0, 4.7], fov: 34 }}>
          <Shirt family={family} />
        </Canvas>
      )}
    </div>
  );
}
