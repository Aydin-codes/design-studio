// Turns ratings.json (exported from rate.html) into taste.json: top sites per category and which aspects you rate highest.
// Usage: node taste.mjs [ratings.json] [--use owner|mine|merge] [--owner ratings.owner.json] [--out taste.json] [--top 10]
//   --use mine    only your own ratings (default when there is no owner file)
//   --use owner   only the library owner's published ratings (no rating needed from you)
//   --use merge   owner's ratings as the base, yours replace theirs for any site you rated (default when both exist)
// Records in your file marked from:"owner" were copied in by rate.html's "Use owner's ratings"; they count as the owner's, not yours.
import fs from "node:fs";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf("--" + k); return i > -1 ? args[i + 1] : d; };
const file = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--"))) || "ratings.json";
const TOP = +opt("top", 10), OUT = opt("out", "taste.json");
const ASPECTS = ["typography", "color", "layout", "imagery", "details", "originality"];
const MIN_FOR_CATEGORY = 5;

const load = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).ratings || [] : null);
const ownerFile = opt("owner", "ratings.owner.json");
const mineAll = load(file), ownerRows = load(ownerFile);
const mineOnly = (mineAll || []).filter((r) => r.from !== "owner");
const use = opt("use", mineOnly.length && ownerRows ? "merge" : ownerRows && !mineOnly.length ? "owner" : "mine");
if ((use === "owner" || use === "merge") && !ownerRows) { console.error(`No owner file at ${ownerFile}. Use --use mine, or ask the library owner for ratings.owner.json.`); process.exit(1); }
if ((use === "mine" || use === "merge") && !mineAll) { console.error(`No ratings file at ${file}. Rate some sites in rate.html and press E, or use --use owner.`); process.exit(1); }
const byId = new Map();
if (use !== "mine") for (const r of ownerRows) byId.set(r.id, { ...r, source: "owner" });
if (use !== "owner") for (const r of mineOnly) byId.set(r.id, { ...r, source: "mine" });
const all = [...byId.values()];
const sources = { use, owner: all.filter((r) => r.source === "owner" && !r.skipped).length, mine: all.filter((r) => r.source === "mine" && !r.skipped).length };

// derived style facets per site (tone, type, shape, color, scale, length), from node style.mjs
const styles = fs.existsSync("styles.json") ? JSON.parse(fs.readFileSync("styles.json", "utf8")) : {};
const FACETS = ["tone", "type", "shape", "color", "scale", "length"];
const rated = all.filter((r) => !r.skipped && (r.overall || r.deep));
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const r2 = (n) => (n == null ? null : Math.round(n * 100) / 100);

// One comparable score per site: the quick overall, or the mean of the six deep aspects.
const deepMean = (r) => (r.deep ? mean(ASPECTS.map((k) => r.deep[k]).filter((v) => typeof v === "number")) : null);
const scored = rated.map((r) => ({ ...r, score: r.mode === "deep" ? deepMean(r) : r.overall })).filter((r) => r.score != null);

const brief = (r) => ({ id: r.id, domain: r.domain, url: r.url, title: r.title, genre: r.genre, score: r2(r.score), mode: r.mode, bestParts: r.bestParts?.length ? r.bestParts : undefined, deep: r.deep || undefined });
const rank = (a) => a.slice().sort((x, y) => y.score - x.score || (deepMean(y) ?? 0) - (deepMean(x) ?? 0) || (x.ms ?? 0) - (y.ms ?? 0));

// --- per category
const cats = [...new Set(scored.map((r) => r.category))].sort();
const perCategory = {};
for (const c of cats) {
  const rs = scored.filter((r) => r.category === c);
  perCategory[c] = { rated: rs.length, avgScore: r2(mean(rs.map((r) => r.score))), enoughData: rs.length >= MIN_FOR_CATEGORY, top: rank(rs).slice(0, TOP).map(brief), skipped: all.filter((r) => r.skipped && r.category === c).length };
}

