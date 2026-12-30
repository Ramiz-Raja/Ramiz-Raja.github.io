/** All colours are authored and output in sRGB; the canvas runs without tone mapping. */

const HAZE = /* glsl */ `
  uniform float uLights;
  vec3 haze(vec3 c, float dist) {
    vec3 air = mix(vec3(0.012, 0.018, 0.06), vec3(0.055, 0.085, 0.22), uLights);
    return mix(c, air, 1.0 - exp(-dist * 0.0042));
  }
`;

export const seatVertex = /* glsl */ `
  attribute vec3 aPos;
  attribute float aYaw;
  attribute vec2 aMosaic;
  attribute float aSize;
  attribute float aRand;
  uniform float uT;
  uniform float uTime;
  uniform vec3 uTouch;
  varying float vTouch;
  varying vec2 vMosaic;
  varying float vRand;
  varying float vFlip;
  varying float vShade;
  varying float vDist;
  varying float vX;

  void main() {
    // A wave runs out from the middle of the stand, slightly ragged like a real crowd.
    float delay = abs(aMosaic.x - 0.5) * 0.9 + aRand * 0.14 + (1.0 - aMosaic.y) * 0.08;
    float t = aMosaic.x < 0.0 ? 1.0 : smoothstep(delay, delay + 0.3, uT * 1.3);
    float angle = t * 3.14159265;
    float lean = -0.55 + (aRand - 0.5) * 0.14;

    vec3 p = position * aSize * vec3(0.94, 1.0, 1.0);
    p.yz = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * p.yz;
    float light = 0.35 + 0.65 * abs(cos(angle));
    p.yz = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * p.yz;
    // Fans under the pointer stand up and raise their cards.
    vec2 reach = (aMosaic - uTouch.xy) * vec2(88.0, 40.0);
    vTouch = aMosaic.x < 0.0 ? 0.0 : uTouch.z * exp(-dot(reach, reach) * 0.016) * (0.65 + 0.35 * aRand);
    float bob = sin(uTime * 1.6 + aRand * 40.0) * 0.02 + vTouch * (0.5 + 0.25 * sin(uTime * 9.0 + aRand * 30.0));
    float c = cos(aYaw), s = sin(aYaw);
    vec3 world = aPos + vec3(p.x * c + p.z * s, p.y + bob, -p.x * s + p.z * c);

    vec4 mv = modelViewMatrix * vec4(world, 1.0);
    vDist = -mv.z;
    vMosaic = aMosaic;
    vRand = aRand;
    vFlip = t;
    vShade = light;
    vX = aPos.x + aPos.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const seatFragment = /* glsl */ `
  uniform sampler2D uFrom;
  uniform sampler2D uTo;
  uniform float uTime;
  uniform float uCrowd;
  varying float vTouch;
  varying vec2 vMosaic;
  varying float vRand;
  varying float vFlip;
  varying float vShade;
  varying float vDist;
  varying float vX;
  ${HAZE}

  void main() {
    vec3 col;
    if (vMosaic.x < 0.0) {
      float band = step(0.5, fract(vX / 26.0));
      col = mix(vec3(0.04, 0.15, 0.40), vec3(0.34, 0.04, 0.16), band);
      col *= 0.45 + vRand * 0.75;
    } else {
      vec3 a = texture2D(uFrom, vMosaic).rgb;
      vec3 b = texture2D(uTo, vMosaic).rgb;
      col = vFlip < 0.5 ? a : b;
      col *= mix(0.86, 0.5 + vRand * 0.7, uCrowd) + vRand * 0.12;
    }
    col = mix(col, vec3(0.96, 0.77, 0.26), vTouch * 0.8);
    // Floodlight falls off towards the back rows, under the roof.
    float fall = mix(1.08, 0.84, smoothstep(0.55, 1.0, vMosaic.y));
    col *= vShade * fall * mix(0.1, 1.0, uLights);

    // Camera flashes.
    float tick = floor(uTime * 5.0 + vRand * 61.0);
    float flash = step(0.99935, fract(sin(tick * 12.9898 + vRand * 7823.3) * 43758.5453));
    col += flash * vec3(0.95, 0.97, 1.0);

    gl_FragColor = vec4(haze(col, vDist), 1.0);
  }
