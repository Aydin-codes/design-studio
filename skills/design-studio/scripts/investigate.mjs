#!/usr/bin/env node
// Open a reference site like a person would and record what it does. A list of URLs is not research; this is.
//
//   node investigate.mjs https://example.com --out .studio/investigations/example
//   node investigate.mjs compare .studio/investigations/example http://localhost:8080 --out .studio/compare/example
//
// investigate: writes frames (load, idle, scroll 0/25/50/75/100%, hover on the first interactive things),
//   facts.json (libraries, fonts, canvas/WebGL, transitions, idle motion, scroll behaviour) and notes.md.
//   notes.md has blanks the agent MUST fill from looking at the frames: lighting, composition, materials,
//   typography, pacing, and exactly what to borrow and why. An unfilled notes.md means the research is not done.
// compare: renders YOUR page at the same states and writes compare.html (reference left, yours right).
// Needs Playwright in the project: npm i -D playwright && npx playwright install chromium
import fs from "node:fs";
import path from "node:path";

let chromium;
try { const m = await import("playwright"); chromium = m.chromium || m.default?.chromium; } catch {}
if (!chromium) {
  try { const { createRequire } = await import("node:module"); const { pathToFileURL } = await import("node:url"); const m = await import(pathToFileURL(createRequire(path.join(process.cwd(), "x.js")).resolve("playwright")).href); chromium = m.chromium || m.default?.chromium; } catch {}
}
if (!chromium) { console.error("Playwright is missing. Run: npm i -D playwright && npx playwright install chromium"); process.exit(1); }

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1]; };
const pos = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] || "").startsWith("--"));
const OUT = flag("out", ".studio/investigations/site");
const W = +flag("w", 1440), H = +flag("h", 900);
const pause = ms => new Promise(r => setTimeout(r, ms));

async function frames(page, dir, tag) {
  fs.mkdirSync(dir, { recursive: true });
  const shots = [];
  const snap = async name => { const f = path.join(dir, name + ".png"); await page.screenshot({ path: f }); shots.push(name); return fs.readFileSync(f); };
  const total = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  const steps = [0, .25, .5, .75, 1];
  const bufs = {};
  for (const s of steps) {
    // scroll in small wheel steps so scroll-driven pages (pinned, scrubbed, Lenis) actually run
    const target = Math.round((total - H) * s);
    let guard = 0;
    while (guard++ < 80) {
      const y = await page.evaluate(() => scrollY);
      if (Math.abs(y - target) < 8) break;
      await page.mouse.wheel(0, Math.sign(target - y) * Math.min(Math.abs(target - y), 240));
      await pause(40);
    }
    await pause(500);
    bufs["scroll" + Math.round(s * 100)] = await snap(`${tag}-scroll${String(Math.round(s * 100)).padStart(3, "0")}`);
  }
  return { shots, bufs, total };
}

