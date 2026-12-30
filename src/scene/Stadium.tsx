"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PERIMETER, ROOF_IN, ROOF_Y, lampBanks, ribbonProfile, seatGeometry, standProfile, sweep } from "./bowl";
import { boardTexture, groundTexture, portraitMosaic, stripeMosaic, wordMosaic } from "./mosaics";
import { HomeShirt } from "./HomeShirt";
import * as glsl from "./shaders";
import { clamp01, stage } from "./stage";

type Uniforms = Record<string, THREE.IUniform>;

const material = (vertexShader: string, fragmentShader: string, uniforms: Uniforms, extra: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...extra });

const LAMP_VERTEX = /* glsl */ `
  attribute vec3 aPos;
  attribute float aOrder;
  uniform float uLights;
  uniform float uSize;
  varying vec2 vUv;
  varying float vOn;
  void main() {
    vUv = uv;
    vOn = smoothstep(aOrder * 0.8, aOrder * 0.8 + 0.06, uLights);
    vec4 mv = viewMatrix * vec4(aPos, 1.0);
    mv.xy += position.xy * uSize;
    gl_Position = projectionMatrix * mv;
  }
`;

function Net({ side }: { side: 1 | -1 }) {
  const geometry = useMemo(() => {
    const p: number[] = [];
    const w = 3.66, h = 2.44, d = 2;
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const z = -w + (2 * w * i) / n;
      p.push(0, h, z, d * 0.5, h, z, d * 0.5, h, z, d, 0, z);
    }
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const x = d * (0.5 + 0.5 * t), y = h * (1 - t);
      p.push(x, y, -w, x, y, w, 0, y, -w, x, y, -w, 0, y, w, x, y, w);
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  }, []);
  return (
    <group position={[52.5 * side, 0, 0]} scale={[side, 1, 1]}>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial color="#c9d3ee" transparent opacity={0.35} />
      </lineSegments>
      {[-3.66, 3.66].map((z) => (
        <mesh key={z} position={[0, 1.22, z]}>
          <cylinderGeometry args={[0.06, 0.06, 2.44, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      <mesh position={[0, 2.44, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 7.4, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function Tunnel() {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const g = c.getContext("2d")!;
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#5c0a2b" : "#0c2f6e";
      g.fillRect(i * 32, 0, 32, 64);
    }
    const shade = g.createLinearGradient(0, 0, 0, 64);
    shade.addColorStop(0, "rgba(255,255,255,.22)");
    shade.addColorStop(0.35, "rgba(0,0,0,.1)");
    shade.addColorStop(1, "rgba(0,0,0,.6)");
    g.fillStyle = shade;
    g.fillRect(0, 0, 256, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  // Daylight-bright floodlight waits at the end of the tunnel and lets go as you step out.
  const mouth = useRef<THREE.Mesh>(null);
  const glare = useMemo(
    () => material(
      "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      "varying vec2 vUv; uniform float uPower; void main() { vec2 p = (vUv - vec2(0.5, 0.42)) * vec2(2.0, 1.7); float d = length(p); gl_FragColor = vec4(mix(vec3(0.45, 0.62, 1.0), vec3(0.95, 0.97, 1.0), exp(-d * 3.0)), exp(-d * d * 2.6) * uPower); }",
      { uPower: { value: 0 } },
      { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    ),
    [],
  );
  useFrame(() => {
    const inside = stage.shot === "hero" && stage.intro < 0.9;
    mouth.current!.visible = inside;
    glare.uniforms.uPower.value = 0.95 * (1 - clamp01((stage.intro - 0.25) / 0.6));
  });
  const length = 34;
  const z = 42 + length / 2 - 0.6;
  return (
    <group position={[0, 0, z]}>
      <mesh ref={mouth} material={glare} position={[0, 2.1, -length / 2 - 0.5]} visible={false} renderOrder={6}>
        <planeGeometry args={[14, 9]} />
      </mesh>
      <mesh position={[-3.6, 2.1, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[length, 4.2]} />
        <meshBasicMaterial map={texture} />
      </mesh>
      <mesh position={[3.6, 2.1, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[length, 4.2]} />
        <meshBasicMaterial map={texture} />
      </mesh>
      <mesh position={[0, 4.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.2, length]} />
        <meshBasicMaterial color="#080d28" />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.2, length]} />
        <meshBasicMaterial color="#0a1030" />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[0, 4.15, -length / 2 + 2 + i * 5]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.4, 0.22]} />
          <meshBasicMaterial color="#eaf1ff" />
        </mesh>
      ))}
    </group>
  );
}

/** Raw sRGB, to match the other shaders. */
const TINTS = [[0.97, 0.78, 0.27], [0.72, 0.07, 0.3], [0.15, 0.42, 0.9], [0.97, 0.78, 0.27], [1, 1, 1]];

function Confetti({ time }: { time: THREE.IUniform }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    const count = 700;
    const seed = new Float32Array(count * 3).map(() => Math.random());
    const tint = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tint.set(TINTS[i % TINTS.length], i * 3);
    g.index = quad.index;
    g.setAttribute("position", quad.attributes.position);
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 3));
    g.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 3));
    g.instanceCount = count;
    return g;
  }, []);
  const mat = useMemo(
    () => material(glsl.confettiVertex, glsl.confettiFragment, { uTime: time, uAmount: { value: 0 } }, { side: THREE.DoubleSide }),
    [time],
  );
  useFrame(() => {
    const amount =
      stage.reducedMotion || stage.intro < 1 ? 0
      : stage.shot === "hero" ? clamp01((stage.hero - 0.72) / 0.2)
      : stage.shot === "football" ? clamp01((stage.football - 0.42) / 0.2)
      : 0;
    mat.uniforms.uAmount.value = amount;
    mesh.current!.visible = amount > 0;
  });
  return <mesh ref={mesh} geometry={geometry} material={mat} frustumCulled={false} />;
}

