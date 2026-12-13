// Fetch homepage title + description for candidates that have no usable gallery tags (Awwwards SOTD, Godly), so tag.mjs can classify them.
import fs from "node:fs";
const cands = JSON.parse(fs.readFileSync("data/candidates.json", "utf8"));
const meta = fs.existsSync("data/meta.json") ? JSON.parse(fs.readFileSync("data/meta.json", "utf8")) : {};
const need = cands.filter((c) => !meta[c.domain] && (!c.galleryTags.length || c.confidence === "low"));
console.log("to enrich", need.length);
const dec = (s) => s.replace(/&amp;/g, "&").replace(/&#0?39;|&rsquo;|&apos;/g, "'").replace(/&quot;/g, '"');
async function one(c) {
  try {
    const r = await fetch(c.url, { headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36" }, signal: AbortSignal.timeout(15000), redirect: "follow" });
    const h = (await r.text()).slice(0, 200000);
    const t = h.match(/<title[^>]*>([^<]*)/i)?.[1] || "";
    const d = h.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]*content=["']([^"']*)/i)?.[1] || h.match(/<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["'](?:description|og:description)["']/i)?.[1] || "";
    meta[c.domain] = { title: dec(t).trim().slice(0, 140), description: dec(d).trim().slice(0, 300), status: r.status };
  } catch (e) { meta[c.domain] = { error: String(e.message).slice(0, 60) }; }
}
let i = 0; await Promise.all(Array.from({ length: 12 }, async () => { while (i < need.length) { const c = need[i++]; await one(c); if (i % 100 === 0) { console.log(i); fs.writeFileSync("data/meta.json", JSON.stringify(meta)); } } }));
fs.writeFileSync("data/meta.json", JSON.stringify(meta));
console.log("done", Object.keys(meta).length);
