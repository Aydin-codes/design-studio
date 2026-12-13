// Merge raw gallery lists -> dedupe -> tag category + genre -> balance -> data/candidates.json + sites.json
// Usage: node tag.mjs [--target 1300] [--cap 130] [--seed 7]
import fs from "node:fs";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > -1 ? +process.argv[i + 1] : d; };
const TARGET = arg("target", 1300), CAP = arg("cap", 130), MIN = 40;
let seed = arg("seed", 7); const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

export const CATEGORIES = {
  saas: "SaaS / B2B product", app: "App landing", agency: "Agency / studio", "portfolio-design": "Designer or developer portfolio",
  "portfolio-art": "Photographer / artist portfolio", personal: "Personal / blog", editorial: "Editorial / magazine", nonprofit: "Nonprofit / cause",
  restaurant: "Restaurant / cafe / hospitality", shop: "Shop / e-commerce", event: "Event / festival", culture: "Culture / museum / gallery",
  architecture: "Architecture / real estate", education: "Education / course / research", health: "Health / wellness / beauty", corporate: "Fintech / corporate / hardware",
};
// tag keyword -> [category, weight]; weight 3 = specific, 1 = generic
const RULES = [
  [/non.?profit|charity|foundation|fundrais|\bngo\b/, "nonprofit", 4],
  [/environmental/, "nonprofit", 2],
  [/food|drink|restaurant|caf[eé]|accommodation|hotel|venue|wine|bar\b|hospitality|bakery|coffee/, "restaurant", 4],
  [/festival|conference|event|competition|summit|wedding/, "event", 4],
  [/announcement/, "app", 1],
  [/museum|gallery|catalogue|record label|film|movie|documentary|theatre|theater|exhibition|music related|^music$|entertainment|podcast/, "culture", 3],
  [/editorial|magazine|publisher|long-form|journalism|newsletter|^blog$|one page blog|^book$|writer|^writing$|^news$/, "editorial", 3],
  [/architecture|interior|real estate|construction|furniture|design studio.*interior/, "architecture", 4],
  [/education|course|school|university|research|science|learning|academy|workshop|^hiring$/, "education", 3],
  [/health|wellness|beauty|fitness|yoga|medical|coaching|therapy|cosmetic/, "health", 3],
  [/sport/, "culture", 2],
  [/e-?commerce|shop|store|fashion|physical product|apparel|automotive|pets|jewel/, "shop", 3],
  [/^app$|mobile app|^game|games|digital product|launching soon/, "app", 2],
  [/saas|software|^tools$|^ai$|platform|startup|pricing|b2b|code library|programming|no-code|crypto|web3|^security$|website builder|directory|landing page/, "saas", 2],
  [/finance|consulting|law|legal|venture|manufacturing|annual report|^service$|informational|insurance|bank/, "corporate", 3],
  [/agency|production studio|branding|advertising|type foundry|creative studio|motion studio|studio/, "agency", 3],
  [/photograph|^art$|illustration|animation|artist|music$|3d|video|cinema/, "portfolio-art", 3],
  [/portfolio|r[eé]sum[eé]|case study|developer|designer|freelance|front-?end/, "portfolio-design", 2],
  [/personal|single serving|one page$|^one page/, "personal", 1],
];
const GENRE = [
  [/experimental|animation|interactive|brutal|colou?rful|illustrative|game|festival|retro|3d|music/, "loud"],
  [/editorial|magazine|typographic|publisher|type foundry|long-form|journalism|print|book|branding|newsletter|museum|culture/, "editorial"],
  [/saas|app|product|software|platform|tools|digital product|physical product|e-?commerce|startup|pricing|landing page/, "product"],
  [/portfolio|r[eé]sum[eé]|case study|photograph|illustration|freelance/, "portfolio"],
  [/minimal|monotone|personal|architecture|interior|wellness|restaurant|food|non.?profit|hotel|light|quiet/, "quiet"],
];
const SKIP_HOSTS = /(^|\.)(behance\.net|dribbble\.com|linkedin\.com|instagram\.com|facebook\.com|twitter\.com|x\.com|medium\.com|github\.com|notion\.site|vimeo\.com|youtube\.com|cargo\.site|framer\.website|webflow\.io|wixsite\.com|squarespace\.com|bsky\.app|read\.cv)$/i;
const dec = (s) => s.replace(/&amp;/g, "&").replace(/&#0?39;|&rsquo;/g, "'");

function host(u) { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return null; } }