`;

export const plainVertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vUv;
  varying float vDist;
  void main() {
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vec4 mv = viewMatrix * w;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const concreteFragment = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vDist;
  uniform vec3 uColor;
  ${HAZE}
  void main() {
    if (vWorld.z > 0.0 && abs(vWorld.x) < 3.7 && vWorld.y < 4.4) discard;
    float up = abs(normalize(vN).y);
    vec3 col = uColor * (0.55 + 0.6 * up) * mix(0.25, 1.0, uLights);
    gl_FragColor = vec4(haze(col, vDist), 1.0);
  }
`;

export const roofFragment = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vDist;
  ${HAZE}
  void main() {
    float truss = smoothstep(0.93, 0.97, abs(fract(vUv.x / 7.5) * 2.0 - 1.0));
    float purlin = smoothstep(0.92, 0.98, abs(fract(vUv.y * 7.0) * 2.0 - 1.0));
    vec3 col = mix(vec3(0.035, 0.05, 0.13), vec3(0.13, 0.17, 0.32), max(truss, purlin * 0.5));
    col += vec3(0.10, 0.13, 0.24) * smoothstep(0.55, 0.0, vUv.y);
    gl_FragColor = vec4(haze(col * mix(0.2, 1.0, uLights), vDist), 1.0);
  }
`;

export const boardFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uSpan;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vDist;
  ${HAZE}
  void main() {
    if (vWorld.z > 0.0 && abs(vWorld.x) < 9.0) discard;
    vec3 col = texture2D(uMap, vec2(vUv.x / uSpan + uTime * 0.012, vUv.y)).rgb;
    float px = 0.86 + 0.14 * step(0.25, fract(vUv.y * 16.0));
    gl_FragColor = vec4(haze(col * px * mix(0.12, 1.15, uLights), vDist * 0.6), 1.0);
  }
`;

/** Pitch markings are distance fields, so the chalk stays sharp at any camera height. */
export const pitchFragment = /* glsl */ `
  varying vec3 vWorld;
  varying float vDist;
  uniform vec3 uBall;
  ${HAZE}

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float box(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return abs(length(max(d, 0.0)) + min(max(d.x, d.y), 0.0));
  }

  void main() {
    vec2 p = vWorld.xz;
    vec2 q = abs(p);

    float d = box(p, vec2(52.5, 34.0));
    if (q.y < 34.0) d = min(d, q.x);
    d = min(d, abs(length(p) - 9.15));
    d = min(d, length(p) - 0.12);
    d = min(d, box(vec2(q.x - 52.5 + 8.25, p.y), vec2(8.25, 20.16)));
    d = min(d, box(vec2(q.x - 52.5 + 2.75, p.y), vec2(2.75, 9.16)));
    d = min(d, length(vec2(q.x - 41.5, p.y)) - 0.12);
    if (q.x < 36.0) d = min(d, abs(length(vec2(q.x - 41.5, p.y)) - 9.15));
    if (q.x < 52.5 && q.y < 34.0) d = min(d, abs(length(q - vec2(52.5, 34.0)) - 1.0));

    float w = max(fwidth(d), 0.004);
    float chalk = 1.0 - smoothstep(0.065 - w * 0.5, 0.065 + w, d);

    bool inside = q.x < 54.5 && q.y < 36.0;
    float mow = step(0.5, fract(p.x / 10.5)) * 0.5 + step(0.5, fract(p.y / 11.333)) * 0.5;
    vec3 grass = mix(vec3(0.020, 0.105, 0.265), vec3(0.030, 0.160, 0.380), mow);
    float near = exp(-vDist * 0.055);
    float blade = noise(p * vec2(42.0, 15.0)) * 0.6 + noise(p * vec2(95.0, 38.0)) * 0.4;
    grass *= mix(1.0, 0.45 + blade * 1.1, near);
    grass *= 0.9 + 0.2 * noise(p * 0.35);
    vec3 col = inside ? grass : vec3(0.05, 0.075, 0.17);
    col = mix(col, vec3(0.86, 0.90, 0.95) * (0.8 + 0.2 * blade), chalk * 0.88);

    // Four floodlight shadows cross under the ball.
    float h = uBall.y;
    float sh = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 dir = vec2(i < 2 ? 1.0 : -1.0, (i == 0 || i == 2) ? 0.8 : -0.8);
      vec2 r = p - uBall.xz - dir * h * 0.9;
      vec2 u = normalize(dir);
      vec2 k = vec2(dot(r, u) * 0.62, dot(r, vec2(-u.y, u.x)));
      sh += 1.0 - smoothstep(0.12, 0.42 + h * 0.12, length(k));
    }
    col *= 1.0 - min(0.6, sh * 0.26 / (1.0 + h * 0.5));

    float pool = 1.0 - 0.32 * smoothstep(20.0, 62.0, length(p * vec2(0.8, 1.1)));
    gl_FragColor = vec4(haze(col * pool * mix(0.13, 1.18, uLights), vDist), 1.0);
  }
`;