async function investigate(url) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const log = { transitions: [], consoleErrors: [] };
  page.on("console", m => { if (m.type() === "error") log.consoleErrors.push(m.text().slice(0, 160)); });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 }).catch(e => log.consoleErrors.push("goto: " + e.message));
  fs.mkdirSync(OUT, { recursive: true });
  // 1. initial state, then intermediate (1s) and settled (4s): shows loaders and intro choreography
  await page.screenshot({ path: path.join(OUT, "state-1-initial.png") });
  await pause(1200); await page.screenshot({ path: path.join(OUT, "state-2-intermediate.png") });
  await pause(3000); const idleA = await page.screenshot({ path: path.join(OUT, "state-3-settled.png") });
  // 2. idle movement: does anything move with no input?
  await pause(1500); const idleB = await page.screenshot({ path: path.join(OUT, "state-4-idle-later.png") });
  const idleMoves = !idleA.equals(idleB);
  // 3. scrolling
  const { total } = await frames(page, OUT, "ref");
  // 4. hover: first 6 visible interactive elements
  await page.evaluate(() => scrollTo(0, 0)); await pause(600);
  const targets = await page.evaluate(() => [...document.querySelectorAll("a,button,[role=button],img,video,canvas,h1,h2")]
    .map(e => { const r = e.getBoundingClientRect(); return { t: e.tagName.toLowerCase(), x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, label: (e.innerText || e.alt || "").trim().slice(0, 40) }; })
    .filter(o => o.w > 24 && o.h > 14 && o.y > 0 && o.y < innerHeight && o.x > 0 && o.x < innerWidth).slice(0, 6));
  const hovers = [];
  for (const [i, t] of targets.entries()) {
    await page.mouse.move(5, 5); await pause(250);
    const before = await page.screenshot({ clip: { x: Math.max(0, t.x - 160), y: Math.max(0, t.y - 100), width: 320, height: 200 } });
    await page.mouse.move(t.x, t.y, { steps: 6 }); await pause(500);
    const f = path.join(OUT, `hover-${i + 1}-${t.t}.png`);
    const after = await page.screenshot({ path: f, clip: { x: Math.max(0, t.x - 160), y: Math.max(0, t.y - 100), width: 320, height: 200 } });
    hovers.push({ file: path.basename(f), element: t.t, label: t.label, reacts: !before.equals(after) });
  }
  // 5. facts from the page itself
  const facts = await page.evaluate(() => {
    const has = k => k in window;
    const css = [...document.styleSheets].reduce((n, s) => { try { return n + [...s.cssRules].filter(r => r.type === 7).length; } catch { return n; } }, 0);
    const trans = new Set(), fonts = new Map();
    document.querySelectorAll("body *").forEach(e => {
      const c = getComputedStyle(e);
      if (c.transitionDuration !== "0s") trans.add(`${c.transitionProperty} ${c.transitionDuration} ${c.transitionTimingFunction}`);
      if (c.animationName !== "none") trans.add(`animation:${c.animationName} ${c.animationDuration}`);
      const f = c.fontFamily.split(",")[0].replace(/["']/g, "").trim(); if (e.innerText) fonts.set(f, (fonts.get(f) || 0) + 1);
    });
    const h = document.querySelector("h1,h2");
    return {
      libraries: { gsap: has("gsap"), scrollTrigger: has("ScrollTrigger"), lenis: has("Lenis") || !!document.querySelector(".lenis"), three: has("THREE") || [...document.scripts].some(s => /three/i.test(s.src)), locomotive: !!document.querySelector("[data-scroll-container]"), framer: !!document.querySelector("[data-framer-name]"), webflow: !!document.querySelector("[data-wf-page]") },
      canvases: [...document.querySelectorAll("canvas")].map(c => ({ w: c.width, h: c.height, webgl: !!(c.getContext && (c.getContext("webgl2") || c.getContext("webgl"))) })).slice(0, 4),
      videos: document.querySelectorAll("video").length, images: document.querySelectorAll("img").length,
      transitions: [...trans].slice(0, 12), scrollTimelineRules: css,
      fonts: [...fonts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]),
      headline: h ? { text: h.innerText.slice(0, 80), size: getComputedStyle(h).fontSize, weight: getComputedStyle(h).fontWeight, family: getComputedStyle(h).fontFamily.split(",")[0] } : null,
      bg: getComputedStyle(document.body).backgroundColor, ink: getComputedStyle(document.body).color,
    };
  });
  const facts2 = { url, viewport: [W, H], pageHeightPx: total, idleMovement: idleMoves, hovers, ...facts, consoleErrors: log.consoleErrors.slice(0, 5) };
  fs.writeFileSync(path.join(OUT, "facts.json"), JSON.stringify(facts2, null, 2));
  fs.writeFileSync(path.join(OUT, "notes.md"), `# Investigation: ${url}

Look at every PNG in this folder before writing. Fill every line below in your own words (one or two sentences each). Leave nothing as "TODO". An empty line means this reference was not investigated and cannot be kept.

- **Why this genre / why this reference fits the product:** TODO
- **Initial, intermediate, settled states (state-1..3):** what appears, in what order, how long: TODO
- **Idle movement (facts.json idleMovement = ${idleMoves}):** TODO
- **Scrolling (ref-scroll000..100):** what is pinned, scrubbed, revealed; how much page per idea: TODO
- **Hover and transitions (hover-*.png, facts.json transitions):** TODO
- **Lighting:** TODO
- **Composition:** TODO
- **Materials and imagery (photo, render, footage, flat):** TODO
- **Typography (facts.json fonts, headline):** TODO
- **Pacing:** TODO
- **Borrow exactly this, and why it helps THIS product (one move only):** TODO
- **Leave behind:** TODO
`);
  await browser.close();
  const g = [idleMoves ? "moves when idle" : "still when idle", `${hovers.filter(h => h.reacts).length}/${hovers.length} hovers react`, Object.entries(facts.libraries).filter(([, v]) => v).map(([k]) => k).join("+") || "no known motion library"];
  console.log(`investigated ${url}: ${g.join("; ")}\nnow open the PNGs and fill ${path.join(OUT, "notes.md")}`);
}

async function compare(refDir, mineUrl) {
  const out = flag("out", ".studio/compare/site"); fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto(mineUrl, { waitUntil: "load", timeout: 45000 }).catch(() => {});
  await pause(2500);
  const saved = JSON.parse(fs.readFileSync(path.join(refDir, "facts.json"), "utf8"));
  const prev = OUT;
  const dir = out;
  await page.screenshot({ path: path.join(dir, "mine-state-3-settled.png") });
  const total = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  const rows = [["state-3-settled.png", "mine-state-3-settled.png"]];
  for (const s of [0, 25, 50, 75, 100]) {
    const target = Math.round((total - H) * s / 100); let g = 0;
    while (g++ < 80) { const y = await page.evaluate(() => scrollY); if (Math.abs(y - target) < 8) break; await page.mouse.wheel(0, Math.sign(target - y) * Math.min(Math.abs(target - y), 240)); await pause(40); }
    await pause(500);
    const n = `mine-scroll${String(s).padStart(3, "0")}.png`; await page.screenshot({ path: path.join(dir, n) });
    rows.push([`ref-scroll${String(s).padStart(3, "0")}.png`, n]);
  }
  await browser.close();
  const rel = f => (f.startsWith("mine") ? f : path.relative(dir, path.join(refDir, f)).replace(/\\/g, "/"));
  fs.writeFileSync(path.join(dir, "compare.html"), `<!doctype html><meta charset=utf-8><title>Reference vs mine</title><style>body{font:14px system-ui;margin:16px;background:#f4f4f2}.r{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}img{width:100%;border:1px solid #ccc}h3{margin:4px 0}</style><h2>Reference (left) vs mine (right)</h2><p>${saved.url}</p>${rows.map(([a, b]) => `<div class=r><div><h3>${a}</h3><img src="${rel(a)}"></div><div><h3>${b}</h3><img src="${b}"></div></div>`).join("")}`);
  console.log("wrote", path.join(dir, "compare.html"), "- look at it, then say what still differs from what you meant to borrow");
}

if (pos[0] === "compare") await compare(pos[1], pos[2]);
else if (pos[0]) await investigate(pos[0]);
else console.log("usage: investigate.mjs <url> [--out dir]   |   investigate.mjs compare <ref-dir> <your-url> [--out dir]");
