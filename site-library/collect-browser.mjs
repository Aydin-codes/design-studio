// Browser-based collection for JS-rendered galleries: Godly (served at recent.design) and SiteInspire.
// Usage: node collect-browser.mjs godly siteinspire
import fs from "node:fs";
import { chromium } from "playwright";
const clean = (u) => { try { const x = new URL(u); ["ref", "utm_source", "utm_medium", "utm_campaign"].forEach((k) => x.searchParams.delete(k)); return x.href.replace(/\/$/, ""); } catch { return null; } };
const save = (n, a) => { fs.writeFileSync(`data/raw-${n}.json`, JSON.stringify(a, null, 1)); console.log(n, a.length); };
const AD = /recent\.design|mobbin|shopify\.com\/editions|business\.x\.com/;

async function godly(b, rounds = 400) {
  const p = await b.newPage(); await p.goto("https://recent.design/websites", { waitUntil: "domcontentloaded", timeout: 60000 }); await p.waitForTimeout(3000);
  const seen = new Map(); let stale = 0;
  for (let i = 0; i < rounds && stale < 12; i++) {
    const items = await p.$$eval("a[href^='/i/']", (as) => as.map((a) => { const n = a.nextElementSibling; const ext = [...(a.parentElement?.querySelectorAll("a[href^='http']") || [])][0]?.href; return { slug: a.getAttribute("href"), title: a.textContent.trim(), ext }; }));
    const before = seen.size;
    for (const it of items) if (it.ext && !AD.test(it.ext) && !seen.has(it.slug)) seen.set(it.slug, it);
    stale = seen.size === before ? stale + 1 : 0;
    await p.mouse.wheel(0, 9000); await p.waitForTimeout(2200);
  }
  save("godly", [...seen.values()].map((i) => ({ source: "godly", url: clean(i.ext), title: i.title || i.slug.split("-").slice(1).join(" "), galleryTags: [] })).filter((x) => x.url));
  await p.close();
}

async function siteinspire(b) {
  const p = await b.newPage(); const out = new Map();
  await p.goto("https://www.siteinspire.com/websites", { waitUntil: "domcontentloaded", timeout: 60000 }); await p.waitForTimeout(2500);
  const cats = await p.$$eval("a[href*='/websites/category/']", (as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
  const pages = ["/websites", ...cats];
  for (const path of pages) {
    const tag = path.split("/").pop();
    let r; try { r = await p.goto("https://www.siteinspire.com" + path, { waitUntil: "domcontentloaded", timeout: 45000 }); } catch { continue; }
    while (r?.status() === 429) { console.log("429, waiting"); await p.waitForTimeout(20000); r = await p.reload({ waitUntil: "domcontentloaded" }); }
    await p.waitForTimeout(2000);
    let stale = 0, last = 0;
    for (let i = 0; i < 40 && stale < 3; i++) {
      const items = await p.$$eval("a[href*='ref=siteinspire']", (as) => as.map((a) => ({ url: a.href, title: (a.getAttribute("aria-label") || "").replace(/^Visit /, "") })));
      for (const it of items) { const u = clean(it.url); if (!u || /mobbin/.test(u)) continue; const e = out.get(u) || { source: "siteinspire", url: u, title: it.title, galleryTags: [] }; if (tag !== "websites" && !e.galleryTags.includes(tag)) e.galleryTags.push(tag); out.set(u, e); }
      stale = out.size === last ? stale + 1 : 0; last = out.size;
      await p.mouse.wheel(0, 9000); await p.waitForTimeout(2800);
    }
    console.log(path, "total", out.size);
  }
  save("siteinspire", [...out.values()]);
  await p.close();
}

const b = await chromium.launch();
const jobs = { godly, siteinspire };
for (const k of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(jobs)) await jobs[k](b);
await b.close();
