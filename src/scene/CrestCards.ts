import * as THREE from "three";

/**
 * The photo cut into cards that turn over and rebuild themselves as the crest,
 * the way a crowd changes its picture. Both ends of the move are the untouched
 * full-size pictures: every card simply carries its own piece of each.
 */

type Cell = { x: number; y: number };
type Grid = { cols: number; rows: number; cells: Cell[] };

/** Lists the grid cells of a picture that hold anything at all. */
function cut(image: CanvasImageSource, cols: number, rows: number): Grid {
  const k = 4;
  const c = document.createElement("canvas");
  c.width = cols * k;
  c.height = rows * k;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(image, 0, 0, c.width, c.height);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  const cells: Cell[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let full = false;
      for (let i = 0; i < k * k && !full; i++) {
        full = data[((y * k + Math.floor(i / k)) * c.width + x * k + (i % k)) * 4 + 3] > 2;
      }
      if (full) cells.push({ x, y });
    }
  }
  return { cols, rows, cells };
}

const vertex = /* glsl */ `
  attribute vec2 aFrom;
  attribute vec2 aTo;
  attribute vec4 aSeed;
  attribute vec2 aFirst;
  uniform vec2 uView;
  uniform vec4 uPhoto;
  uniform vec4 uCrest;
  uniform vec2 uPhotoGrid;
  uniform vec2 uCrestGrid;
  uniform float uT;
  uniform vec3 uTouch;
  varying vec2 vA;
  varying vec2 vB;
  varying vec2 vAt;
  varying float vTurn;
  varying float vSeed;
  varying float vShow;
  void main() {
    vec2 corner = position.xy + 0.5;
    vA = (aFrom + corner) / uPhotoGrid;
    vB = (aTo + corner) / uCrestGrid;

    // Cards leave from the top of the head down, each a little out of step.
    float wait = 0.42 * vA.y + 0.18 * aSeed.x;
    float t = clamp((uT * 1.6 - wait), 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);

    vec2 sizeA = uPhoto.zw / uPhotoGrid;
    vec2 sizeB = uCrest.zw / uCrestGrid;
    vec2 a = uPhoto.xy + (aFrom + 0.5) * sizeA;
    vec2 b = uCrest.xy + (aTo + 0.5) * sizeB;
    vec2 centre = mix(a, b, t);

    // A loose turn through the air, widest half way.
    float air = sin(3.14159 * t);
    float swirl = 6.2831 * aSeed.y;
    centre += air * vec2(cos(swirl), sin(swirl) * 0.7) * (30.0 + 150.0 * aSeed.z);
    centre.x += air * 90.0 * sin(vA.y * 9.0);

    // Cards near the pointer lift out of the picture.
    vec2 away = centre - uTouch.xy;
    float near = exp(-dot(away, away) / 5200.0) * uTouch.z;
    centre += normalize(away + 0.001) * near * 9.0;

    float angle = 3.14159 * t * (aSeed.w < 0.5 ? 1.0 : 3.0);
    float face = abs(cos(angle));
    vec2 q = (corner - 0.5) * mix(sizeA, sizeB, t);
    q.x *= mix(1.0, max(face, 0.06), step(0.0001, t) * step(t, 0.9999));
    q *= 1.0 + air * (0.5 + aSeed.z) - near * 0.26;
    float spin = air * (aSeed.x - 0.5) * 2.4;
    q = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * q;

    vTurn = t;
    vSeed = aSeed.y;
    // Spare cards appear, or bow out, while everything is moving.
    vShow = mix(aFirst.x, aFirst.y, smoothstep(0.3, 0.7, t));
    vec2 at = centre + q;
    vAt = at / uView;
    gl_Position = vec4(at.x / uView.x * 2.0 - 1.0, 1.0 - at.y / uView.y * 2.0, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uBlue;
  uniform sampler2D uGarnet;
  uniform sampler2D uBadge;
  uniform float uTime;
  uniform float uT;
  uniform float uKeep;
  varying vec2 vA;
  varying vec2 vB;
  varying vec2 vAt;
  varying float vTurn;
  varying float vSeed;
  varying float vShow;
  void main() {
    // Same soft change of colour as the cloth behind (see DepthPhoto styles).
    float side = smoothstep(0.16, 0.92, vAt.x + (vAt.y - 0.5) * 0.12);
    side *= smoothstep(0.02, 0.34, vAt.y) * smoothstep(0.98, 0.66, vAt.y);
    vec4 photo = mix(texture2D(uBlue, vA), texture2D(uGarnet, vA), side);
    vec4 badge = texture2D(uBadge, vB);
    // One slow band of light across the finished crest.
    float band = fract(uTime * 0.16) * 3.0 - 1.0;
    badge.rgb += badge.a * 0.22 * smoothstep(0.16, 0.0, abs(vB.x + vB.y * 0.5 - band)) * smoothstep(0.9, 1.0, uT);
    vec4 col = mix(photo, badge, step(0.5, vTurn));
    // In flight every card shows a club colour.
    vec3 card = vSeed < 0.4 ? vec3(0.07, 0.33, 0.74) : vSeed < 0.8 ? vec3(0.65, 0.06, 0.28) : vec3(0.97, 0.78, 0.27);
    float air = smoothstep(0.02, 0.3, vTurn) * smoothstep(0.98, 0.7, vTurn);
    col = mix(col, vec4(card, 1.0) * max(col.a, 0.55), air * 0.62);
    // Fade out before the words on the left; phones have nothing there to protect.
    gl_FragColor = col * vShow * mix(smoothstep(uKeep, uKeep + 0.12, vAt.x), 1.0, step(uKeep, 0.0));
  }
`;

