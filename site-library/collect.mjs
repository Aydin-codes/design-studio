// Collects candidate sites from human-curated galleries into data/raw-<source>.json
// Usage: node collect.mjs minimal onepagelove httpster awwwards   (default: all HTTP sources)
import fs from "node:fs";
import * as cheerio from "cheerio";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DELAY = 700;

async function get(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,application/json" }, signal: AbortSignal.timeout(25000) });
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (i + 1)); continue; }
      if (!r.ok) return null;
      return await r.text();
    } catch { await sleep(1500 * (i + 1)); }
  }
  return null;
}
const clean = (u) => { try { const x = new URL(u); x.searchParams.delete("ref"); x.searchParams.delete("utm_source"); return x.href.replace(/\/$/, ""); } catch { return null; } };
const save = (name, arr) => { fs.mkdirSync("data", { recursive: true }); fs.writeFileSync(`data/raw-${name}.json`, JSON.stringify(arr, null, 1)); console.log(name, arr.length); };

async function minimal(maxPages = 135) {
  // tag id -> name via public WP API
  const tagName = {};
  for (let p = 1; p < 20; p++) {
    const t = await get(`https://minimal.gallery/wp-json/wp/v2/tags?per_page=100&page=${p}&_fields=id,name`);
    if (!t) break; const j = JSON.parse(t); if (!j.length) break; j.forEach((x) => (tagName[x.id] = x.name)); await sleep(300);
  }
  const postTags = {};
  for (let p = 1; p <= 40; p++) {
    const t = await get(`https://minimal.gallery/wp-json/wp/v2/posts?per_page=100&page=${p}&_fields=id,tags`);
    if (!t) break; const j = JSON.parse(t); if (!j.length) break; j.forEach((x) => (postTags[x.id] = x.tags.map((i) => tagName[i]).filter(Boolean))); await sleep(300);
  }
  const out = [];
  for (let p = 1; p <= maxPages; p++) {
    const h = await get(p === 1 ? "https://minimal.gallery/" : `https://minimal.gallery/websites/page/${p}/`);
    if (!h) { console.log("mg stop at", p); break; }
    const parts = h.split('data-website-id="').slice(1);
    let n = 0;
    for (const s of parts) {
      const id = s.match(/^(\d+)"/)?.[1];
      const url = s.match(/href="(https?:\/\/[^"]*?)\?ref=minimal\.gallery"/)?.[1] ?? s.match(/href="(https?:\/\/[^"]*?ref=minimal\.gallery)"/)?.[1];
      const title = s.match(/<h3>\s*<a [^>]*>([^<]+)/)?.[1]?.trim();
      const thumb = s.match(/data-website-thumb-url="([^"]+)"/)?.[1];
      if (!id || !url || !title) continue;
      out.push({ source: "minimal.gallery", sourceId: id, url: clean(url), title: he(title), galleryTags: postTags[id] || [], thumb });
      n++;
    }
    if (!n) break;
    await sleep(DELAY);
  }
  save("minimal", out);
}

async function onepagelove(maxPages = 80) {
  const out = [];
  for (let p = 1; p <= maxPages; p++) {
    const h = await get(p === 1 ? "https://onepagelove.com/" : `https://onepagelove.com/page/${p}`);
    if (!h) { console.log("opl stop at", p); break; }
    const $ = cheerio.load(h); let n = 0;
    $(".thumb-info").each((_, el) => {
      const a = $(el).find(".thumb-link a").attr("href");
      const title = $(el).find(".thumb-name a").text().trim();
      const tags = $(el).find(".thumb-category a").map((_, x) => $(x).text().trim()).get();
      if (a && title && /ref=onepagelove/.test(a)) { out.push({ source: "onepagelove", url: clean(a), title, galleryTags: tags }); n++; }
    });
    if (!n) break;
    await sleep(DELAY);
  }
  save("onepagelove", out);
}

async function httpster(maxPages = 60) {
  const out = [];
  for (let p = 1; p <= maxPages; p++) {
    const h = await get(p === 1 ? "https://httpster.net/" : `https://httpster.net/page/${p}/`);
    if (!h) break;
    const $ = cheerio.load(h);
    const items = $("a[href^='/website/']").map((_, a) => ({ href: $(a).attr("href"), title: ($(a).attr("title") || $(a).text()).trim() })).get();
    const uniq = [...new Map(items.map((i) => [i.href, i])).values()];
    if (!uniq.length) break;
    for (const it of uniq) {
      await sleep(400);
      const d = await get("https://httpster.net" + it.href); if (!d) continue;
      const $d = cheerio.load(d);
      const url = $d("a.WebsiteView__ext").attr("href");
      const tags = $d(".WebsiteView__meta a").map((_, a) => $d(a).text().trim()).get();
      const title = $d("h1").first().text().trim() || it.title;
      if (url) out.push({ source: "httpster", url: clean(url), title, galleryTags: tags });
    }
    await sleep(DELAY);
  }
  save("httpster", out);
}

async function awwwards(maxPages = 30) {
  const out = [];
  for (let p = 1; p <= maxPages; p++) {
    const h = await get(`https://www.awwwards.com/websites/sites_of_the_day/?page=${p}`);
    if (!h) break;
    const slugs = [...new Set([...h.matchAll(/href="(\/sites\/[a-z0-9-]+)"/g)].map((m) => m[1]))];
    if (!slugs.length) break;
    for (const s of slugs) {
      await sleep(500);
      const d = await get("https://www.awwwards.com" + s); if (!d) continue;
      const $ = cheerio.load(d);
      const url = $("a[href^='http']").map((_, a) => $(a).attr("href")).get().find((h) => !/awwwards|google|facebook|twitter|instagram|linkedin|pinterest|cloudfront|youtube|x\.com|fonts\.|apple\.com/i.test(h));
      const title = $("h1").first().text().trim() || $("title").text().split("|")[0].trim();
      const tags = $("a[href*='/websites/']").map((_, a) => $(a).text().trim()).get().filter((t) => t && t.length < 30).slice(0, 8);
      if (url) out.push({ source: "awwwards-sotd", url: clean(url), title, galleryTags: [...new Set(tags)] });
    }
    await sleep(DELAY);
  }
  save("awwwards", out);
}

const he = (s) => cheerio.load(`<p>${s}</p>`)("p").text();
const jobs = { minimal, onepagelove, httpster, awwwards };
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(jobs);
await Promise.all(want.map((k) => jobs[k]()));
