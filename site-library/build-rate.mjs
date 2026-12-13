// Writes sites.js (the data rate.html reads) from sites.json, keeping only sites that have all four screenshots + tokens.
import fs from "node:fs";
const sites = JSON.parse(fs.readFileSync("sites.json", "utf8"));
const ok = (s) => fs.existsSync(`tokens/${s.id}.json`) && ["d", "d-full", "m", "m-full"].every((k) => fs.existsSync(`shots/${s.id}-${k}.jpg`));
const styles = fs.existsSync("styles.json") ? JSON.parse(fs.readFileSync("styles.json", "utf8")) : (console.warn("styles.json missing: run node style.mjs first"), {});
const out = sites.filter(ok).map((s) => {
  const t = JSON.parse(fs.readFileSync(`tokens/${s.id}.json`, "utf8")); const m = t.motionHints || {};
  return { id: s.id, domain: s.domain, url: t.finalUrl || s.url, title: s.title, category: s.category, genre: s.genre, style: styles[s.id] || {}, motion: (m.runningAnimations > 12 || m.canvas > 0 || m.video > 0 || (m.libs || []).length > 0) };
});
fs.writeFileSync("sites.js", "window.SITES = " + JSON.stringify(out) + ";\n");
// owner-ratings.js lets rate.html show the owner's scores offline. Created empty here, filled by: node owner.mjs ratings.json
if (!fs.existsSync("owner-ratings.js")) fs.writeFileSync("owner-ratings.js", "window.OWNER_RATINGS = null;\n");
console.log(`sites.js: ${out.length} of ${sites.length} sites have screenshots`);