// --- aspects
const deepRs = scored.filter((r) => r.mode === "deep");
const quickRs = scored.filter((r) => r.mode === "quick" && r.bestParts?.length);
const aspectMeans = {}; for (const k of [...ASPECTS, "motion"]) { const v = deepRs.map((r) => r.deep[k]).filter((x) => typeof x === "number"); aspectMeans[k] = { mean: r2(mean(v)), n: v.length }; }
const tapShare = {}; for (const k of ASPECTS) tapShare[k] = { taps: quickRs.filter((r) => r.bestParts.includes(k)).length };
for (const k of ASPECTS) tapShare[k].share = quickRs.length ? r2(tapShare[k].taps / quickRs.length) : null;
const hi = quickRs.filter((r) => r.score >= 8); // taps among the sites you scored 8+
for (const k of ASPECTS) tapShare[k].shareAmongHighScores = hi.length ? r2(hi.filter((r) => r.bestParts.includes(k)).length / hi.length) : null;
// deep: how much each aspect moves with the overall deep score (which aspects drive your liking)
const corr = (xs, ys) => { const mx = mean(xs), my = mean(ys); let n = 0, dx = 0, dy = 0; xs.forEach((x, i) => { n += (x - mx) * (ys[i] - my); dx += (x - mx) ** 2; dy += (ys[i] - my) ** 2; }); return dx && dy ? n / Math.sqrt(dx * dy) : null; };
const drivers = {}; for (const k of ASPECTS) { const p = deepRs.filter((r) => typeof r.deep[k] === "number"); drivers[k] = p.length >= 8 ? r2(corr(p.map((r) => r.deep[k]), p.map((r) => deepMean({ deep: { ...r.deep, [k]: undefined } }) ?? r.score))) : null; }
const ranking = ASPECTS.map((k) => ({ aspect: k, deepMean: aspectMeans[k].mean, tapShare: tapShare[k].share })).sort((a, b) => ((b.deepMean ?? 0) / 10 + (b.tapShare ?? 0)) - ((a.deepMean ?? 0) / 10 + (a.tapShare ?? 0)));
const aspectsByCategory = {};
for (const c of cats) { const rs = quickRs.filter((r) => r.category === c); if (rs.length >= MIN_FOR_CATEGORY) aspectsByCategory[c] = Object.fromEntries(ASPECTS.map((k) => [k, r2(rs.filter((r) => r.bestParts.includes(k)).length / rs.length)])); }

// --- genre
const genres = {}; for (const g of [...new Set(scored.map((r) => r.genre))]) { const rs = scored.filter((r) => r.genre === g); genres[g] = { rated: rs.length, avgScore: r2(mean(rs.map((r) => r.score))), shareOfHighScores: r2(rs.filter((r) => r.score >= 8).length / Math.max(1, scored.filter((r) => r.score >= 8).length)) }; }

// --- internal slices: the same ratings grouped by genre and by each style facet, so "what do I like" is answered per kind of site
const slice = (rs) => ({ rated: rs.length, avgScore: r2(mean(rs.map((r) => r.score))), top: rank(rs).slice(0, 5).map(brief) });
const group = (keyFn) => { const m = {}; for (const r of scored) { const k = keyFn(r); if (k) (m[k] ||= []).push(r); } return Object.fromEntries(Object.entries(m).filter(([, v]) => v.length >= 3).sort((a, b) => mean(b[1].map((r) => r.score)) - mean(a[1].map((r) => r.score))).map(([k, v]) => [k, slice(v)])); };
const slices = { genre: group((r) => r.genre), categoryGenre: group((r) => (r.category && r.genre ? `${r.category} / ${r.genre}` : null)) };
for (const f of FACETS) slices[f] = group((r) => styles[r.id]?.[f]);
// combos like "dark + serif" (two facets together), only when at least 5 rated sites share them
const combos = {};
for (const r of scored) { const s = styles[r.id]; if (!s) continue; for (let i = 0; i < FACETS.length; i++) for (let j = i + 1; j < FACETS.length; j++) { const k = `${s[FACETS[i]]} + ${s[FACETS[j]]}`; (combos[k] ||= []).push(r.score); } }
const comboRanking = Object.entries(combos).filter(([, v]) => v.length >= 5).map(([k, v]) => ({ combo: k, rated: v.length, avgScore: r2(mean(v)) })).sort((a, b) => b.avgScore - a.avgScore).slice(0, 15);

