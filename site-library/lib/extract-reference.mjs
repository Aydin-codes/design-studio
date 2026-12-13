#!/usr/bin/env node
// Reads the real design values of a human-made reference: a live site's fonts, colors, radii and shadows,
// or the dominant colors of a photo or artwork. Needs Playwright (npx playwright install chromium if missing).
// Usage: node extract-reference.mjs https://example.org   |   node extract-reference.mjs photo.jpg [--k 6]
import fs from "node:fs";
import path from "node:path";

export const SITE_SNIPPET = `(() => {
  const tally = (m, k, n = 1) => (m[k] = (m[k] || 0) + n);
  const color = {}, bg = {}, fonts = {}, radius = {}, shadow = {}, sizes = {};
  for (const el of document.querySelectorAll("body *")) {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden") continue;
    const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (text) { tally(color, s.color); tally(fonts, s.fontFamily.split(",")[0].replace(/["']/g, "").trim() + " " + s.fontWeight); tally(sizes, s.fontSize); }
    if (s.backgroundColor !== "rgba(0, 0, 0, 0)") tally(bg, s.backgroundColor);
    if (s.borderRadius !== "0px") tally(radius, s.borderRadius);
    if (s.boxShadow !== "none") tally(shadow, s.boxShadow);
  }
  const vars = {};
  for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.selectorText === ":root") for (const p of r.style) if (p.startsWith("--")) vars[p] = r.style.getPropertyValue(p).trim(); } catch (e) {} }
  const top = (m, n = 8) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n);
  return { title: document.title, body: getComputedStyle(document.body).backgroundColor, cssVars: vars,
    textColors: top(color), backgrounds: top(bg), fonts: top(fonts), fontSizes: top(sizes, 10), radii: top(radius), shadows: top(shadow, 5),
    fontLinks: [...document.querySelectorAll("link[href*=font]")].map((l) => l.href) };
})()`;

const IMAGE_SNIPPET = (k) => `(async () => {
  const img = document.querySelector("img"); await img.decode();
  const c = document.createElement("canvas"); const w = 160, h = Math.round(160 * img.naturalHeight / img.naturalWidth);
  c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data; const px = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) px.push([d[i], d[i + 1], d[i + 2]]);
  let cent = Array.from({ length: ${k} }, (_, i) => px[Math.floor(i * px.length / ${k})]);
  let groups;
  for (let it = 0; it < 12; it++) {
    groups = cent.map(() => []);
    for (const p of px) { let b = 0, bd = 1e9; cent.forEach((c, j) => { const dd = (p[0]-c[0])**2 + (p[1]-c[1])**2 + (p[2]-c[2])**2; if (dd < bd) { bd = dd; b = j; } }); groups[b].push(p); }
    cent = groups.map((g, j) => g.length ? [0, 1, 2].map((ch) => Math.round(g.reduce((s, p) => s + p[ch], 0) / g.length)) : cent[j]);
  }
  const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  const seen = new Set();
  return cent.map((c, j) => ({ hex: hex(c), share: +(groups[j].length / px.length).toFixed(3) }))
    .filter((c) => c.share > 0 && !seen.has(c.hex) && seen.add(c.hex)).sort((a, b) => b.share - a.share);
})()`;

async function main() {
  const args = process.argv.slice(2);
  const target = args[0];
  const k = +(args[args.indexOf("--k") + 1] || 6) || 6;
  if (!target) { console.error("usage: node extract-reference.mjs <url | image file> [--k 6]"); process.exit(2); }
  let pw;
  try { pw = await import("playwright"); } catch { console.error("Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium\nOr paste SITE_SNIPPET from this file into the browser console."); process.exit(2); }
  const browser = await pw.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let out;
  if (/^https?:\/\//.test(target)) {
    await page.goto(target, { waitUntil: "networkidle", timeout: 45000 });
    out = { kind: "site", url: target, ...(await page.evaluate(SITE_SNIPPET)) };
  } else {
    const ext = path.extname(target).slice(1).toLowerCase().replace("jpg", "jpeg");
    const data = fs.readFileSync(target).toString("base64");
    await page.setContent(`<img src="data:image/${ext};base64,${data}">`);
    out = { kind: "image", file: target, palette: await page.evaluate(IMAGE_SNIPPET(k)) };
  }
  await browser.close();
  console.log(JSON.stringify(out, null, 2));
}
if (process.argv[1] && process.argv[1].endsWith("extract-reference.mjs")) main();
