/**
 * Shared state between the page (which writes scroll progress) and the 3D
 * stadium (which reads it every frame). Kept outside React so scrolling never
 * triggers a render.
 */
export type Shot = "hero" | "football" | "contact";

export const stage = {
  /** 0 = in the tunnel, 1 = on the pitch. */
  intro: 1,
  hero: 0,
  football: 0,
  contact: 0,
  shot: "hero" as Shot,
  pointerX: 0,
  pointerY: 0,
  pointerOn: false,
  reducedMotion: false,
  ball: { y: 0, v: 0, spin: 0, kick: false },
  /** Screen position of the ball, for the button laid over it. */
  ballScreen: { x: 0, y: 0, r: 0 },
  /** Where the page keeps room for the shirt (centre and height, in pixels). */
  shirt: { x: 0, y: 0, h: 0 },
  /** The opening camera, once the visitor is out of the tunnel. */
  home: null as null | { p: [number, number, number]; l: [number, number, number]; fov: number },
};

type Listener = () => void;
const listeners = new Set<Listener>();
let visible: Shot | null = "hero";

/** Which 3D window is on screen; null pauses rendering entirely. */
export const windowStore = {
  get: () => visible,
  set(next: Shot | null) {
    if (next === visible) return;
    visible = next;
    if (next) stage.shot = next;
    listeners.forEach((l) => l());
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => t * t * (3 - 2 * t);
