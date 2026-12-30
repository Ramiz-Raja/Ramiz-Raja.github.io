"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { prefersReducedMotion } from "@/lib/gsap";

/**
 * Six trophies turned in code, one per niche. A single canvas covers the
 * cabinet and draws each trophy through a window the size of its niche.
 */

const p = (...xy: number[]) => Array.from({ length: xy.length / 2 }, (_, i) => new THREE.Vector2(xy[i * 2], xy[i * 2 + 1]));
const lathe = (...xy: number[]) => new THREE.LatheGeometry(new THREE.SplineCurve(p(...xy)).getPoints(70), 72);
const tube = (r: number, ...xy: number[]) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p(...xy).map((v) => new THREE.Vector3(v.x, v.y, 0))), 60, r, 12);

/** Soft boxes in a dark room, with one garnet panel that warms the left edge of the gold. */
function room() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0d22");
  const box = (color: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  box("#fff3d8", 9, 5, 2.4, 0, 6, 2.5);
  box("#fff1d0", 6, 1.3, 6, -5, 1.5, 3.4);
  box("#ffe9bd", 3.5, 0.8, 6, 5, 1, 3);
  box("#ffcf85", 0.9, 3, 5, 5.5, 0, -2);
  box("#c21a55", 2.4, 3, 5, -5.5, 0, -2);
  box("#ffdc9a", 2.1, 7, 4, 0.5, 2.2, 7);
  box("#e8b765", 0.9, 12, 12, 0, -5, 0);
  return scene;
}

function materials() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 4;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? "#0f4fb4" : "#9c0e47";
    g.fillRect(i * 16, 0, 16, 4);
  }
  const stripes = new THREE.CanvasTexture(c);
  stripes.colorSpace = THREE.SRGBColorSpace;
  return {
    gold: new THREE.MeshStandardMaterial({ color: "#f3b53a", metalness: 1, roughness: 0.2, side: THREE.DoubleSide }),
    satin: new THREE.MeshStandardMaterial({ color: "#dc9a2a", metalness: 1, roughness: 0.42 }),
    enamel: new THREE.MeshStandardMaterial({ map: stripes, metalness: 0.25, roughness: 0.3 }),
    garnet: new THREE.MeshStandardMaterial({ color: "#8d0d40", metalness: 0.45, roughness: 0.25 }),
    stone: new THREE.MeshStandardMaterial({ color: "#0c1238", metalness: 0.3, roughness: 0.28 }),
  };
}
type Mats = ReturnType<typeof materials>;

function starShape(outer: number, inner: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i * Math.PI) / 5;
    s[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
  }
  return s.closePath(), s;
}
const star = (outer: number, depth: number) => {
  const g = new THREE.ExtrudeGeometry(starShape(outer, outer * 0.46), { depth, bevelEnabled: true, bevelSize: outer * 0.09, bevelThickness: depth * 0.9, bevelSegments: 3 });
  return g.translate(0, 0, -depth / 2);
};

/** A sphere with football panels pressed into it. */
function football(radius: number) {
  const unique = (g: THREE.BufferGeometry) => {
    const a = g.attributes.position;
    const list: THREE.Vector3[] = [];
    for (let i = 0; i < a.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(a, i).normalize();
      if (!list.some((u) => u.distanceTo(v) < 0.01)) list.push(v);
    }
    return list;
  };
  // Pentagon centres sit on an icosahedron, hexagon centres on its dual.
  const panels = [...unique(new THREE.IcosahedronGeometry(1)).map((v) => ({ v, w: 0.047 })), ...unique(new THREE.DodecahedronGeometry(1)).map((v) => ({ v, w: 0 }))];
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 30).deleteAttribute("uv").deleteAttribute("normal"));
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    let a = 9;
    let b = 9;
    for (const q of panels) {
      const d = v.angleTo(q.v) + q.w;
      if (d < a) [a, b] = [d, a];
      else if (d < b) b = d;
    }
    v.multiplyScalar(radius * (1 - 0.055 * Math.exp(-(((b - a) / 0.06) ** 2))));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

function twist(height: number, wide: number, narrow: number, turns: number) {
  const g = new THREE.BoxGeometry(1, height, 1, 6, 90, 6);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const t = a.getY(i) / height + 0.5;
    const s = wide + (narrow - wide) * t;
    const r = t * turns * Math.PI * 2;
    const x = a.getX(i) * s;
    const z = a.getZ(i) * s;
    a.setXYZ(i, x * Math.cos(r) - z * Math.sin(r), a.getY(i), x * Math.sin(r) + z * Math.cos(r));
  }
  g.computeVertexNormals();
  return g;
}

