// After capture: re-tag weakly-tagged sites using their real page text, mark status ok/failed in sites.json, report category counts.
import fs from "node:fs";
import { classify, CATEGORIES } from "./tag.mjs";
const sites = JSON.parse(fs.readFileSync("sites.json", "utf8"));
const fails = {}; if (fs.existsSync("failed.log")) for (const l of fs.readFileSync("failed.log", "utf8").split("\n").filter(Boolean)) { const j = JSON.parse(l); fails[j.id] = j.reason; }
let retag = 0;
for (const s of sites) {
  const tf = `tokens/${s.id}.json`;
  const ok = fs.existsSync(tf) && ["d", "d-full", "m", "m-full"].every((k) => fs.existsSync(`shots/${s.id}-${k}.jpg`));
  s.status = ok ? "ok" : "failed"; if (!ok) { s.failReason = fails[s.id] || "not captured"; continue; } else delete s.failReason;
  const t = JSON.parse(fs.readFileSync(tf, "utf8")); const m = t.meta || {};
  s.pageTitle = m.title; s.pageDescription = m.description;
  if (s.confidence !== "high") {
    const text = [m.title, m.description, (m.h1 || []).join(" "), (m.nav || []).join(" ")].join(" ");
    const c = classify(text, s.galleryTags);
    if (c.category && c.category !== s.category && c.confidence !== "low") { s.categoryBefore = s.category; Object.assign(s, { category: c.category, genre: c.genre, confidence: c.confidence }); retag++; }
  }
}
fs.writeFileSync("sites.json", JSON.stringify(sites, null, 1));
const okSites = sites.filter((s) => s.status === "ok");
console.log(`ok ${okSites.length}, failed ${sites.length - okSites.length}, retagged ${retag}`);
const short = [];
for (const c of Object.keys(CATEGORIES)) { const n = okSites.filter((s) => s.category === c).length; console.log(c.padEnd(18), String(n).padStart(4), n < 40 ? "  <-- below 40" : ""); if (n < 40) short.push(c); }
const g = {}; okSites.forEach((s) => (g[s.genre] = (g[s.genre] || 0) + 1)); console.log("genres", g);
const why = {}; Object.values(fails).forEach((r) => { const k = r.replace(/\d+/g, "N").slice(0, 40); why[k] = (why[k] || 0) + 1; }); console.log("failure reasons", Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 8));
fs.writeFileSync("data/shortfall.json", JSON.stringify(short));
