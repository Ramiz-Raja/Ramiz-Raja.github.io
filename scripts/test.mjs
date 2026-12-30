// End-to-end checks against the built site on :4173. Independent checks run in parallel.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const URL_ = "http://127.0.0.1:4173/";
const gpu = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
const [browser, flat] = await Promise.all([
  chromium.launch({ channel: "msedge", args: gpu }),
  chromium.launch({ channel: "msedge", args: ["--disable-3d-apis"] }),
]);
const results = [];
const ok = (name, pass, info = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${info ? `: ${info}` : ""}`);

async function open(options = {}, b = browser) {
  const context = await b.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && page.errors.push(m.text()));
  await page.goto(URL_);
  await page.waitForFunction(() => document.documentElement.dataset.stadium === "ready", null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => (document.documentElement.style.scrollBehavior = "auto"));
  return page;
}
const jump = (page, sel, o = 0) =>
  page.evaluate(([s, k]) => scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY + k * innerHeight), [sel, o]);

const checks = {
  async cv() {
    const page = await open();
    const want = createHash("sha256").update(readFileSync("public/cv/Ramiz-Raja-Raees-CV.pdf")).digest("hex");
    for (const link of await page.locator("a[download]").all()) {
      const [d] = await Promise.all([page.waitForEvent("download"), link.evaluate((a) => a.click())]);
      const got = createHash("sha256").update(readFileSync(await d.path())).digest("hex");
      ok("CV download", got === want, d.suggestedFilename());
    }
    await page.context().close();
  },
  async links() {
    const page = await open();
    const bad = await page.$$eval("a[href^='#']", (as) => as.filter((a) => !document.getElementById(a.hash.slice(1))).map((a) => a.hash));
    ok("in-page links resolve", !bad.length, bad.join(" "));
    const empty = await page.$$eval("a", (as) => as.filter((a) => !a.getAttribute("href") || a.getAttribute("href") === "#").length);
    ok("no empty links", empty === 0);
    await jump(page, "#education");
    await page.click("nav a[href='#projects']");
    await page.waitForTimeout(400);
    ok("nav jumps to section", Math.abs(await page.$eval("#projects", (e) => e.getBoundingClientRect().top)) < 100);
    await page.waitForTimeout(500);
    ok("no console errors", !page.errors.length, page.errors.join(" | "));
    await page.context().close();
  },
  async order() {
    const page = await open();
    const ids = await page.$$eval("main > section", (e) => e.map((x) => x.id).join(" "));
    ok("section order", ids === "top about experience projects skills education contact football", ids);
    ok("team sheet starts with the strongest", (await page.locator("#skills ol button").first().textContent()) === "Python");
    await page.context().close();
  },
  async form() {
    const page = await open();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Page.enable");
    let target = "";
    cdp.on("Page.frameRequestedNavigation", (e) => (target = e.url));
    await jump(page, "#contact");
    await page.click("form button[type=submit]");
    ok("empty form is blocked", (await page.textContent("form [role=status]")) === "" && !target);
    await page.fill("[name=name]", "Ana");
    await page.fill("[name=email]", "ana@example.com");
    await page.fill("[name=message]", "Hello & welcome\nLine two");
    await page.click("form button[type=submit]");
    await page.waitForTimeout(400);
    ok("form opens a prefilled email", target.startsWith("mailto:raja.ramiz.mukhtar6@gmail.com?subject=") && target.includes("Hello%20%26%20welcome%0ALine%20two"), (await page.textContent("form [role=status]")).slice(0, 50));
    await page.context().close();
  },
  async play() {
    const page = await open();
    await page.waitForTimeout(3600);
    const ball = page.getByRole("button", { name: "Kick the ball" });
    // Both kicks and the check run inside the page, so a busy machine cannot stretch the gap past the ball's flight.
    const count = await ball.evaluate(async (b) => {
      b.click();
      await new Promise((r) => setTimeout(r, 200));
      b.click();
      for (let i = 0; i < 20 && b.textContent !== "2 in a row"; i++) await new Promise((r) => setTimeout(r, 20));
      return b.textContent;
    });
    ok("ball keeps count", count === "2 in a row", count);
    // Change project and change back before the card finishes turning.
    await jump(page, "#project-hr");
    await page.waitForTimeout(1200);
    await jump(page, "#project-icd");
    await page.waitForTimeout(110);
    await jump(page, "#project-hr");
    await page.waitForTimeout(1200);
    ok("card survives a fast reversal", (await page.locator("[data-turning]").count()) === 0);
    await jump(page, "#skills", 0.5);
    await page.getByRole("button", { name: "RehabTech", exact: true }).click();
    const called = await page.locator("[data-pitch] button[data-called]").allTextContents();
    ok("line-up filter", called.sort().join() === "FastAPI,Python,React", called.join());
    await page.locator("[data-pitch] button", { hasText: "XGBoost" }).focus();
    ok("players work from the keyboard", (await page.textContent("#skills h3")) === "XGBoost");
    await page.context().close();
  },
  async story() {
    const page = await open();
    const bright = () => page.evaluate(() => [...document.querySelectorAll("[data-photo] img")].map((i) => i.alt).join("|"));
    ok("photo and crest are described", (await bright()).includes("Ramiz Raja smiling") && (await bright()).includes("crest"));
    await jump(page, "[data-photo]", 0);
    await page.waitForSelector("[data-photo] [data-live]", { timeout: 8000 });
    await jump(page, "[data-photo]", 1.4);
    await page.waitForFunction(() => document.querySelector("[data-crest]"), null, { timeout: 4000 });
    ok("photo turns into the crest", true);
    const inked = () => page.$eval("#ink rect", (r) => Number(r.getAttribute("width")));
    await jump(page, "[data-contract]", -0.4);
    await page.waitForTimeout(900);
    const before = await inked();
    await jump(page, "[data-contract]", 1.55);
    // Wait for the result itself, not a fixed time: a busy machine draws fewer frames.
    const reached = (test) => page.waitForFunction(test, null, { timeout: 8000 }).then(() => true, () => false);
    const signed = await reached(() => Number(document.querySelector("#ink rect").getAttribute("width")) > 595);
    ok("contract gets signed", before < 5 && signed, `${before} to ${await inked()}`);
    await jump(page, "[data-board]", -0.05);
    ok("board brings on the Software Engineer", await reached(() => {
      const [off, on] = [...document.querySelectorAll("[data-board] [data-lit] span")].map((e) => getComputedStyle(e));
      return on && on.clipPath === "inset(0px)" && Number(off.opacity) < 0.4;
    }));
    ok("shirt number is 10", (await page.locator("[aria-label*='number 10']").count()) === 1);
    ok("no errors on the way", !page.errors.length, page.errors.join(" | "));
    await page.context().close();
  },
  async cabinet() {
    const page = await open();
    await jump(page, "[data-cabinet]");
    await page.waitForSelector("[data-cabinet] [data-live]", { timeout: 20000 });
    const door = page.locator("[data-door='left']");
    await door.waitFor({ state: "hidden", timeout: 10000 });
    ok("cabinet doors open", true);
    const links = await page.locator("[data-cabinet] a").evaluateAll((all) => all.map((a) => a.href));
    ok("six trophies, each with its own proof", new Set(links).size === 6 && links.every((l) => /^https:\/\/(www\.credly|credsverse)\.com\//.test(l)));
    await page.locator("[data-cabinet] a").first().focus();
    await page.keyboard.press("Tab");
    ok("trophies work from the keyboard", (await page.evaluate(() => document.activeElement.getAttribute("aria-label"))).includes("Google AI Essentials"));
    await page.context().close();
  },
  async mobile() {
    const page = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const menu = page.locator("#menu");
    await page.click("button[aria-controls=menu]");
    ok("menu opens", await menu.waitFor({ timeout: 5000 }).then(() => true, () => false));
    await page.keyboard.press("Escape");
    ok("menu closes with Escape", await menu.waitFor({ state: "hidden", timeout: 3000 }).then(() => true, () => false));
    const small = await page.$$eval("main button, main a, header button", (els) =>
      els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 24).map((e) => e.textContent.trim()));
    ok("touch targets", !small.length, small.join(", "));
    await page.context().close();
  },
  async overflow() {
    const page = await open();
    for (const [width, height] of [[320, 700], [390, 800], [600, 800], [768, 1000], [961, 700], [1100, 760], [1440, 900], [2200, 1100], [667, 375], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(250);
      const wide = await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        const out = document.documentElement.scrollWidth > w ? ["page scrolls sideways"] : [];
        for (const e of document.querySelectorAll("main h2 .line, main h3, main h4, main p, main dd, .btn, form, main h1 span, [data-contract] dt")) {
          if (getComputedStyle(e).visibility === "hidden") continue;
          const r = e.getBoundingClientRect();
          if (r.width && (r.right > w + 1 || r.left < -1)) out.push(e.textContent.slice(0, 30));
          if (e.matches("h2 .line") && e.scrollWidth > e.clientWidth + 1) out.push(`clipped: ${e.textContent}`);
        }
        return out;
      });
      ok(`fits at ${width}x${height}`, !wide.length, wide.join(" | "));
    }
    await page.context().close();
  },
  /** The tilted pitch swings towards you, so measure where it really lands on every kind of screen. */
  async pitch() {
    const sizes = [[2560, 1300], [1886, 845], [1440, 900], [1366, 650], [1100, 760], [961, 700], [820, 1180], [390, 844], [320, 640], [844, 390]];
    await Promise.all(sizes.map(async ([width, height]) => {
      const page = await open({ viewport: { width, height } });
      await jump(page, "[data-pitch]", -0.1);
      // Wait until it has finished tipping back and is standing still.
      await page.waitForFunction(() => {
        const p = document.querySelector("[data-pitch]");
        const now = `${p.style.getPropertyValue("--tilt")} ${getComputedStyle(p).transform}`;
        const still = now === window.before && now.startsWith("40deg") && !p.getAnimations().length;
        window.before = now;
        return still;
      }, null, { polling: 400, timeout: 15000 }).catch(() => ok("pitch settles", false));
      const hit = await page.evaluate(() => {
        const box = (e) => e.getBoundingClientRect();
        const pitch = box(document.querySelector("[data-pitch]"));
        const text = ["#skills .head", "#skills .subhead", "#skills [aria-live]", "#skills fieldset"].map((q) => document.querySelector(q));
        return text.filter((e) => { const b = box(e); return b.left < pitch.right && b.right > pitch.left && b.top < pitch.bottom + 8 && b.bottom > pitch.top; }).map((e) => e.className || e.tagName);
      });
      ok(`pitch covers nothing at ${width}x${height}`, !hit.length, hit.join(", "));
      await page.context().close();
    }));
  },
  async axe() {
    const page = await open({ reducedMotion: "reduce" });
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const found = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] });
      return r.violations.map((v) => `${v.id} (${v.impact}) ${v.nodes.slice(0, 4).map((n) => n.target.join(" ") + " " + (n.any[0]?.message ?? "")).join("; ")}`);
    });
    ok("accessibility (axe)", !found.length, found.join("\n      "));
    for (const [n, s, o] of [["rm-hero", "#top", 0], ["rm-foot", "#football", 0], ["rm-tifo", "#football", 1]]) {
      await jump(page, s, o);
      await page.waitForTimeout(500);
      await page.screenshot({ path: `.shots/${n}.png` });
    }
    await page.context().close();
  },
  async noWebGL() {
    const page = await open({}, flat);
    ok("still image without WebGL", (await page.locator("[data-still]").count()) === 1 && !page.errors.length, page.errors.join(" | "));
    ok("shirt picture without WebGL", await page.locator("[data-shirt] img").evaluate((i) => i.checkVisibility() && i.decode().then(() => {
      const c = Object.assign(document.createElement("canvas"), { width: 9, height: 9 }).getContext("2d");
      c.drawImage(i, 0, 0, 9, 9);
      return c.getImageData(4, 4, 1, 1).data[3] > 250; // Not just an empty picture.
    })));
    await page.waitForTimeout(500);
    await page.screenshot({ path: ".shots/flat.png" });
    await page.context().close();
  },
};

const only = process.argv.slice(2);
const queue = Object.entries(checks).filter(([k]) => !only.length || only.includes(k));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let c; (c = queue.shift()); ) await c[1]().catch((e) => ok(c[0], false, e.message.split("\n")[0]));
}));
await Promise.all([browser.close(), flat.close()]);
console.log(results.join("\n"));
process.exitCode = results.some((r) => r.startsWith("FAIL")) ? 1 : 0;
