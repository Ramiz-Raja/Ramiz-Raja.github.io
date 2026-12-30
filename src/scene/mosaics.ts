import * as THREE from "three";
import { FAR_COLS, ROWS } from "./bowl";

/** Each pixel of these textures is one card held up in the far stand. */

const BLUE = "#0f4fb4";
const BLUE_DARK = "#0b3a86";
const GARNET = "#9c0e47";
const GOLD = "#f7c744";

function canvas() {
  const c = document.createElement("canvas");
  c.width = FAR_COLS;
  c.height = ROWS;
  return { c, g: c.getContext("2d", { willReadFrequently: true })! };
}

function texture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
}

function stripes(g: CanvasRenderingContext2D, a: string, b: string, width = 16) {
  for (let x = 0; x < FAR_COLS; x += width) {
    g.fillStyle = (x / width) % 2 ? a : b;
    g.fillRect(x, 0, width, ROWS);
  }
}

export function stripeMosaic() {
  const { c, g } = canvas();
  stripes(g, BLUE, GARNET);
  return texture(c);
}

/** On narrow screens only the middle of the stand is visible, so the words stack. */
export function wordMosaic(family: string, narrow: boolean) {
  const { c, g } = canvas();
  g.fillStyle = BLUE;
  g.fillRect(0, 0, FAR_COLS, ROWS);
  g.fillStyle = BLUE_DARK;
  g.fillRect(0, ROWS - 35, FAR_COLS, 1);
  g.fillStyle = GOLD;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";

  const fit = (text: string, width: number, baseline: number, height: number) => {
    g.save();
    g.font = `900 100px ${family}`;
    const m = g.measureText(text);
    // Scale from the measured capital height so accents may rise above the line.
    const cap = g.measureText("U").actualBoundingBoxAscent;
    g.translate(FAR_COLS / 2, baseline);
    g.scale(width / m.width, height / cap);
    g.fillText(text, 0, 0);
    g.restore();
  };

  if (narrow) {
    fit("MÉS", 38, 23, 14);
    fit("QUE UN", 62, 42, 15);
    fit("PORTFOLIO", 76, 74, 23);
  } else {
    fit("MÉS QUE UN", 128, 38, 27);
    fit("PORTFOLIO", 158, 75, 29);
  }

  // Cards are one colour each: snap antialiased pixels to the nearest state.
  const img = g.getImageData(0, 0, FAR_COLS, ROWS);
  for (let i = 0; i < img.data.length; i += 4) {
    const gold = img.data[i] > 118;
    if (gold) img.data.set([240, 190, 60, 255], i);
  }
  g.putImageData(img, 0, 0);
  return texture(c);
}

const TONES: [number, number, number][] = [
  [9, 14, 48],
  [58, 10, 46],
  [128, 12, 58],
  [196, 30, 62],
  [232, 104, 66],
  [243, 178, 84],
  [252, 226, 176],
];

export async function portraitMosaic(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const { c, g } = canvas();
  stripes(g, BLUE, BLUE_DARK, 11);

  const { c: p, g: pg } = canvas();
  // Cards look wider than they are tall from the pitch, so squash to compensate.
  // Lift the face clear of the walkway between the tiers.
  const h = 75;
  const w = (h * image.width) / image.height / 1.2;
  const x = (FAR_COLS - w) / 2;
  pg.drawImage(image, x, -2, w, h);
  pg.drawImage(p, x, h - 5, w, 1, x, h - 3, w, ROWS - h + 3);

  const out = g.getImageData(0, 0, FAR_COLS, ROWS);
  const data = pg.getImageData(0, 0, FAR_COLS, ROWS).data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const l = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255;
    const curved = Math.min(1, Math.max(0, (l - 0.09) / 0.8));
    const tone = TONES[Math.min(TONES.length - 1, Math.floor(curved * TONES.length))];
    out.data.set([...tone, 255], i);
  }
  g.putImageData(out, 0, 0);
  return texture(c);
}

/** The words as paint on the grass: one channel for the letters, white on black. */
export function groundTexture(family: string, lines: string[]) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = lines.length > 1 ? 1024 : 420;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.font = `900 200px ${family}`;
  const cap = g.measureText("H").actualBoundingBoxAscent;
  const row = c.height / lines.length;
  lines.forEach((text, i) => {
    g.save();
    g.translate(c.width / 2, row * (i + 1) - row * 0.07);
    g.scale((c.width * 0.985) / g.measureText(text).width, (row * 0.86) / cap);
    g.fillText(text, 0, 0);
    g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 16;
  return t;
}

/** Scrolling text for the pitchside boards. */
export function boardTexture(family: string) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#07103a";
  g.fillRect(0, 0, 2048, 64);
  const parts: [string, string, string][] = [
    ["RAMIZ RAJA", "#9c0e47", GOLD],
    ["SOFTWARE ENGINEER", "#07103a", GOLD],
    ["GENERATIVE AI", "#0f4fb4", GOLD],
    ["MÉS QUE UN PORTFOLIO", "#07103a", GOLD],
  ];
  const w = 512;
  g.textAlign = "center";
  g.textBaseline = "middle";
  parts.forEach(([text, bg, fg], i) => {
    g.fillStyle = bg;
    g.fillRect(i * w, 0, w, 64);
    g.fillStyle = fg;
    g.font = `800 40px ${family}`;
    const m = g.measureText(text).width;
    g.save();
    g.translate(i * w + w / 2, 34);
    g.scale(Math.min(1.3, (w - 60) / m), 1);
    g.fillText(text, 0, 0);
    g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
