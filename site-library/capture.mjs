// Screenshots (desktop + phone) and design tokens for every site in sites.json. Resumable.
// Usage: node capture.mjs [--limit 10] [--workers 4] [--only s0001,s0002]
// Output: shots/<id>-d.jpg  -d-full.jpg  -m.jpg  -m-full.jpg   tokens/<id>.json   failed.log (jsonl)
import fs from "node:fs";
import { chromium } from "playwright";
import { SITE_SNIPPET } from "./lib/extract-reference.mjs";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > -1 ? process.argv[i + 1] : d; };
const LIMIT = +arg("limit", 1e9), WORKERS = +arg("workers", 4), ONLY = arg("only", "")?.split(",").filter(Boolean);
const FULL_MAX = 5000;
const sites = JSON.parse(fs.readFileSync("sites.json", "utf8")).filter((s) => !ONLY.length || ONLY.includes(s.id));
fs.mkdirSync("shots", { recursive: true }); fs.mkdirSync("tokens", { recursive: true });
const done = (s) => fs.existsSync(`tokens/${s.id}.json`) && ["d", "d-full", "m", "m-full"].every((k) => fs.existsSync(`shots/${s.id}-${k}.jpg`));
const failed = (s, reason) => { fs.appendFileSync("failed.log", JSON.stringify({ id: s.id, url: s.url, reason: String(reason).slice(0, 200), at: new Date().toISOString() }) + "\n"); console.log("FAIL", s.id, s.url, String(reason).slice(0, 90)); };

const BLOCKED = /just a moment|attention required|access denied|forbidden|403|404|page not found|not found|error|are you a robot|captcha|domain.*(for sale|expired)|parked/i;
const CMP = /^(reject( all)?|decline|deny|necessary only|only necessary|essential only|refuse|no,? thanks|accept( all)?( cookies)?|allow all|agree|i agree|got it|ok(ay)?|alles accepteren|accepter|accetta|akzeptieren|alle akzeptieren|continue)$/i;

async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(1500);
  for (const re of [/^(reject|decline|deny|necessary only|only necessary|essential only|refuse|no,? thanks)/i, CMP]) {
    const btn = page.locator("button, a[role=button], [role=button]").filter({ hasText: re }).first();
    if (await btn.isVisible({ timeout: 300 }).catch(() => false)) { await btn.click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(500); break; }
  }
  // scroll through the page to trigger lazy images / reveal animations, then return
  await page.evaluate(async () => {
    const h = () => Math.max(document.body?.scrollHeight || 0, document.documentElement.scrollHeight);
    for (let y = 0; y < Math.min(h(), 9000); y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); }
    window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 400));
  }).catch(() => {});
  await page.waitForTimeout(600);
}

async function shoot(page, id, k) {
  await page.screenshot({ path: `shots/${id}-${k}.jpg`, type: "jpeg", quality: 78 });
  const h = await page.evaluate(() => Math.max(document.body?.scrollHeight || 0, document.documentElement.scrollHeight)).catch(() => 0);
  const vh = page.viewportSize().height;
  if (h > vh * 1.15) await page.screenshot({ path: `shots/${id}-${k}-full.jpg`, type: "jpeg", quality: 72, fullPage: true, clip: undefined, ...(h > FULL_MAX ? { clip: { x: 0, y: 0, width: page.viewportSize().width, height: FULL_MAX } } : {}) });
  else fs.copyFileSync(`shots/${id}-${k}.jpg`, `shots/${id}-${k}-full.jpg`);
  return h;
}

async function capture(browser, s) {
  const out = { id: s.id, url: s.url, capturedAt: new Date().toISOString() };
  // desktop
  let ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "en-US", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36" });
  let page = await ctx.newPage();
  try {
    const r = await page.goto(s.url, { waitUntil: "domcontentloaded", timeout: 25000 });
    if (r && r.status() >= 400) throw new Error("HTTP " + r.status());
    await settle(page);
    const title = await page.title();
    if (BLOCKED.test(title) && title.length < 60) throw new Error("blocked/error page: " + title);
    const body = await page.evaluate(() => document.body?.innerText?.length || 0);
    if (body < 20 && !(await page.evaluate(() => document.querySelector("canvas,video,img,svg")))) throw new Error("empty page");
    out.finalUrl = page.url();
    out.tokens = await page.evaluate(SITE_SNIPPET);
    out.meta = await page.evaluate(() => ({
      title: document.title, lang: document.documentElement.lang,
      description: document.querySelector('meta[name=description],meta[property="og:description"]')?.content || "",
      h1: [...document.querySelectorAll("h1")].map((e) => e.innerText.trim()).filter(Boolean).slice(0, 3),
      nav: [...document.querySelectorAll("nav a, header a")].map((a) => a.innerText.trim()).filter((t) => t && t.length < 24).slice(0, 14),
    }));
    out.fontsLoaded = await page.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => `${f.family.replace(/["']/g, "")} ${f.weight}${f.style === "italic" ? " italic" : ""}`))].slice(0, 20));
    out.motionHints = await page.evaluate(() => {
      const anim = document.getAnimations?.().length || 0;
      const libs = ["gsap", "THREE", "lottie", "Lenis", "ScrollTrigger", "barba", "locomotive", "Swiper", "anime"].filter((k) => window[k]);
      return { runningAnimations: anim, canvas: document.querySelectorAll("canvas").length, video: document.querySelectorAll("video").length, libs };
    });
    out.pageHeight = await shoot(page, s.id, "d");
  } finally { await ctx.close(); }
  // phone
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "en-US", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
  page = await ctx.newPage();
  try {
    await page.goto(s.url, { waitUntil: "domcontentloaded", timeout: 25000 });
    await settle(page);
    out.mobilePageHeight = await shoot(page, s.id, "m");
    out.mobileOverflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  } finally { await ctx.close(); }
  fs.writeFileSync(`tokens/${s.id}.json`, JSON.stringify(out, null, 1));
}

const queue = sites.filter((s) => !done(s)).slice(0, LIMIT);
console.log(`to capture: ${queue.length} (already done: ${sites.length - sites.filter((s) => !done(s)).length})`);
const browser = await chromium.launch();
let n = 0, ok = 0;
async function worker() {
  while (queue.length) {
    const s = queue.shift();
    try { await Promise.race([capture(browser, s), new Promise((_, rej) => setTimeout(() => rej(new Error("site timeout 100s")), 100000))]); ok++; }
    catch (e) { failed(s, e.message); for (const k of ["d", "d-full", "m", "m-full"]) fs.rmSync(`shots/${s.id}-${k}.jpg`, { force: true }); }
    if (++n % 10 === 0) console.log(`progress ${n} done, ${ok} ok`);
  }
}
await Promise.all(Array.from({ length: WORKERS }, worker));
await browser.close();
console.log(`finished: ${ok} ok, ${n - ok} failed`);