/** Every trophy stands on y = 0 and is about 2.3 tall. Returned as functions, so each can be built in its own frame. */
function designs(m: Mats): (() => THREE.Group)[] {
  const make = (...parts: [THREE.BufferGeometry, THREE.Material, number?, number?, number?][]) => {
    const g = new THREE.Group();
    for (const [geo, mat, y = 0, turn = 0, tip = 0] of parts) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = y;
      mesh.rotation.set(tip, turn, 0);
      g.add(mesh);
    }
    return g;
  };
  const base = (r: number, h = 0.26): [THREE.BufferGeometry, THREE.Material, number][] => [
    [new THREE.CylinderGeometry(r * 0.93, r, h, 72), m.stone, h / 2],
    [new THREE.TorusGeometry(r * 0.94, 0.02, 10, 72).rotateX(Math.PI / 2), m.gold, h],
  ];
  const band = (r: number, h: number, y: number): [THREE.BufferGeometry, THREE.Material, number] => [new THREE.CylinderGeometry(r, r, h, 72, 1, true), m.enamel, y];
  const handles = (geo: THREE.BufferGeometry): [THREE.BufferGeometry, THREE.Material, number, number][] => [[geo, m.gold, 0, 0], [geo, m.gold, 0, Math.PI]];

  return [
    // The big two-handled cup.
    () => make(...base(0.5), [lathe(0.36, 0.26, 0.3, 0.34, 0.11, 0.5, 0.09, 0.66, 0.17, 0.78, 0.44, 1.02, 0.6, 1.4, 0.64, 1.86, 0.72, 2.12, 0.69, 2.13, 0.6, 1.86, 0.55, 1.4, 0.3, 1.02, 0, 0.92), m.gold], band(0.647, 0.17, 1.72),
      ...handles(tube(0.045, 0.62, 1.96, 0.92, 2.08, 1.06, 1.8, 0.92, 1.42, 0.62, 1.2, 0.44, 1.08))),
    // A star on a fluted column.
    () => make(...base(0.46), [lathe(0.34, 0.26, 0.26, 0.34, 0.12, 0.44, 0.1, 0.7, 0.13, 1.06, 0.24, 1.2, 0.1, 1.28, 0, 1.3), m.gold], band(0.145, 0.16, 0.74), [star(0.6, 0.1), m.gold, 1.74]),
    // A twisting column with a pearl on top.
    () => make(...base(0.46), [new THREE.CylinderGeometry(0.3, 0.36, 0.1, 72), m.gold, 0.31], [twist(1.42, 0.46, 0.2, 0.42), m.gold, 1.07], [new THREE.SphereGeometry(0.22, 48, 32), m.garnet, 1.97], [new THREE.TorusGeometry(0.15, 0.03, 12, 48).rotateX(Math.PI / 2), m.gold, 1.79]),
    // The golden ball.
    () => make(...base(0.52, 0.3), [lathe(0.4, 0.3, 0.3, 0.38, 0.16, 0.5, 0.18, 0.62, 0.36, 0.78, 0.4, 0.84, 0.3, 0.86, 0, 0.8), m.satin], band(0.41, 0.07, 0.82), [football(0.66), m.gold, 1.42, 0.3]),
    // A slim amphora.
    () => make(...base(0.42), [lathe(0.3, 0.26, 0.2, 0.36, 0.1, 0.46, 0.16, 0.6, 0.36, 0.92, 0.45, 1.28, 0.34, 1.62, 0.15, 1.84, 0.13, 2.04, 0.26, 2.26, 0.23, 2.27, 0.09, 2.04, 0, 1.9), m.gold], band(0.452, 0.14, 1.27),
      ...handles(tube(0.034, 0.14, 2.02, 0.42, 2.12, 0.6, 1.86, 0.5, 1.56, 0.37, 1.46))),
    // A salver on its stand.
    () => make(...base(0.48), [lathe(0.32, 0.26, 0.2, 0.34, 0.1, 0.42, 0.1, 0.5, 0, 0.52), m.gold], [lathe(0, 0, 0.5, 0.0, 0.6, 0.05, 0.78, 0.09, 0.82, 0.06, 0.78, 0.0, 0.6, -0.06, 0, -0.06).rotateX(Math.PI / 2), m.gold, 1.32],
      [new THREE.TorusGeometry(0.64, 0.05, 12, 90), m.garnet, 1.32], [star(0.36, 0.05).translate(0, 0, 0.05), m.satin, 1.32]),
  ];
}

