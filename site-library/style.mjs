// Derives style facets for every captured site from tokens/<id>.json, so the library can be sliced beyond category + genre
// (dark serif editorial vs light rounded SaaS vs oversized-type portfolio, ...). Deterministic, no network.
// Usage: node style.mjs            -> writes styles.json  (then run: node build-rate.mjs)
import fs from "node:fs";

const SERIF = /\b(serif|garamond|georgia|times|playfair|caslon|didot|bodoni|baskerville|canela|tiempos|freight|gt sectra|sectra|lora|merriweather|source serif|dm serif|fraunces|newsreader|cormorant|libre|crimson|spectral|ibm plex serif|instrument serif|editorial new|ogg|domaine|recoleta|gambetta|boska|ivar|noe|reckless|migra|pp editorial|pp neue york)\b/i;
const SANS_OVERRIDE = /sans|grotesk|grotesque/i;
const MONO = /\b(mono|monospace|courier|consolas|menlo|jetbrains|fira code|source code|ibm plex mono|space mono|geist mono|dm mono|roboto mono|berkeley|commit mono|sf mono)\b/i;
const DISPLAY = /\b(display|condensed|compressed|ultra|black|poster|stencil|script|handwrit|marker)\b/i;

const nums = (s) => (String(s || "").match(/\d+(\.\d+)?/g) || []).map(Number);
const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const sat = ([r, g, b]) => { const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, l = (mx + mn) / 2; return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); };
const fam = (n) => String(n).replace(/\s+\d+(\s+italic)?$/i, "").replace(/["']/g, "").trim();

function facets(t) {
  const tk = t.tokens || {};
  // tone: page body colour, else the most used background
  let bg = nums(tk.body); if (bg.length < 3 || (bg.length >= 4 && bg[3] === 0)) bg = nums(tk.backgrounds?.[0]?.[0]);
  const L = bg.length >= 3 ? lum(bg) : null;
  const tone = L == null ? "light" : L < 0.3 ? "dark" : L < 0.82 ? "mid" : "light";

  // type: fonts weighted by use
  const fonts = (tk.fonts || []).map(([n, c]) => [fam(n), c]);
  const fams = [...new Set([...fonts.map((f) => f[0]), ...(t.fontsLoaded || []).map(fam)])].filter((f) => !/^(system-ui|-apple-system|blinkmacsystemfont|segoe ui|arial|helvetica|sans-serif|serif|inherit)$/i.test(f));
  const isSerif = (f) => SERIF.test(f) && !SANS_OVERRIDE.test(f);
  const top = fonts.slice(0, 3).map((f) => f[0]);
  const serifTop = top.some(isSerif), monoTop = top.some((f) => MONO.test(f));
  const type = serifTop && top.some((f) => !isSerif(f) && !MONO.test(f)) ? "serif + sans" : serifTop ? "serif" : monoTop ? "mono" : fams.some((f) => DISPLAY.test(f)) ? "display" : "sans";

  // shape: most common radius
  const px = parseFloat(String(tk.radii?.[0]?.[0] || "0").replace(/[^\d.]/g, "")) || 0;
  const shape = px === 0 ? "sharp" : px <= 4 ? "tight" : px <= 12 ? "soft" : px < 100 ? "round" : "pill";

  // colour: do saturated accents carry real weight?
  const cols = [...(tk.textColors || []), ...(tk.backgrounds || [])].map(([c, n]) => [nums(c), n]).filter(([c]) => c.length >= 3 && !(c.length >= 4 && c[3] < 0.3));
  const total = cols.reduce((a, [, n]) => a + n, 0) || 1;
  const vividShare = cols.filter(([c]) => sat(c) > 0.55 && lum(c) > 0.12 && lum(c) < 0.9).reduce((a, [, n]) => a + n, 0) / total;
  const tintShare = cols.filter(([c]) => sat(c) > 0.2).reduce((a, [, n]) => a + n, 0) / total;
  const color = vividShare > 0.18 ? "vivid" : tintShare > 0.25 ? "tinted" : "neutral";

  // scale: biggest type on the page
  const maxPx = Math.max(0, ...(tk.fontSizes || []).map(([s]) => parseFloat(s) || 0).filter((v) => v < 400));
  const scale = maxPx >= 96 ? "oversized" : maxPx >= 56 ? "large" : "modest";

  // length: how many screens the page runs
  const screens = (t.pageHeight || 0) / 900;
  const length = screens < 2.5 ? "single-screen" : screens < 7 ? "medium" : "long";

  return { tone, type, shape, color, scale, length };
}

const out = {};
for (const f of fs.readdirSync("tokens")) {
  if (!f.endsWith(".json")) continue;
  try { const t = JSON.parse(fs.readFileSync(`tokens/${f}`, "utf8")); out[t.id || f.replace(".json", "")] = facets(t); } catch { /* skip unreadable token file */ }
}
fs.writeFileSync("styles.json", JSON.stringify(out));

const tally = {}; for (const s of Object.values(out)) for (const [k, v] of Object.entries(s)) ((tally[k] ||= {})[v] = (tally[k][v] || 0) + 1);
console.log(`styles.json: ${Object.keys(out).length} sites`);
for (const [k, v] of Object.entries(tally)) console.log(`  ${k.padEnd(7)} ${Object.entries(v).map(([a, n]) => `${a} ${n}`).join(" · ")}`);
