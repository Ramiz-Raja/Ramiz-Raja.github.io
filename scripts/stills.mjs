// Renders the no-WebGL fallbacks (stadium, shirt and trophies) and the link-preview image from the real scene.
// usage: serve the build on :4173, then node scripts/stills.mjs
import { chromium } from "playwright-core";
import sharp from "sharp";

const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const CLOTH = 90 * 90 * 6; // Points in the sheet of cloth: how the shirt is told apart from everything else being drawn.
const shoot = async (width, height, css, bare = false, scroll = 0) => {
  // Without motion there is no confetti, and the floodlights are already on.
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
  // The empty stadium: the page adds the shirt itself.
  if (bare) await page.addInitScript((size) => {
    const gl = WebGL2RenderingContext.prototype, { drawElements } = gl;
    gl.drawElements = function (mode, count, ...rest) { if (count !== size) drawElements.call(this, mode, count, ...rest); };
  }, CLOTH);
  await page.goto("http://127.0.0.1:4173/");
  await page.waitForFunction(() => document.documentElement.dataset.stadium === "ready");
  await page.addStyleTag({ content: css });
  await page.evaluate((y) => scrollTo(0, y * innerHeight), scroll);
  await page.waitForTimeout(2000);
  const png = await page.screenshot();
  await page.close();
  return sharp(png);
};
/** The shirt alone, cut out: drawn once on black and once on white, which gives its exact edges. */
const shirt = async () => {
  const draw = async (paper) => {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1.5, reducedMotion: "reduce" });
    await page.addInitScript(([paper, size]) => {
      const gl = WebGL2RenderingContext.prototype;
      const { drawElements, clearColor } = gl;
      gl.drawElements = function (mode, count, ...rest) { if (count === size) drawElements.call(this, mode, count, ...rest); };
      gl.drawArrays = gl.drawElementsInstanced = gl.drawArraysInstanced = () => {};
      gl.clearColor = function () { clearColor.call(this, paper, paper, paper, 1); };
    }, [paper, CLOTH]);
    await page.goto("http://127.0.0.1:4173/");
    await page.waitForFunction(() => document.documentElement.dataset.stadium === "ready");
    await page.waitForTimeout(2500);
    const b = await page.locator("[data-shirt]").boundingBox();
    const pad = b.width * 0.08; // Sleeves reach past the frame; Hero.module.css adds the same margin.
    const box = { x: b.x - pad, y: b.y - pad, width: b.width + pad * 2, height: b.height + pad * 2 };
    await page.addStyleTag({ content: "main, header { visibility: hidden !important }" });
    const png = await page.screenshot({ clip: box });
    await page.close();
    return sharp(png).resize(900, 900).removeAlpha().raw().toBuffer();
  };
  const [black, white] = await Promise.all([draw(0), draw(1)]);
  const out = Buffer.alloc(900 * 900 * 4);
  for (let i = 0; i < 900 * 900; i++) {
    const alpha = 1 - Math.max(0, white[i * 3 + 1] - black[i * 3 + 1]) / 255;
    for (let k = 0; k < 3; k++) out[i * 4 + k] = alpha > 0.01 ? Math.min(255, black[i * 3 + k] / alpha) : 0;
    out[i * 4 + 3] = Math.round(alpha * 255);
  }
  await sharp(out, { raw: { width: 900, height: 900, channels: 4 } }).webp({ quality: 86 }).toFile("public/img/home-shirt.webp");
};
const trophies = async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1.5, reducedMotion: "reduce" });
  await page.goto("http://127.0.0.1:4173/");
  await page.locator("[data-cabinet]").scrollIntoViewIfNeeded();
  await page.waitForSelector("[data-cabinet] [data-live]");
  await page.addStyleTag({ content: `html, body, body * { background: none !important; box-shadow: none !important; border-color: #0000 !important; border-image: none !important; }
    body > *:not(main), [data-lamp], [data-niche] img, canvas { display: none !important; }
    [data-cabinet] canvas { display: block !important; }` });
  const niches = await page.locator("[data-niche]").all();
  for (const [i, niche] of niches.entries()) {
    const png = await niche.screenshot({ omitBackground: true });
    await sharp(png).resize(560, 460, { fit: "contain", background: "#0000" }).webp({ quality: 84 }).toFile(`public/img/trophy-${i + 1}.webp`);
  }
  await page.close();
};
await Promise.all([
  trophies(),
  shirt(),
  shoot(1600, 1000, "main, header { visibility: hidden !important }", true).then((i) => i.webp({ quality: 78 }).toFile("public/img/stadium.webp")),
  shoot(1400, 735, "header, [data-copy]:not([data-road]) { display: none !important }").then((i) => i.resize(1200, 630).jpeg({ quality: 84 }).toFile("public/img/share.jpg")),
]);
await browser.close();
