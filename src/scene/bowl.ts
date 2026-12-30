import * as THREE from "three";

/** The bowl is a rounded rectangle around a 105 × 68 m pitch, in metres. */
const HX = 60;
const HZ = 42;
const R = 16;
const STRAIGHT_X = HX - R;
const STRAIGHT_Z = HZ - R;

export const FAR_COLS = 176;
export const ROWS = 80;
const LOWER_ROWS = 35;
const SEAT = 0.5;

/** Height and setback of a row. Rows run 0–80; the gap is the walkway between tiers. */
export function row(i: number) {
  const upper = i >= LOWER_ROWS;
  return {
    d: i * 0.38 + (upper ? 1.3 : 0),
    y: 1.7 + Math.min(i, LOWER_ROWS) * 0.3 + (upper ? 1.7 + (i - LOWER_ROWS) * 0.43 : 0),
  };
}

type PathPoint = { x: number; z: number; nx: number; nz: number; s: number };

/** Outline at zero setback. Any setback d is the point plus its normal times d. */
function outline(cornerSteps = 14): PathPoint[] {
  const pts: PathPoint[] = [];
  const corners: [number, number, number][] = [
    [STRAIGHT_X, -STRAIGHT_Z, -Math.PI / 2],
    [STRAIGHT_X, STRAIGHT_Z, 0],
    [-STRAIGHT_X, STRAIGHT_Z, Math.PI / 2],
    [-STRAIGHT_X, -STRAIGHT_Z, Math.PI],
  ];
  for (const [cx, cz, a0] of corners) {
    for (let i = 0; i <= cornerSteps; i++) {
      const a = a0 + (i / cornerSteps) * (Math.PI / 2);
      const nx = Math.cos(a);
      const nz = Math.sin(a);
      pts.push({ x: cx + nx * R, z: cz + nz * R, nx, nz, s: 0 });
    }
  }
  pts.push({ ...pts[0] });
  for (let i = 1; i < pts.length; i++) {
    pts[i].s = pts[i - 1].s + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  }
  return pts;
}

export const PERIMETER = outline().at(-1)!.s;

/** Sweeps a (setback, height) profile around the bowl. */
export function sweep(profile: [number, number][]) {
  const path = outline();
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const n = profile.length;
  path.forEach((p) => {
    profile.forEach(([d, y], j) => {
      pos.push(p.x + p.nx * d, y, p.z + p.nz * d);
      uv.push(p.s, j / (n - 1));
    });
  });
  for (let i = 0; i < path.length - 1; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j;
      index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function standProfile(): [number, number][] {
  const pts: [number, number][] = [[-0.7, 0], [-0.7, 1.3], [0, 1.3]];
  const drop = 0.22;
  const low = row(LOWER_ROWS - 0.01);
  const up = row(LOWER_ROWS);
  pts.push([row(0).d, row(0).y - drop], [low.d, low.y - drop], [low.d, up.y - drop], [up.d, up.y - drop]);
  pts.push([row(ROWS).d, row(ROWS).y - drop]);
  const top = row(ROWS);
  pts.push([top.d + 2.5, top.y], [top.d + 2.5, top.y + 7], [top.d + 4, top.y + 7], [top.d + 4, 0]);
  return pts;
}

/** Ribbon board on the fascia between the two tiers. */
export function ribbonProfile(): [number, number][] {
  const { d, y } = row(LOWER_ROWS - 0.01);
  return [[d - 0.1, y + 0.1], [d - 0.1, y + 1.4]];
}

/**
 * One quad per seat. The far stand is a dense, aligned grid so it can carry a
 * mosaic; the rest of the ground is coarser.
 */
export function seatGeometry() {
  const position: number[] = [];
  const yaw: number[] = [];
  const mosaic: number[] = [];
  const size: number[] = [];
  const rand: number[] = [];

  const put = (x: number, y: number, z: number, a: number, u: number, v: number, s: number) => {
    // Leave the players' tunnel open on the near side.
    if (z > 0 && Math.abs(x) < 4.4 && y < 6.2) return;
    position.push(x, y, z);
    yaw.push(a);
    mosaic.push(u, v);
    size.push(s);
    rand.push(Math.random());
  };

  for (let r = 0; r < ROWS; r++) {
    const { d, y } = row(r);
    for (let c = 0; c < FAR_COLS; c++) {
      const x = (c + 0.5 - FAR_COLS / 2) * SEAT;
      put(x, y, -(HZ + d), 0, (c + 0.5) / FAR_COLS, (r + 0.5) / ROWS, SEAT);
    }
  }

  const step = 0.8;
  for (let r = 0; r < ROWS; r += 1.7) {
    const { d, y } = row(r);
    const nx = Math.floor((STRAIGHT_X * 2) / step);
    for (let c = 0; c < nx; c++) put((c + 0.5 - nx / 2) * step, y, HZ + d, Math.PI, -1, r / ROWS, step);
    const nz = Math.floor((STRAIGHT_Z * 2) / step);
    for (let c = 0; c < nz; c++) {
      const z = (c + 0.5 - nz / 2) * step;
      put(HX + d, y, z, -Math.PI / 2, -1, r / ROWS, step);
      put(-(HX + d), y, z, Math.PI / 2, -1, r / ROWS, step);
    }
    const rad = R + d;
    const na = Math.floor((rad * Math.PI) / 2 / step);
    for (let c = 0; c < na; c++) {
      const a = ((c + 0.5) / na) * (Math.PI / 2);
      const cx = Math.cos(a) * rad;
      const cz = Math.sin(a) * rad;
      for (const sx of [1, -1]) {
        for (const sz of [1, -1]) {
          const px = sx * (STRAIGHT_X + cx);
          const pz = sz * (STRAIGHT_Z + cz);
          put(px, y, pz, Math.atan2(-sx * cx, -sz * cz), -1, r / ROWS, step);
        }
      }
    }
  }

  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute("position", quad.attributes.position);
  g.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(position), 3));
  g.setAttribute("aYaw", new THREE.InstancedBufferAttribute(new Float32Array(yaw), 1));
  g.setAttribute("aMosaic", new THREE.InstancedBufferAttribute(new Float32Array(mosaic), 2));
  g.setAttribute("aSize", new THREE.InstancedBufferAttribute(new Float32Array(size), 1));
  g.setAttribute("aRand", new THREE.InstancedBufferAttribute(new Float32Array(rand), 1));
  g.instanceCount = yaw.length;
  return g;
}

/** Lamp banks on the inner edge of the roof. */
export const ROOF_IN = 9;
export const ROOF_Y = 40;
export function lampBanks() {
  const banks: { x: number; z: number; yaw: number }[] = [];
  for (const x of [-37.5, -22.5, -7.5, 7.5, 22.5, 37.5]) {
    banks.push({ x, z: -(HZ + ROOF_IN), yaw: 0 });
    banks.push({ x, z: HZ + ROOF_IN, yaw: Math.PI });
  }
  for (const z of [-16, 0, 16]) {
    banks.push({ x: HX + ROOF_IN, z, yaw: -Math.PI / 2 });
    banks.push({ x: -(HX + ROOF_IN), z, yaw: Math.PI / 2 });
  }
  return banks;
}