export default function Trophies() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const cabinet = canvas.parentElement!;
    const niches = [...cabinet.querySelectorAll<HTMLElement>("[data-niche]")];
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return; // The still pictures stay in place.
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setScissorTest(true);

    // The stadium turns colour management off for the whole library, so ask for it while colours are made.
    const managed = <T,>(make: () => T) => {
      const was = THREE.ColorManagement.enabled;
      THREE.ColorManagement.enabled = true;
      const made = make();
      THREE.ColorManagement.enabled = was;
      return made;
    };
    const pmrem = new THREE.PMREMGenerator(renderer);
    const mats = managed(materials);
    const env = pmrem.fromScene(managed(room), 0.03).texture;
    const stand = (model: THREE.Group) => {
      const scene = new THREE.Scene();
      scene.environment = env;
      scene.add(model);
      return { scene, model, spin: 0, speed: 0, lift: 0, x: 0, y: 0, w: 0, h: 0, camera: new THREE.PerspectiveCamera(22, 1, 0.1, 30) };
    };
    const items: ReturnType<typeof stand>[] = [];

    let height = 0;
    const measure = () => {
      const all = canvas.getBoundingClientRect();
      if (!all.width) return;
      height = all.height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.setSize(all.width, all.height, false);
      items.forEach((it, i) => {
        const r = niches[i].getBoundingClientRect();
        Object.assign(it, { x: r.left - all.left, y: r.top - all.top, w: r.width, h: r.height });
        it.camera.aspect = r.width / r.height;
        const half = Math.tan((11 * Math.PI) / 180);
        const far = Math.max(1.42 / half, 1.2 / (half * it.camera.aspect));
        it.camera.position.set(0, 1.75, far);
        it.camera.lookAt(0, 1.12, 0);
        it.camera.updateProjectionMatrix();
      });
    };

    const still = prefersReducedMotion();
    let hovered = -1;
    const over = (e: Event) => {
      hovered = niches.findIndex((n) => n.closest("a")!.contains(e.target as Node));
    };
    const out = () => (hovered = -1);
    cabinet.addEventListener("pointerover", over);
    cabinet.addEventListener("pointerleave", out);
    cabinet.addEventListener("focusin", over);
    cabinet.addEventListener("focusout", out);

    let frame = 0;
    let last = 0;
    let time = 0;
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      time += dt;
      items.forEach((it, i) => {
        const on = i === hovered;
        // A full turn while pointed at, then coast round to face the front again.
        const home = Math.ceil(it.spin / (Math.PI * 2) - 0.02) * Math.PI * 2;
        const goal = on ? 2.4 : Math.min(2.4, (home - it.spin) * 2.2);
        it.speed += (goal - it.speed) * Math.min(1, dt * 6);
        it.spin += it.speed * dt;
        it.lift += ((on ? 0.09 : 0) - it.lift) * Math.min(1, dt * 7);
        it.model.rotation.y = it.spin + (still ? 0.35 : Math.sin(time * 0.55 + i * 1.3) * 0.5);
        it.model.position.y = it.lift;
        renderer.setViewport(it.x, height - it.y - it.h, it.w, it.h);
        renderer.setScissor(it.x, height - it.y - it.h, it.w, it.h);
        renderer.render(it.scene, it.camera);
      });
      if (!cabinet.dataset.live) cabinet.dataset.live = "";
      if (!still) frame = requestAnimationFrame(draw);
    };

    const resize = new ResizeObserver(() => {
      measure();
      if (still) draw(0);
    });
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (!e.isIntersecting) return;
      measure();
      last = performance.now();
      frame = requestAnimationFrame(draw);
    });

    // One trophy per frame keeps scrolling smooth while the cabinet fills.
    let gone = false;
    (async () => {
      for (const make of designs(mats)) {
        await new Promise((r) => setTimeout(r, 16));
        if (gone) return;
        items.push(stand(make()));
      }
      await renderer.compileAsync(items[0].scene, items[0].camera);
      if (gone) return;
      resize.observe(cabinet);
      io.observe(cabinet);
    })();

    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      io.disconnect();
      resize.disconnect();
      cabinet.removeEventListener("pointerover", over);
      cabinet.removeEventListener("pointerleave", out);
      cabinet.removeEventListener("focusin", over);
      cabinet.removeEventListener("focusout", out);
      delete cabinet.dataset.live;
      items.forEach((it) => it.model.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose()));
      mats.enamel.map?.dispose();
      Object.values(mats).forEach((x) => x.dispose());
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1 }} />;
}
