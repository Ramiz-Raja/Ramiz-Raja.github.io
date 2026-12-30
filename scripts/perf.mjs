// Frame pacing, layout shift, paint timing and transfer size. Run on its own; parallel work skews frame times.
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const [label, opts, cpu] of [["desktop", { viewport: { width: 1440, height: 900 } }, 1], ["phone, 4x slower CPU", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, 4]]) {
  const page = await (await browser.newContext(opts)).newPage();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  const size = {};
  page.on("response", async (r) => {
    const b = await r.body().catch(() => null);
    const t = r.request().resourceType();
    if (b) size[t] = (size[t] ?? 0) + (["script", "stylesheet", "document"].includes(t) ? (await import("node:zlib")).gzipSync(b).length : b.length) / 1024;
  });
  await page.addInitScript(() => {
    window.cls = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.cls += e.hadRecentInput ? 0 : e.value))).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto("http://127.0.0.1:4173/");
  await page.waitForFunction(() => document.documentElement.dataset.stadium === "ready");
  const ready = await page.evaluate(() => performance.now());
  await page.waitForTimeout(2800);
  // Read this before scrolling: scripted scrolling is not counted as input, so later content would replace it.
  const lcp = await page.evaluate(() => window.lcp);
  const frames = (scroll) => page.evaluate(async (s) => {
    document.documentElement.style.scrollBehavior = "auto";
    const t = [];
    let last = performance.now();
    const end = last + 3500;
    while (last < end) {
      await new Promise(requestAnimationFrame);
      const n = performance.now();
      t.push(n - last);
      last = n;
      if (s) scrollBy(0, s);
    }
    t.sort((a, b) => a - b);
    return `${(1000 / (t.reduce((a, b) => a + b) / t.length)).toFixed(0)} fps, p95 ${t[Math.floor(t.length * 0.95)].toFixed(1)}ms`;
  }, scroll);
  console.log(label);
  console.log("  hero still  ", await frames(0));
  console.log("  hero scroll ", await frames(9));
  await page.evaluate(() => scrollTo(0, document.querySelector("#skills").offsetTop + 500));
  console.log("  into tifo   ", await frames(18));
  console.log("  stadium ready", ready.toFixed(0) + "ms", "LCP", lcp?.toFixed(0) + "ms", "CLS", (await page.evaluate(() => window.cls)).toFixed(4));
  console.log("  kB", Object.entries(size).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(", "));
  const gl = await page.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"); const e = g.getExtension("WEBGL_debug_renderer_info"); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); });
  if (cpu === 1) console.log("  gpu", gl);
  await page.context().close();
}
await browser.close();
