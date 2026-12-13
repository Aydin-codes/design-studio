#!/usr/bin/env node
// Pull real, freely licensed assets into a project. No API keys, no dependencies (Node 18+).
//
//   node assets.mjs image nasa "saturn rings cassini" --n 4 --out assets/img
//   node assets.mjs image wikimedia "Apollo 11 lunar module" --n 4 --out assets/img
//   node assets.mjs image openverse "espresso beans roasting" --n 4 --out assets/img
//   node assets.mjs font "Fraunces" --weights 400,700 --out assets/fonts     (self-hosted woff2 + fonts.css)
//
// Every image is saved with its license and credit in ASSETS.md (next to --out's parent, or --sheet).
// Only licenses that allow commercial use are kept: public domain, CC0, CC-BY, CC-BY-SA. Credit is written down for you.
import { mkdir, writeFile, appendFile, access } from "node:fs/promises";
import path from "node:path";

const UA = { "User-Agent": "design-studio-assets/1.0 (open-source design skill)" };
const [cmd, ...rest] = process.argv.slice(2);
const flags = {}, pos = [];
for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith("--")) flags[rest[i].slice(2)] = rest[++i]; else pos.push(rest[i]); }
const N = +flags.n || 4, OUT = flags.out || "assets/img";
const SHEET = flags.sheet || path.join(path.dirname(OUT), "ASSETS.md");
const J = async (u) => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(r.status + " " + u); return r.json(); };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const strip = s => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const OK_LICENSE = /public domain|pd|cc0|cc[- ]by(?!-nc)(?!.*nc)|cc[- ]by-sa|nasa/i;

async function save(url, name, meta) {
  await mkdir(OUT, { recursive: true });
  const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(r.status + " " + url);
  const ext = (new URL(url).pathname.match(/\.(jpe?g|png|webp|gif)$/i) || [".jpg"])[0].toLowerCase();
  const file = path.join(OUT, slug(name) + ext);
  await writeFile(file, Buffer.from(await r.arrayBuffer()));
  try { await access(SHEET); } catch { await writeFile(SHEET, "# Assets\n\n| File | What | Source | License | Credit |\n|---|---|---|---|---|\n"); }
  await appendFile(SHEET, `| ${file.replace(/\\/g, "/")} | ${meta.title} | ${meta.page} | ${meta.license} | ${meta.credit} |\n`);
  console.log("saved", file, "|", meta.license, "|", meta.credit);
}

async function nasa(q) {
  const d = await J(`https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image`);
  let got = 0;
  for (const it of d.collection.items) {
    if (got >= N) break;
    const m = it.data[0];
    const files = await J(`https://images-api.nasa.gov/asset/${encodeURIComponent(m.nasa_id)}`).catch(() => null);
    const urls = (files?.collection.items || []).map(x => x.href);
    const pick = urls.find(u => /~large\.jpg$/i.test(u)) || urls.find(u => /~medium\.jpg$/i.test(u)) || urls.find(u => /\.jpg$/i.test(u) && !/thumb/i.test(u));
    if (!pick) continue;
    await save(pick.replace(/^http:/, "https:"), m.title, { title: strip(m.title), page: `https://images.nasa.gov/details/${m.nasa_id}`, license: "NASA media, public domain (credit NASA)", credit: m.photographer || m.secondary_creator || m.center || "NASA" });
    got++;
  }
  if (!got) console.log("no usable NASA results for", q);
}

async function wikimedia(q) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&gsrnamespace=6&gsrlimit=${N * 4}&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1800&format=json&origin=*`;
  const d = await J(u); let got = 0;
  for (const p of Object.values(d.query?.pages || {}).sort((a, b) => a.index - b.index)) {
    if (got >= N) break;
    const i = p.imageinfo?.[0]; if (!i || i.width < 1200) continue;
    const e = i.extmetadata || {}; const lic = strip(e.LicenseShortName?.value);
    if (!OK_LICENSE.test(lic)) continue;
    await save(i.thumburl || i.url, p.title.replace(/^File:/, ""), { title: strip(p.title.replace(/^File:/, "")), page: i.descriptionurl, license: lic, credit: strip(e.Artist?.value) || "Wikimedia Commons" });
    got++;
  }
  if (!got) console.log("no usable Wikimedia results for", q);
}

async function openverse(q) {
  const d = await J(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license_type=commercial&size=large&page_size=${N * 3}`);
  let got = 0;
  for (const r of d.results) {
    if (got >= N) break;
    const lic = `${r.license}${r.license_version ? " " + r.license_version : ""}`.toUpperCase();
    if (/NC|ND/.test(lic)) continue;
    await save(r.url, r.title || q, { title: strip(r.title || q), page: r.foreign_landing_url, license: lic, credit: `${r.creator || "unknown"} via ${r.source || "Openverse"}` }).catch(e => { got--; console.log("skip", e.message); });
    got++;
  }
}

async function font(family) {
  const id = family.toLowerCase().replace(/\s+/g, "-");
  const weights = (flags.weights || "400,700").split(",");
  const dir = flags.out || "assets/fonts"; await mkdir(dir, { recursive: true });
  let css = `/* ${family}: self-hosted from Fontsource (SIL OFL or Apache). Credit not required; keep the license. */\n`;
  for (const w of weights) {
    for (const style of ["normal"]) {
      const f = `${id}-latin-${w}-${style}.woff2`;
      const r = await fetch(`https://cdn.jsdelivr.net/npm/@fontsource/${id}/files/${f}`, { headers: UA });
      if (!r.ok) { console.log("missing", f, "(try a variable font: @fontsource-variable/" + id + ")"); continue; }
      await writeFile(path.join(dir, f), Buffer.from(await r.arrayBuffer()));
      css += `@font-face{font-family:"${family}";font-weight:${w};font-style:${style};font-display:swap;src:url("${f}") format("woff2");}\n`;
      console.log("saved", path.join(dir, f));
    }
  }
  await appendFile(path.join(dir, "fonts.css"), css);
}

try {
  if (cmd === "image") { const src = pos[0], q = pos.slice(1).join(" "); await ({ nasa, wikimedia, openverse }[src] || (() => { throw new Error("source: nasa | wikimedia | openverse"); }))(q); }
  else if (cmd === "font") await font(pos.join(" "));
  else console.log("usage: assets.mjs image <nasa|wikimedia|openverse> \"query\" [--n 4] [--out assets/img]\n       assets.mjs font \"Family\" [--weights 400,700] [--out assets/fonts]");
} catch (e) { console.error("failed:", e.message); process.exit(1); }
