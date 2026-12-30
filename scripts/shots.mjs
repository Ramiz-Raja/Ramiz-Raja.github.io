// usage: node scripts/shots.mjs <WxH> <name=selector@offsetInViewports> ...
// Screenshots the built site (served on :4173) in Edge. Each argument group runs as its own page.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

mkdirSync(".shots", { recursive: true });

const [size, ...targets] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const mobile = width < 700;
const lanes = 3;
const queue = [...targets];

await Promise.all(
  Array.from({ length: Math.min(lanes, queue.length) }, async () => {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
    page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
    page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
    page.on("response", (r) => r.status() >= 400 && console.log(r.status(), r.url()));
    await page.goto("http://127.0.0.1:4173/");
    await page.waitForFunction(() => document.documentElement.dataset.stadium === "ready", null, { timeout: 20000 }).catch(() => console.log("stadium not ready"));
    await page.waitForTimeout(2600);
    for (let t; (t = queue.shift()); ) {
      const [, name, selector, offset] = t.match(/^(.+?)=(.+?)@(-?[\d.]+)$/);
      await page.evaluate(([sel, o]) => {
        document.documentElement.style.scrollBehavior = "auto";
        const top = document.querySelector(sel).getBoundingClientRect().top + scrollY;
        scrollTo(0, top + o * innerHeight);
      }, [selector, Number(offset)]);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `.shots/${name}.png` });
    }
    await page.close();
  }),
);
await browser.close();