// --- design tokens of what you like (optional: needs tokens/<id>.json)
let tokenInsights = null;
if (fs.existsSync("tokens")) {
  const rows = scored.map((r) => { try { return { r, t: JSON.parse(fs.readFileSync(`tokens/${r.id}.json`, "utf8")) }; } catch { return null; } }).filter(Boolean);
  if (rows.length >= 20) {
    const lum = (s) => { const m = (s || "").match(/\d+(\.\d+)?/g); if (!m) return null; const [r, g, b] = m.map(Number); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
    const bucket = (t) => { const px = parseFloat((t.tokens.radii?.[0]?.[0] || "0").replace(/[^\d.]/g, "")) || 0; return px === 0 ? "sharp (0)" : px <= 4 ? "tight (1-4px)" : px <= 12 ? "soft (5-12px)" : px < 100 ? "round (13-99px)" : "pill"; };
    const fam = (t) => [...new Set((t.fontsLoaded || []).map((f) => f.replace(/\s+\d+(\s+italic)?$/, "")))];
    const liked = rows.filter((x) => x.r.score >= 8), rest = rows.filter((x) => x.r.score < 8);
    const share = (a, f) => (a.length ? r2(a.filter(f).length / a.length) : null);
    const fontStats = {}; for (const x of rows) for (const f of fam(x.t)) (fontStats[f] ||= []).push(x.r.score);
    const radius = {}; for (const b of ["sharp (0)", "tight (1-4px)", "soft (5-12px)", "round (13-99px)", "pill"]) radius[b] = { likedShare: share(liked, (x) => bucket(x.t) === b), restShare: share(rest, (x) => bucket(x.t) === b) };
    tokenInsights = {
      basedOn: rows.length, likedMeansScore8Plus: liked.length,
      darkBackgroundShare: { liked: share(liked, (x) => lum(x.t.tokens.body) != null && lum(x.t.tokens.body) < 0.35), rest: share(rest, (x) => lum(x.t.tokens.body) != null && lum(x.t.tokens.body) < 0.35) },
      radius,
      fonts: Object.entries(fontStats).filter(([, v]) => v.length >= 3).map(([f, v]) => ({ font: f, sites: v.length, avgScore: r2(mean(v)) })).sort((a, b) => b.avgScore - a.avgScore).slice(0, 15),
    };
  }
}

const taste = {
  generatedAt: new Date().toISOString(), source: file, ratingsUsed: sources,
  counts: { rated: scored.length, skipped: all.filter((r) => r.skipped).length, quick: scored.filter((r) => r.mode === "quick").length, deep: deepRs.length, avgScore: r2(mean(scored.map((r) => r.score))) },
  notes: ["Score = quick overall (1-10) or the mean of the six deep aspects.", `Categories with fewer than ${MIN_FOR_CATEGORY} rated sites are marked enoughData:false.`, "aspects.ranking combines deep-mode aspect means with how often you tapped the aspect as the best part."],
  topOverall: rank(scored).slice(0, 25).map((r) => ({ ...brief(r), category: r.category })),
  perCategory,
  aspects: { ranking, deepMeans: aspectMeans, bestPartTaps: tapShare, deepDrivers: drivers, byCategory: aspectsByCategory },
  genres, slices, bestStyleCombos: comboRanking, tokenInsights,
};
fs.writeFileSync(OUT, JSON.stringify(taste, null, 1));
console.log(`ratings used: ${use} (owner ${sources.owner}, yours ${sources.mine})`);
console.log(`taste.json: ${scored.length} rated sites, ${cats.length} categories. Aspect order: ${ranking.map((r) => r.aspect).join(" > ") || "(not enough data)"}`);