const load = async (src: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

export async function crestCards(canvas: HTMLCanvasElement, small: boolean) {
  const size = small ? "-sm" : "";
  const [blue, garnet, crest] = await Promise.all([load(`/img/photo-blue${size}.webp`), load(`/img/photo-garnet${size}.webp`), load("/img/crest.svg")]);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);

  const texture = (source: HTMLImageElement | HTMLCanvasElement) => {
    const t = new THREE.Texture(source);
    t.flipY = false;
    t.premultiplyAlpha = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  const badge = document.createElement("canvas");
  badge.width = badge.height = small ? 768 : 1024;
  badge.getContext("2d")!.drawImage(crest, 0, 0, badge.width, badge.height);

  const A = small ? cut(blue, 72, 56) : cut(blue, 104, 80);
  const B = small ? cut(badge, 54, 54) : cut(badge, 80, 80);
  // Pair them row by row, so the head becomes the top of the crest and the shoulders its point.
  const count = Math.max(A.cells.length, B.cells.length);
  const from = new Float32Array(count * 2), to = new Float32Array(count * 2), seed = new Float32Array(count * 4), first = new Float32Array(count * 2);
  let lastA = -1, lastB = -1;
  for (let i = 0; i < count; i++) {
    const a = Math.floor((i * A.cells.length) / count), b = Math.floor((i * B.cells.length) / count);
    from.set([A.cells[a].x, A.cells[a].y], i * 2);
    to.set([B.cells[b].x, B.cells[b].y], i * 2);
    first.set([a === lastA ? 0 : 1, b === lastB ? 0 : 1], i * 2);
    lastA = a;
    lastB = b;
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  const quad = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute("aFrom", new THREE.InstancedBufferAttribute(from, 2));
  geometry.setAttribute("aTo", new THREE.InstancedBufferAttribute(to, 2));
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 4));
  geometry.setAttribute("aFirst", new THREE.InstancedBufferAttribute(first, 2));
  geometry.instanceCount = count;

  const uniforms = {
    uBlue: { value: texture(blue) },
    uGarnet: { value: texture(garnet) },
    uBadge: { value: texture(badge) },
    uPhotoGrid: { value: new THREE.Vector2(A.cols, A.rows) },
    uCrestGrid: { value: new THREE.Vector2(B.cols, B.rows) },
    uView: { value: new THREE.Vector2(1, 1) },
    uPhoto: { value: new THREE.Vector4() },
    uCrest: { value: new THREE.Vector4() },
    uTouch: { value: new THREE.Vector3(-999, -999, 0) },
    uT: { value: 0 },
    uTime: { value: 0 },
    uKeep: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const camera = new THREE.Camera();

  return {
    uniforms,
    resize(width: number, height: number) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.setSize(width, height, false);
      uniforms.uView.value.set(width, height);
    },
    draw: () => renderer.render(scene, camera),
    dispose() {
      quad.dispose();
      geometry.dispose();
      material.dispose();
      [uniforms.uBlue, uniforms.uGarnet, uniforms.uBadge].forEach((u) => u.value.dispose());
      renderer.dispose();
    },
  };
}