/** "More than a portfolio", painted between the far touchline and the centre circle. */
function GroundWords({ family, narrow, lights }: { family: string; narrow: boolean; lights: THREE.IUniform }) {
  const mesh = useRef<THREE.Mesh>(null);
  const lines = useMemo(() => (narrow ? ["MORE THAN", "A PORTFOLIO"] : ["MORE THAN A PORTFOLIO"]), [narrow]);
  const mat = useMemo(
    () => material(glsl.plainVertex, glsl.groundFragment, {
      uMap: { value: null }, uDone: { value: 0 }, uLines: { value: lines.length }, uLights: lights,
    }, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    [lines, lights],
  );
  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => {
      if (live) mat.uniforms.uMap.value = groundTexture(family, lines);
    });
    return () => {
      live = false;
      mat.uniforms.uMap.value?.dispose();
      mat.dispose();
    };
  }, [family, lines, mat]);
  useFrame(() => {
    const done = stage.shot === "hero" ? clamp01((stage.hero - 0.5) / 0.3) : 0;
    mat.uniforms.uDone.value = stage.reducedMotion ? Math.round(done) : done;
    mesh.current!.visible = done > 0;
  });
  const [w, d, z] = narrow ? [31, 30, -18] : [74, 17, -17];
  return (
    <mesh ref={mesh} material={mat} position={[0, 0.05, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[w, d]} />
    </mesh>
  );
}

/** Slope of the far stand, for finding which seats the pointer is over. */
const STAND = new THREE.Plane().setFromCoplanarPoints(
  new THREE.Vector3(-44, 1.7, -42), new THREE.Vector3(44, 1.7, -42), new THREE.Vector3(0, 33.2, -73.7),
);

function Ball({ lights }: { lights: THREE.IUniform }) {
  const mesh = useRef<THREE.Mesh>(null);
  const { camera, size } = useThree();
  // Below this width there is no clear grass to put it on.
  const room = size.width > 1200;
  const mat = useMemo(() => material(glsl.ballVertex, glsl.ballFragment, { uLights: lights }), [lights]);
  const edge = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    const step = Math.min(dt, 1 / 30);
    const b = stage.ball;
    if (b.kick) {
      b.kick = false;
      b.v = 5.4;
      b.spin = 7;
    }
    if (b.y > 0 || b.v !== 0) {
      b.v -= 9.8 * step;
      b.y += b.v * step;
      if (b.y <= 0) {
        b.y = 0;
        b.v = b.v < -1.2 ? -b.v * 0.45 : 0;
        b.spin *= 0.6;
        window.dispatchEvent(new Event("ball:landed"));
      }
    }
    b.spin *= 1 - step * 0.7;
    m.position.y = BALL.r + b.y;
    m.rotation.x -= (b.spin + 0.12) * step;
    m.rotation.y += 0.1 * step;

    edge.copy(m.position).project(camera);
    const x = (edge.x * 0.5 + 0.5) * size.width;
    const y = (-edge.y * 0.5 + 0.5) * size.height;
    edge.copy(m.position).addScaledVector(camera.up, BALL.r).project(camera);
    stage.ballScreen = { x, y, r: Math.abs((-edge.y * 0.5 + 0.5) * size.height - y) };
  });

  return (
    <mesh ref={mesh} visible={room} position={[BALL.x, BALL.r, BALL.z]} material={mat}>
      <sphereGeometry args={[BALL.r, 48, 32]} />
    </mesh>
  );
}

