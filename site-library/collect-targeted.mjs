// Targeted crawl of per-category listing pages, to fill thin categories (nonprofit, event, health, ...).
import fs from "node:fs";
import * as cheerio from "cheerio";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) { for (let i = 0; i < 3; i++) { try { const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(25000) }); if (r.status === 429 || r.status >= 500) { await sleep(3000 * (i + 1)); continue; } return r.ok ? await r.text() : null; } catch { await sleep(1500); } } return null; }
const clean = (u) => { try { const x = new URL(u); ["ref", "utm_source"].forEach((k) => x.searchParams.delete(k)); return x.href.replace(/\/$/, ""); } catch { return null; } };
const out = [];
// Httpster /type/<x>/
const HT = { fundraising: "Non-profit & charity", event: "Event", health: "Health", beauty: "Beauty", education: "Education", "food-drink": "Food & drink", magazine: "Magazine", news: "Editorial", property: "Real estate", culture: "Museum & gallery", sport: "Sport", travel: "Hotel & venue" };
for (const [slug, tag] of Object.entries(HT)) for (let p = 1; p <= 8; p++) {
  const h = await get(`https://httpster.net/type/${slug}/${p > 1 ? "page/" + p + "/" : ""}`); if (!h) break;
  const hrefs = [...new Set([...h.matchAll(/href="(\/website\/[^"]+)"/g)].map((m) => m[1]))]; if (!hrefs.length) break;
  for (const href of hrefs) { await sleep(350); const d = await get("https://httpster.net" + href); if (!d) continue; const $ = cheerio.load(d); const url = $("a.WebsiteView__ext").attr("href"); if (url) out.push({ source: "httpster", url: clean(url), title: $("h1").first().text().trim(), galleryTags: [tag, ...$(".WebsiteView__meta a").map((_, a) => $(a).text().trim()).get()] }); }
  console.log("httpster", slug, p, out.length);
}
// One Page Love /genre/<x>
const OPL = { event: "Event", restaurant: "Restaurant", "travel-and-tourism": "Hotel & venue", sport: "Sport", finance: "Finance", "music-related": "Music Related" };
for (const [slug, tag] of Object.entries(OPL)) for (let p = 1; p <= 6; p++) {
  const h = await get(`https://onepagelove.com/genre/${slug}${p > 1 ? "/page/" + p : ""}`); if (!h) break; const $ = cheerio.load(h); let n = 0;
  $(".thumb-info").each((_, el) => { const a = $(el).find(".thumb-link a").attr("href"); const title = $(el).find(".thumb-name a").text().trim(); if (a && /ref=onepagelove/.test(a)) { out.push({ source: "onepagelove", url: clean(a), title, galleryTags: [tag, ...$(el).find(".thumb-category a").map((_, x) => $(x).text().trim()).get()] }); n++; } });
  console.log("opl", slug, p, n); if (!n) break; await sleep(600);
}
// Awwwards category listings (jury-reviewed sites, not only Site of the Day)
const AW = { "non-profit": "Non-profit & charity", charity: "Non-profit & charity", "health-beauty": "Health", events: "Event", education: "Education", "food-drink": "Food & drink" };
for (const [slug, tag] of Object.entries(AW)) {
  const h = await get(`https://www.awwwards.com/websites/${slug}/`); if (!h) continue;
  const slugs = [...new Set([...h.matchAll(/href="(\/sites\/[a-z0-9-]+)"/g)].map((m) => m[1]))];
  for (const s of slugs) { await sleep(450); const d = await get("https://www.awwwards.com" + s); if (!d) continue; const $ = cheerio.load(d);
    const url = $("a[href^='http']").map((_, a) => $(a).attr("href")).get().find((x) => !/awwwards|google|facebook|twitter|instagram|linkedin|pinterest|cloudfront|youtube|x\.com|fonts\.|apple\.com/i.test(x));
    if (url) out.push({ source: "awwwards-category", url: clean(url), title: $("h1").first().text().trim(), galleryTags: [tag] }); }
  console.log("awwwards", slug, out.length);
}
fs.writeFileSync("data/raw-targeted.json", JSON.stringify(out, null, 1)); console.log("targeted", out.length);