/** Letters painted on the grass. A marking machine lays them down line by line, left to right. */
export const groundFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uDone;
  uniform float uLines;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vDist;
  ${HAZE}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    float line = floor((1.0 - vUv.y) * uLines);
    float front = uDone * uLines * 1.04 - line;
    float laid = smoothstep(0.0, 0.03, front - vUv.x);
    float a = texture2D(uMap, vUv).r * laid;
    if (a < 0.01) discard;
    // Paint sits on the blades, so the mowing pattern and a little grain still show.
    float mow = step(0.5, fract(vWorld.x / 10.5)) * 0.5 + step(0.5, fract(vWorld.z / 11.333)) * 0.5;
    float grain = hash(floor(vWorld.xz * 7.0));
    vec3 gold = vec3(0.97, 0.76, 0.24) * (0.88 + 0.12 * mow) * (0.93 + 0.09 * grain);
    float wet = smoothstep(0.10, 0.0, abs(front - vUv.x - 0.03)) * step(uDone, 0.995);
    gold += wet * 0.35;
    gl_FragColor = vec4(haze(gold * mix(0.13, 1.0, uLights), vDist * 0.55), a * 0.96);
  }
`;

/** Truncated icosahedron: a direction belongs to whichever face plane it meets first. */
export const ballFragment = /* glsl */ `
  varying vec3 vObj;
  varying vec3 vN;
  varying vec3 vView;
  uniform float uLights;
  void main() {
    vec3 n = normalize(vObj);
    float g = 1.6180339887;
    float best = -1.0, second = -1.0;
    bool pent = false;
    for (int i = 0; i < 12; i++) {
      float a = (i & 1) == 0 ? 1.0 : -1.0;
      float b = (i & 2) == 0 ? g : -g;
      int k = i / 4;
      vec3 c = k == 0 ? vec3(0.0, a, b) : (k == 1 ? vec3(a, b, 0.0) : vec3(b, 0.0, a));
      float v = dot(n, normalize(c)) / 2.32744;
      if (v > best) { second = best; best = v; pent = true; } else if (v > second) second = v;
    }
    for (int i = 0; i < 20; i++) {
      vec3 c;
      if (i < 8) c = vec3((i & 1) == 0 ? 1.0 : -1.0, (i & 2) == 0 ? 1.0 : -1.0, (i & 4) == 0 ? 1.0 : -1.0);
      else {
        int j = i - 8;
        float a = (j & 1) == 0 ? 1.0 / g : -1.0 / g;
        float b = (j & 2) == 0 ? g : -g;
        int k = j / 4;
        c = k == 0 ? vec3(0.0, a, b) : (k == 1 ? vec3(a, b, 0.0) : vec3(b, 0.0, a));
      }
      float v = dot(n, normalize(c)) / 2.26728;
      if (v > best) { second = best; best = v; pent = false; } else if (v > second) second = v;
    }
    float seam = smoothstep(0.0, 0.0065, best - second);
    vec3 col = pent ? vec3(0.50, 0.03, 0.20) : vec3(0.95, 0.95, 0.97);
    col *= mix(0.45, 1.0, seam);
    vec3 N = normalize(vN);
    float top = 0.36 + 0.64 * smoothstep(-0.7, 0.9, N.y);
    float rim = pow(1.0 - max(dot(N, normalize(vView)), 0.0), 3.0);
    vec3 H = normalize(normalize(vView) + vec3(0.3, 1.0, 0.2));
    float spec = pow(max(dot(N, H), 0.0), 60.0);
    col = col * top + rim * vec3(0.10, 0.16, 0.34) + spec * 0.45;
    gl_FragColor = vec4(col * mix(0.2, 1.0, uLights), 1.0);
  }