const BALL = { x: 3, z: 25.4, r: 0.32 };

export function Stadium({ family, onReady }: { family: string; onReady: () => void }) {
  const { size, camera } = useThree();
  const ray = useMemo(() => ({ caster: new THREE.Raycaster(), at: new THREE.Vector2(), hit: new THREE.Vector3() }), []);
  const narrow = size.width / size.height < 0.9;
  const lights = useMemo<THREE.IUniform>(() => ({ value: 1 }), []);
  const time = useMemo<THREE.IUniform>(() => ({ value: 0 }), []);

  const halos = useRef<THREE.Mesh>(null);
  const mosaics = useRef<{ stripes: THREE.Texture; words: THREE.Texture; portrait: THREE.Texture } | null>(null);

  const geo = useMemo(
    () => ({
      seats: seatGeometry(),
      stand: sweep(standProfile()),
      roof: sweep([[ROOF_IN, ROOF_Y], [38, ROOF_Y + 3.4]]),
      rim: sweep([[ROOF_IN, ROOF_Y - 0.1], [ROOF_IN, ROOF_Y + 1.3]]),
      boards: sweep([[-3.4, 0.05], [-3.4, 1.0]]),
      ribbon: sweep(ribbonProfile()),
    }),
    [],
  );

  const mats = useMemo(() => {
    const board = boardTexture(family);
    return {
      seats: material(glsl.seatVertex, glsl.seatFragment, {
        uFrom: { value: null }, uTo: { value: null }, uT: { value: 0 }, uTime: time, uCrowd: { value: 1 }, uTouch: { value: new THREE.Vector3(0, 0, 0) }, uLights: lights,
      }, { side: THREE.DoubleSide }),
      stand: material(glsl.plainVertex, glsl.concreteFragment, { uColor: { value: new THREE.Color("#141c46") }, uLights: lights }, { side: THREE.DoubleSide }),
      roof: material(glsl.plainVertex, glsl.roofFragment, { uLights: lights }, { side: THREE.DoubleSide }),
      rim: new THREE.MeshBasicMaterial({ color: "#2a3566", side: THREE.DoubleSide }),
      boards: material(glsl.plainVertex, glsl.boardFragment, { uMap: { value: board }, uTime: time, uSpan: { value: PERIMETER / 7 }, uLights: lights }, { side: THREE.DoubleSide }),
      ribbon: material(glsl.plainVertex, glsl.concreteFragment, { uColor: { value: new THREE.Color("#4a3f86") }, uLights: lights }, { side: THREE.DoubleSide }),
      pitch: material(glsl.plainVertex, glsl.pitchFragment, { uBall: { value: new THREE.Vector3(BALL.x, 0, BALL.z) }, uLights: lights }),
      sky: material(glsl.plainVertex, glsl.skyFragment, { uLights: lights }, { side: THREE.BackSide, depthWrite: false }),
      beam: material(glsl.plainVertex, glsl.beamFragment, { uLights: lights }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
      lamps: material(LAMP_VERTEX, "varying float vOn; void main() { gl_FragColor = vec4(mix(vec3(0.07, 0.09, 0.2), vec3(0.96, 0.98, 1.0), vOn), 1.0); }", { uLights: lights, uSize: { value: 0.82 } }),
      glow: material(LAMP_VERTEX, glsl.glowFragment, { uLights: lights, uSize: { value: 22 } }, { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }),
    };
  }, [family, lights, time]);

  const lamps = useMemo(() => {
    const banks = lampBanks();
    const quad = new THREE.PlaneGeometry(1, 1);
    const make = (points: { p: [number, number, number]; o: number }[]) => {
      const g = new THREE.InstancedBufferGeometry();
      g.index = quad.index;
      g.setAttribute("position", quad.attributes.position);
      g.setAttribute("uv", quad.attributes.uv);
      g.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(points.flatMap((x) => x.p)), 3));
      g.setAttribute("aOrder", new THREE.InstancedBufferAttribute(new Float32Array(points.map((x) => x.o)), 1));
      g.instanceCount = points.length;
      return g;
    };
    const order = (i: number) => ((i * 7) % banks.length) / banks.length;
    const bulbs = banks.flatMap((b, i) =>
      Array.from({ length: 16 }, (_, k) => {
        const along = ((k % 8) - 3.5) * 1.05;
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
        return { p: [b.x + along * c, ROOF_Y + 1.7 + Math.floor(k / 8) * 1.05, b.z - along * s] as [number, number, number], o: order(i) };
      }),
    );
    const halos = banks.map((b, i) => ({ p: [b.x, ROOF_Y + 2.2, b.z] as [number, number, number], o: order(i) }));
    return { banks, bulbs: make(bulbs), halos: make(halos) };
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      const [portrait] = await Promise.all([portraitMosaic("/img/portrait-mosaic.png"), document.fonts.ready]);
      if (!live) return;
      mosaics.current = { stripes: stripeMosaic(), words: wordMosaic(family, narrow), portrait };
      mats.seats.uniforms.uFrom.value = mosaics.current.stripes;
      mats.seats.uniforms.uTo.value = mosaics.current.words;
      onReady();
    })();
    return () => {
      live = false;
    };
  }, [family, narrow, mats, onReady]);

  useFrame((_, dt) => {
    if (!stage.reducedMotion) time.value += Math.min(dt, 0.05);
    const u = mats.seats.uniforms;
    const m = mosaics.current;
    if (m) {
      if (stage.shot === "hero") {
        u.uFrom.value = m.stripes;
        u.uTo.value = m.words;
        u.uT.value = clamp01((stage.hero - 0.3) / 0.36);
        u.uCrowd.value = 1 - 0.75 * u.uT.value;
      } else if (stage.shot === "football") {
        u.uFrom.value = m.stripes;
        u.uTo.value = m.portrait;
        u.uT.value = clamp01((stage.football - 0.2) / 0.34);
        u.uCrowd.value = 1 - 0.85 * u.uT.value;
      } else {
        u.uFrom.value = u.uTo.value = m.stripes;
        u.uT.value = 1;
        u.uCrowd.value = 1;
      }
      if (stage.reducedMotion) u.uT.value = Math.round(u.uT.value);
    }
    // Lamps strike as you leave the tunnel, and again as Contact flies into the last section.
    lights.value =
      stage.shot === "hero" ? 0.12 + 0.88 * clamp01((stage.intro - 0.4) / 0.6)
      : stage.shot === "contact" ? 0.5 + 0.5 * clamp01((stage.contact - 0.45) / 0.5)
      : 1;

    // Halos ignore depth, so keep them from shining through the tunnel roof.
    halos.current!.visible = camera.position.z < 45;

    const touch = u.uTouch.value as THREE.Vector3;
    let strength = 0;
    if (stage.pointerOn && !stage.reducedMotion && stage.shot !== "contact") {
      ray.at.set(stage.pointerX, -stage.pointerY);
      ray.caster.setFromCamera(ray.at, camera);
      if (ray.caster.ray.intersectPlane(STAND, ray.hit) && ray.hit.y > 0) {
        touch.x = ray.hit.x / 88 + 0.5;
        touch.y = (-42 - ray.hit.z) / 31.7;
        strength = 1;
      }
    }
    touch.z += (strength - touch.z) * Math.min(1, dt * 5);
    // Park the shadow off the pitch when the ball is hidden.
    mats.pitch.uniforms.uBall.value.set(size.width > 1200 ? BALL.x : 500, stage.ball.y, BALL.z);
  });

  return (
    <>
      <mesh material={mats.sky} renderOrder={-2} frustumCulled={false}>
        <sphereGeometry args={[400, 24, 16]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.pitch}>
        <planeGeometry args={[122, 86]} />
      </mesh>
      <mesh geometry={geo.stand} material={mats.stand} />
      <mesh geometry={geo.seats} material={mats.seats} frustumCulled={false} />
      <mesh geometry={geo.roof} material={mats.roof} />
      <mesh geometry={geo.rim} material={mats.rim} />
      <mesh geometry={geo.boards} material={mats.boards} />
      <mesh geometry={geo.ribbon} material={mats.ribbon} />
      <mesh geometry={lamps.bulbs} material={mats.lamps} frustumCulled={false} />
      {lamps.banks.map((b, i) => (
        <group key={i} position={[b.x, ROOF_Y + 2, b.z]} rotation={[0, b.yaw, 0]}>
          <mesh position={[0, -17, 12]} rotation={[-0.62, 0, 0]} material={mats.beam}>
            <planeGeometry args={[26, 42]} />
          </mesh>
        </group>
      ))}
      <mesh ref={halos} geometry={lamps.halos} material={mats.glow} frustumCulled={false} renderOrder={5} />
      <GroundWords family={family} narrow={narrow} lights={lights} />
      <Net side={1} />
      <Net side={-1} />
      <Tunnel />
      <Ball lights={lights} />
      <HomeShirt lights={lights} />
      <Confetti time={time} />
    </>
  );
}
