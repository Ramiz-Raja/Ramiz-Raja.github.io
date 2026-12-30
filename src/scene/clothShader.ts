import * as THREE from "three";

/** One light sheet of cloth, pinned at the shoulders and moving in the air. Shared by both shirts. */
export const vertex = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uPush;
  varying vec2 vUv;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vec3 p = position;
    float hang = 1.0 - uv.y;
    // Shoulders are pinned; the hem moves most.
    float body = 1.0 - pow(abs(p.x) / 1.1, 2.0);
    p.z += 0.26 * max(body, 0.0);
    p.z += sin(p.x * 5.0 + uTime * 1.5) * 0.045 * hang;
    p.z += sin(p.x * 2.6 - p.y * 3.4 + uTime * 1.1) * 0.075 * hang;
    p.x += sin(p.y * 2.4 + uTime * 0.9) * 0.03 * hang;
    vec2 d = p.xy - uPointer;
    p.z -= exp(-dot(d, d) * 7.0) * 0.3 * uPush;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vView = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;
export const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uLights;
  varying vec2 vUv;
  varying vec3 vView;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    // A clean, soft edge at any size.
    float edge = clamp((t.a - 0.5) / max(fwidth(t.a), 0.001) + 0.5, 0.0, 1.0);
    if (edge <= 0.0) discard;
    t.rgb /= max(t.a, 0.01);
    vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
    if (n.z < 0.0) n = -n;
    float key = max(dot(n, normalize(vec3(-0.55, 0.5, 0.75))), 0.0);
    float side = max(dot(n, normalize(vec3(0.9, 0.1, 0.35))), 0.0);
    float sheen = pow(1.0 - n.z, 2.0);
    vec3 col = t.rgb * (0.3 + 1.0 * key) + vec3(0.10, 0.17, 0.42) * side * 0.35 + sheen * 0.10;
    gl_FragColor = vec4((gl_FrontFacing ? col : t.rgb * 0.25) * uLights, edge);
  }
`;

/** The outline fades to nothing, so colours are stored multiplied by it: no dark fringe at the edge. */
export function clothTexture(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas);
  t.premultiplyAlpha = true;
  t.anisotropy = 8;
  return t;
}

export const CLOTH = 2.3; // width and height of the sheet
export const clothGeometry = () => new THREE.PlaneGeometry(CLOTH, CLOTH, 90, 90);