`;

export const ballVertex = /* glsl */ `
  varying vec3 vObj;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    vObj = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vView = cameraPosition - w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const skyFragment = /* glsl */ `
  varying vec3 vWorld;
  uniform float uLights;
  void main() {
    float h = normalize(vWorld).y;
    vec3 night = mix(vec3(0.05, 0.07, 0.20), vec3(0.012, 0.018, 0.065), smoothstep(0.0, 0.6, h));
    vec3 glow = vec3(0.10, 0.10, 0.24) * exp(-max(h, 0.0) * 4.0);
    vec3 sky = night + glow * uLights;
    gl_FragColor = vec4(mix(vec3(0.02, 0.03, 0.095), sky, smoothstep(-0.12, 0.02, h)), 1.0);
  }
`;

/** Soft beams dropping from each lamp bank. */
export const beamFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uLights;
  void main() {
    float across = 1.0 - abs(vUv.x * 2.0 - 1.0);
    float along = pow(vUv.y, 2.2);
    gl_FragColor = vec4(vec3(0.55, 0.68, 1.0), across * across * along * 0.10 * uLights);
  }
`;

export const glowFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uLights;
  varying float vOn;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p * vec2(1.0, 1.25));
    float halo = pow(max(0.0, 1.0 - d), 3.0) * 0.55;
    float streak = pow(max(0.0, 1.0 - abs(p.y) * 14.0), 2.0) * pow(max(0.0, 1.0 - abs(p.x)), 2.5) * 0.35;
    gl_FragColor = vec4(vec3(0.78, 0.87, 1.0), (halo + streak) * vOn);
  }
`;

/** Paper falling from the stands. */
export const confettiVertex = /* glsl */ `
  attribute vec3 aSeed;
  attribute vec3 aTint;
  uniform float uTime;
  varying vec3 vTint;
  varying float vLight;
  varying float vSeed;
  void main() {
    float t = uTime * (0.055 + aSeed.y * 0.05) + aSeed.z;
    float fall = fract(t);
    vec3 at = vec3((aSeed.x - 0.5) * 100.0, 44.0 * (1.0 - fall), -50.0 + aSeed.y * 58.0);
    at.x += sin(uTime * 0.8 + aSeed.z * 40.0) * 1.6;
    float a = uTime * (2.0 + aSeed.x * 3.0) + aSeed.z * 30.0;
    float b = uTime * (1.4 + aSeed.y * 2.0);
    vec3 p = position * vec3(0.42, 0.62, 1.0);
    p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz;
    p.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xz;
    vLight = 0.55 + 0.6 * abs(cos(a));
    vTint = aTint;
    vSeed = fract(aSeed.x * 7.0 + aSeed.y * 13.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(at + p, 1.0);
  }
`;
export const confettiFragment = /* glsl */ `
  uniform float uAmount;
  varying vec3 vTint;
  varying float vLight;
  varying float vSeed;
  void main() {
    if (vSeed > uAmount) discard;
    gl_FragColor = vec4(vTint * vLight, 1.0);
  }
`;