export function classify(text, tags) {
  const score = {};
  const hay = [...tags.map((t) => dec(t).toLowerCase())];
  for (const t of hay) for (const [re, cat, w] of RULES) if (re.test(t)) score[cat] = (score[cat] || 0) + w;
  // weak signal from the title/description text (used on re-tag after capture)
  if (text) for (const [re, cat, w] of RULES) if (w >= 2 && re.test(text.toLowerCase())) score[cat] = (score[cat] || 0) + (tags.length ? 1 : 2);
  const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);
  const category = ranked[0]?.[0] || null;
  const confidence = !ranked.length ? "low" : ranked[0][1] >= 3 && (!ranked[1] || ranked[0][1] > ranked[1][1]) ? "high" : "medium";
  const all = hay.join(" | ");
  let genre = GENRE.find(([re]) => re.test(all))?.[1];
  if (!genre) genre = ["saas", "app", "shop", "corporate"].includes(category) ? "product" : category?.startsWith("portfolio") ? "portfolio" : ["editorial", "culture"].includes(category) ? "editorial" : "quiet";
  return { category, genre, confidence };
}

if ((process.argv[1] || "").replace(/\\/g, "/").endsWith("/tag.mjs")) {
  const files = fs.readdirSync("data").filter((f) => /^raw-.*\.json$/.test(f));
  const by = new Map();
  for (const f of files) for (const r of JSON.parse(fs.readFileSync("data/" + f, "utf8"))) {
    const h = host(r.url); if (!h || SKIP_HOSTS.test(h)) continue;
    const e = by.get(h) || { domain: h, url: r.url, title: dec(r.title), sources: [], galleryTags: [] };
    if (!e.sources.includes(r.source)) e.sources.push(r.source);
    for (const t of r.source === "awwwards-sotd" ? [] : r.galleryTags || []) if (!e.galleryTags.includes(dec(t))) e.galleryTags.push(dec(t));
    by.set(h, e);
  }
  const meta = fs.existsSync("data/meta.json") ? JSON.parse(fs.readFileSync("data/meta.json", "utf8")) : {};
  const all = [...by.values()].map((e) => { const m = meta[e.domain]; return { ...e, ...(m && !m.error ? { metaTitle: m.title, metaDescription: m.description } : {}), ...classify(m && !m.error ? `${m.title} ${m.description}` : "", e.galleryTags) }; });
  fs.writeFileSync("data/candidates.json", JSON.stringify(all, null, 1));

  // balance: fill MIN per category, then spread up to CAP, preferring multi-gallery sites
  const pools = {}; for (const c of Object.keys(CATEGORIES)) pools[c] = [];
  all.forEach((e) => e.category && pools[e.category].push(e));
  for (const c in pools) pools[c].sort((a, b) => b.sources.length - a.sources.length + (b.confidence === "high") - (a.confidence === "high") + (rnd() - 0.5) * 0.9);
  const picked = {}; let total = 0;
  const take = (c, n) => { picked[c] ||= []; while (picked[c].length < n && pools[c].length) { picked[c].push(pools[c].shift()); total++; } };
  for (const c in pools) take(c, MIN);
  for (let lvl = MIN + 10; lvl <= CAP && total < TARGET; lvl += 10) for (const c in pools) if (total < TARGET) take(c, lvl);
  const sites = Object.values(picked).flat().map((e, i) => ({ id: "s" + String(i + 1).padStart(4, "0"), ...e }));
  fs.writeFileSync("sites.json", JSON.stringify(sites, null, 1));
  console.log("candidates", all.length, "| selected", sites.length);
  for (const c in CATEGORIES) console.log(c.padEnd(18), String(all.filter((e) => e.category === c).length).padStart(4), "avail |", String((picked[c] || []).length).padStart(4), "picked", (picked[c] || []).length < MIN ? "  <-- below 40" : "");
  const g = {}; sites.forEach((s) => (g[s.genre] = (g[s.genre] || 0) + 1)); console.log("genres", g);
}
