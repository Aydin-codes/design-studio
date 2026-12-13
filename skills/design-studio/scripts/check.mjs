#!/usr/bin/env node
// design-studio checks. No dependencies; Node 18+.
// Manual / any AI tool:   node check.mjs build | done | tells | fonts [seed] | status | ci
// Claude Code hooks:      node check.mjs hook-pre | hook-post | hook-stop | hook-prompt   (JSON on stdin)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

const UI_EXT = new Set([".html", ".htm", ".css", ".scss", ".sass", ".less", ".js", ".jsx", ".ts", ".tsx", ".vue", ".svelte", ".astro", ".mdx"]);
// Always UI. Plain .js/.ts count as UI only inside UI folders, so logic and API edits are never blocked.
const ALWAYS_UI = new Set([".html", ".htm", ".css", ".scss", ".sass", ".less", ".jsx", ".tsx", ".vue", ".svelte", ".astro", ".mdx"]);
const UI_DIRS = new Set(["components", "component", "pages", "app", "views", "screens", "ui", "styles", "layouts", "sections", "site", "public", "theme"]);
const STEPS = ["", "find the project", "setup", "genre, job, output, depth", "interview and photos", "references", "directions and moves", "spec", "build and lock", "critique, moments and check-in"];

function readStdin() {
  try { const t = fs.readFileSync(0, "utf8"); return t.trim() ? JSON.parse(t) : {}; } catch { return {}; }
}
function findRoot(start) {
  let dir = path.resolve(start || process.cwd());
  for (;;) {
    if (fs.existsSync(path.join(dir, ".studio", "state.json"))) return dir;
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}
function load(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, ".studio", "state.json"), "utf8")); } catch { return null; }
}
function save(root, s) {
  fs.writeFileSync(path.join(root, ".studio", "state.json"), JSON.stringify(s, null, 2) + "\n");
}
const lower = v => String(v || "").trim().toLowerCase();
const isPartJob = s => ["polish", "fix-part", "fix a part"].includes(lower(s.job));
const locked = s => (Array.isArray(s.sections_locked) ? s.sections_locked : []).map(lower);
// .studio/references.json (an array, or { references: [...] }) is the source of truth once it exists.
function readRefs(root) {
  try {
    const r = JSON.parse(fs.readFileSync(path.join(root, ".studio", "references.json"), "utf8"));
    return Array.isArray(r) ? r : (r && Array.isArray(r.references) ? r.references : []);
  } catch { return null; }
}
function hasReference(root, s) {
  const refs = readRefs(root);
  if (!refs) return Array.isArray(s.references) && s.references.length > 0;
  const sec = lower(s.section);
  return refs.some(r => r && typeof r === "object" && r.kept !== false && (sec ? lower(r.section) === sec : true));
}
// A kept reference with a url must have been investigated: facts.json plus a notes.md with no TODO left (references.md).
function uninvestigated(root) {
  const refs = readRefs(root) || [];
  return refs.filter(r => r && r.kept !== false && /^https?:/i.test(r.url || "")).filter(r => {
    if (!r.investigation) return true;
    const d = path.resolve(root, r.investigation);
    try { return !fs.existsSync(path.join(d, "facts.json")) || /\bTODO\b/.test(fs.readFileSync(path.join(d, "notes.md"), "utf8")); } catch { return true; }
  });
}
function buildProblems(root, s) {
  const p = [];
  const un = uninvestigated(root);
  if (un.length) p.push(`Kept reference not investigated yet: ${un.slice(0, 3).map(r => r.url).join(", ")}. Run scripts/investigate.mjs, fill every line of its notes.md (no TODO), and set "investigation" on the entry in .studio/references.json (references.md).`);
  if (!s.frozen_confirmed) p.push("The user hasn't confirmed the job's keep/change lists (step 3b). Show them and wait for confirmation.");
  // Projects started before v0.14 have no "genre" key; only ask for one when the state file has it.
  if ("genre" in s && !isPartJob(s) && !lower(s.genre)) p.push("No genre picked yet (step 3). Show the genre pictures (templates/genre-picker.html) and save the pick to genre.");
  if (!isPartJob(s) && !hasReference(root, s)) p.push(s.section
    ? `No kept reference for the "${s.section}" section yet (step 5, rule 8). Pull real screens for this genre and section, let the user keep or skip each, and save .studio/references.json.`
    : "No human-made reference recorded yet (step 5, rule 8). Ask the user for one, or show two or three real ones, and record what to take from each in references.");
  if (!String(s.direction || "").trim()) p.push(lower(s.job) === "polish"
    ? "The user hasn't approved which fixes to apply (step 6, polish list)."
    : s.section && locked(s).length
      ? `The user hasn't picked a direction for the "${s.section}" section yet (step 6). Show its directions and wait for their pick.`
      : "The user hasn't picked a direction yet (step 6). Show the directions and wait for their pick.");
  if (!fs.existsSync(path.join(root, "DESIGN.md"))) p.push("DESIGN.md doesn't exist yet (step 7). Write the spec first.");
  return p;
}
// Outputs with no interactive screens, so no empty, error or success states to design.
const NO_MOMENTS = new Set(["report", "print", "print/pdf", "pdf"]);
const MOMENT_OK = new Set(["done", "n/a"]);
function momentProblems(s) {
  if (NO_MOMENTS.has(lower(s.output))) return [];
  if (!Array.isArray(s.moments)) return ["Empty, error and success states aren't checked yet (step 9, moment check). List each screen that has them in moments, e.g. { \"screen\": \"Sign-up form\", \"empty\": \"n/a\", \"error\": \"done\", \"success\": \"done\" }, or set moments: [] if no screen has any."];
  const open = s.moments.filter(m => !m || typeof m !== "object" || ["empty", "error", "success"].some(k => !MOMENT_OK.has(lower(m[k]))));
  return open.length ? ["These screens still have empty, error or success states that aren't designed: " + open.map(m => (m && m.screen) || "?").join(", ") + ". Design each one (or mark it n/a), then set it to done."] : [];
}
function doneProblems(root, s) {
  const p = [];
  const t = tellScan(root);
  if (t.hard.length) p.push("The tell scan found problems (run: node check.mjs tells):\n  " + t.hard.slice(0, 10).join("\n  "));
  p.push(...momentProblems(s));
  if (!s.critique_done || !fs.existsSync(path.join(root, ".studio", "critique.md")))
    p.push("The critique isn't done (step 9). Run the checks in reference/critique.md, fix what fails, write .studio/critique.md, set critique_done: true, then do the check-in.");
  return p;
}
// A section is built and shown, and the AI is waiting for the user to lock it.
const awaitingLock = s => !!(s.section && s.built && !locked(s).includes(lower(s.section)));
const sectionNote = s => (s.genre ? `, genre ${s.genre}` : "") + (s.section ? `; section ${s.section} (locked: ${locked(s).length ? s.sections_locked.join(", ") : "none"})` : "");
function isUiFile(root, file) {
  if (!file) return false;
  const abs = path.resolve(root, file);
  const rel = path.relative(root, abs);
  if (rel.startsWith("..") || rel.split(path.sep)[0] === ".studio") return false;
  if (path.basename(abs) === "DESIGN.md") return false;
  const allow = (state && Array.isArray(state.allow)) ? state.allow : [];
  if (allow.some(a => rel.split(path.sep).join("/").startsWith(String(a).replace(/^\.\//, "")))) return false;
  const ext = path.extname(abs).toLowerCase();
  if (ALWAYS_UI.has(ext)) return true;
  if (ext !== ".js" && ext !== ".ts") return false;
  if (/\.(config|test|spec)\.[jt]s$/.test(abs)) return false;
  return rel.split(path.sep).slice(0, -1).some(d => UI_DIRS.has(d.toLowerCase()));
}

// ---- tell scan: searches built files for known AI-design tells ----
const SKIP_DIRS = new Set(["node_modules", ".git", ".studio", ".next", "dist", "build", "vendor", ".expo", "coverage"]);
const HARD = [
  [/lorem ipsum|\bTODO\b|group colou?r \d|\bItem \d\b|\bFeature \d\b|John Doe|Jane Doe|\bAcme\b/i, "placeholder text left in"],
  [/trusted by [\d,]+|[\d,]{2,}\+ (users|customers|teams|happy)|★★★★★|\b4\.\d\/5\b/i, "social proof or numbers the user didn't give (check they're real)"],
  [/\b(placehold\.co|placehold\.it|via\.placeholder\.com|placeholder\.com|dummyimage\.com|picsum\.photos|placekitten\.com|placeimg\.com|fakeimg\.pl|loremflickr\.com)\b|source\.unsplash\.com\/random/i, "placeholder image left in (use the user's photos or a real free one, credited)"],
];
const SOFT = [
  [/font-family[^;}]*\b(Inter|Geist|Space Grotesk|Instrument Serif)\b|family=(Inter|Geist|Space\+Grotesk|Instrument\+Serif)\b|@fontsource\/(inter|geist|space-grotesk|instrument-serif)\b/i, "default AI font"],
  [/font-family[^;}]*\b(Outfit|Plus Jakarta Sans|DM Sans|Manrope|Bricolage Grotesque|Sora|Urbanist)\b|family=(Outfit|Plus\+Jakarta\+Sans|DM\+Sans|Manrope|Bricolage\+Grotesque|Sora|Urbanist)\b|@fontsource(-variable)?\/(outfit|plus-jakarta-sans|dm-sans|manrope|bricolage-grotesque|sora|urbanist)\b/i, "second-tier default font (Claude's pick when told not Inter)"],
  [/rotate\(\s*-?(0?\.\d+|[1-3](\.\d+)?)deg\s*\)|\b-?rotate-(1|2|3)\b/i, "slight tilt used as decoration"],
  [/\buppercase\b[^"'\n]*\btracking-|text-transform:\s*uppercase[^}]*letter-spacing|letter-spacing[^}]*text-transform:\s*uppercase/i, "uppercase spaced label (eyebrow)"],
  [/from-(purple|violet|indigo|fuchsia)-\d|linear-gradient\([^)]*(#(7c3aed|8b5cf6|6366f1|a855f7|9333ea|4f46e5)|purple|violet|indigo)/i, "purple/indigo gradient"],
  [/background-clip:\s*text|bg-clip-text/i, "gradient text"],
  [/backdrop-filter:\s*blur|backdrop-blur/i, "frosted glass blur"],
  [/width:\s*(32|40|48|56|60|64|72|80)px;\s*height:\s*[2-4]px|height:\s*[2-4]px;\s*width:\s*(32|40|48|56|60|64|72|80)px|\bw-(8|10|12|14|16|20) h-(0\.5|1)\b/i, "short accent bar (often under headings)"],
  [/\b(seamless(ly)?|revolutioni[sz]e|supercharge|game[- ]changer|cutting[- ]edge|unlock (your|the)|elevate your|empower(s|ing)? (you|teams))\b/i, "generic marketing words (any-product test)"],
];
const LEAK = /\b(Radix( Colors)?|Fontshare|Google Fonts|color scale|colour scale|mock-?up|picking sheet|design[- ]studio)\b/i;

function walk(dir, out) {
  let ents = [];
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !e.name.startsWith(".")) walk(path.join(dir, e.name), out); }
    else if (UI_EXT.has(path.extname(e.name).toLowerCase()) && !/\.min\./.test(e.name)) out.push(path.join(dir, e.name));
  }
  return out;
}
function visibleText(html) {
  return html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, m => m.replace(/[^\n]/g, " "))
             .replace(/<[^>]*>/g, m => m.replace(/[^\n]/g, " "));
}
function tellScan(root) {
  const hard = [], soft = [];
  for (const file of walk(root, [])) {
    let text; try { text = fs.readFileSync(file, "utf8"); } catch { continue; }
    if (text.length > 2_000_000) continue;
    const rel = path.relative(root, file);
    const lines = text.split("\n");
    const vis = /\.html?$/i.test(file) ? visibleText(text).split("\n") : null;
    lines.forEach((line, i) => {
      for (const [re, why] of HARD) if (re.test(line)) hard.push(`${rel}:${i + 1}  ${why}`);
      for (const [re, why] of SOFT) if (re.test(line)) soft.push(`${rel}:${i + 1}  ${why}`);
      if (vis && LEAK.test(vis[i] || "")) hard.push(`${rel}:${i + 1}  design notes or tool names visible on the page`);
    });
  }
  return { hard, soft };
}

// ---- default-atlas: used for the tell scan and the font picker when it's installed ----
// Lookup: state "atlas", then $DESIGN_STUDIO_ATLAS ("none" turns the rest off), then next to this skill,
// ~/.claude/skills/default-atlas, ~/.agents/skills/default-atlas, then a shallow search of
// ~/.claude/skills and ~/.claude/plugins (synced and cached installs sit a few folders down).
const isAtlas = d => { try { return fs.existsSync(path.join(d, "scripts", "scan.mjs")) && fs.existsSync(path.join(d, "data", "tells.json")); } catch { return false; } };
function shallowFind(base, depth) {
  let level = [base];
  for (let i = 0; i <= depth && level.length; i++) {
    const next = [];
    for (const dir of level) {
      if (path.basename(dir) === "default-atlas" && isAtlas(dir)) return dir;
      if (i === depth) continue;
      let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
      for (const e of ents) if (e.isDirectory() && !SKIP_DIRS.has(e.name) && e.name !== ".git") next.push(path.join(dir, e.name));
    }
    level = next;
  }
  return null;
}
function findAtlas(s) {
  if (s && s.atlas && isAtlas(path.resolve(String(s.atlas)))) return path.resolve(String(s.atlas));
  const env = process.env.DESIGN_STUDIO_ATLAS;
  if (lower(env) === "none") return null;
  const home = os.homedir();
  const direct = [env, path.join(HERE, "..", "..", "default-atlas"),
    path.join(home, ".claude", "skills", "default-atlas"), path.join(home, ".agents", "skills", "default-atlas")];
  for (const d of direct) if (d && isAtlas(path.resolve(String(d)))) return path.resolve(String(d));
  for (const base of [path.join(home, ".claude", "skills"), path.join(home, ".claude", "plugins")]) {
    const hit = shallowFind(base, 6);
    if (hit) return hit;
  }
  return null;
}
function runNode(script, args) {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8", timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
  if (r.error || !r.stdout) return null;
  try { return JSON.parse(r.stdout); } catch { return null; }
}
const SEV = { P0: 0, P1: 1, P2: 2 };
function atlasScan(root, s) {
  const dir = findAtlas(s);
  if (!dir) return null;
  const j = runNode(path.join(dir, "scripts", "scan.mjs"), [root, "--json"]);
  if (!j || !Array.isArray(j.hits)) return null;
  const hits = [...j.hits].sort((a, b) => (SEV[a.strength] ?? 3) - (SEV[b.strength] ?? 3));
  return { dir, verdict: j.verdict || "", hits };
}
function atlasFonts(s, seed) {
  const dir = findAtlas(s);
  if (!dir) return null;
  let tells = []; try { tells = JSON.parse(fs.readFileSync(path.join(dir, "data", "tells.json"), "utf8")); } catch { return null; }
  const exclude = [...new Set(tells.flatMap(t => (t && t.detect && Array.isArray(t.detect.fonts)) ? t.detect.fonts : []))];
  const picks = fs.existsSync(path.join(dir, "scripts", "pick-fonts.mjs"))
    ? runNode(path.join(dir, "scripts", "pick-fonts.mjs"), ["--n", "12", "--seed", seed, "--json"]) : null;
  const outside = picks && Array.isArray(picks.picks) ? picks.picks.map(p => ({ family: p.family, category: p.category })) : [];
  return { source: "default-atlas", atlas: dir, seed, exclude, outside };
}

function out(msg) { process.stdout.write(msg + "\n"); }
function fail(msg, code) { process.stderr.write(msg + "\n"); process.exit(code); }

const cmd = process.argv[2] || "status";
const hook = cmd.startsWith("hook-");
// A hook must never break the user's session: on any unexpected error, let the action through.
if (hook) process.on("uncaughtException", e => { process.stderr.write("design-studio check error (ignored): " + e.message + "\n"); process.exit(0); });
const input = hook ? readStdin() : {};
const root = findRoot(input.cwd || process.cwd());
const state = root ? load(root) : null;
const active = !!(state && state.active);

switch (cmd) {
  case "status": {
    if (!active) { out("design-studio: not active in this project (no .studio/state.json with active: true)."); break; }
    out(`design-studio: step ${state.step} (${STEPS[state.step] || "?"}); job ${state.job || "?"}, output ${state.output || "?"}, depth ${state.depth || "?"}${sectionNote(state)}.`);
    const b = buildProblems(root, state), d = doneProblems(root, state);
    out(b.length ? "Not ready to build:\n- " + b.join("\n- ") : "Ready to build.");
    if (state.built) out(d.length ? "Not done:\n- " + d.join("\n- ") : "Critique done.");
    break;
  }
  case "build": {
    if (!active) { out("design-studio not active; nothing to check."); break; }
    const b = buildProblems(root, state);
    if (b.length) fail("design-studio: not ready to build.\n- " + b.join("\n- "), 1);
    out("design-studio: ready to build.");
    break;
  }
  case "done": {
    if (!active) { out("design-studio not active; nothing to check."); break; }
    const d = doneProblems(root, state);
    if (d.length) fail("design-studio: not done yet.\n- " + d.join("\n- "), 1);
    out("design-studio: critique done. Finish with the check-in, then set active: false.");
    break;
  }
  case "tells": {
    const r = root || process.cwd();
    const t = tellScan(r);
    // With default-atlas installed, its hits replace the built-in style list. The content checks
    // (placeholders, invented proof, design notes on the page, placeholder images) always run.
    const a = atlasScan(r, state);
    let soft = t.soft;
    if (a) {
      soft = a.hits.map(h => `${h.strength || "?"} ${h.id || ""} ${h.name || ""}${h.detail ? " (" + h.detail + ")" : ""}${h.fix ? ". Fix: " + h.fix : ""}`.replace(/\s+/g, " ").trim());
      out(`Tell scan by default-atlas (${a.dir})${a.verdict ? ": " + a.verdict : ""}.`);
      if (fs.existsSync(path.join(r, ".studio"))) {
        try { fs.writeFileSync(path.join(r, ".studio", "atlas-hits.json"), JSON.stringify({ atlas: a.dir, verdict: a.verdict, hits: a.hits }, null, 2) + "\n"); } catch {}
      }
    }
    if (!t.hard.length && !soft.length) { out("No known tells found. That's the floor, not the ceiling: still run the critique."); break; }
    if (soft.length) out("Possible tells (check each; fine if the user chose it):\n  " + soft.join("\n  "));
    if (t.hard.length) fail("Must fix:\n  " + t.hard.join("\n  "), 1);
    break;
  }
  case "fonts": {
    // JSON for templates/font-picker.html: fonts to leave out, and picks from outside the usual AI pool.
    const seed = process.argv[3] || String(Date.now());
    const f = atlasFonts(state, seed);
    out(JSON.stringify(f || { source: "built-in", exclude: [], outside: [], note: "default-atlas isn't installed: the picker flags common AI picks itself." }, null, 2));
    break;
  }
  case "ci": {
    const r = root || process.cwd();
    const f = path.join(r, "DESIGN.md");
    if (!fs.existsSync(f)) { out("No DESIGN.md; nothing to check."); break; }
    const text = fs.readFileSync(f, "utf8");
    const need = ["Job", "Thesis", "Readers", "Tokens", "Layout", "Look order", "Components and states", "Motion"];
    const missing = need.filter(h => !new RegExp("^##\\s*" + h, "mi").test(text));
    if (missing.length) fail("DESIGN.md is missing sections: " + missing.join(", "), 1);
    out("DESIGN.md has all required sections.");
    break;
  }
  case "hook-pre": {
    if (!active) process.exit(0);
    const file = input.tool_input && (input.tool_input.file_path || input.tool_input.notebook_path);
    if (!isUiFile(root, file)) process.exit(0);
    const b = buildProblems(root, state);
    if (b.length) fail("design-studio blocked this edit: you're not at the build step yet.\n- " + b.join("\n- ") +
      "\nIf this edit isn't part of the design work, ask the user; if they agree, add its folder to 'allow' in .studio/state.json (or set active: false to pause design-studio).", 2);
    process.exit(0);
  }
  case "hook-post": {
    if (!active) process.exit(0);
    const file = input.tool_input && (input.tool_input.file_path || input.tool_input.notebook_path);
    if (isUiFile(root, file) && !state.built) { state.built = true; if ((state.step || 0) < 8) state.step = 8; save(root, state); }
    process.exit(0);
  }
  case "hook-stop": {
    // Quiet while a built section waits for the user to lock it: that stop is the AI asking.
    if (!active || !state.built || input.stop_hook_active || state.stop_reminded || awaitingLock(state)) process.exit(0);
    const d = doneProblems(root, state);
    if (d.length) { state.stop_reminded = true; save(root, state); fail("design-studio: before finishing: " + d.join(" ") + " If you're stopping to ask the user something, ask it now.", 2); }
    process.exit(0);
  }
  case "hook-prompt": {
    if (!active) process.exit(0);
    const b = buildProblems(root, state);
    // Build problems first: right after a lock the next section has no reference or direction yet.
    const next = b.length ? b[0]
      : awaitingLock(state) ? `ask the user to lock the "${state.section}" section, or change it`
      : state.built ? (doneProblems(root, state).length ? "critique (step 9)" : "check-in, then set active: false")
      : "build (step 8)";
    out(`[design-studio is active] Step ${state.step} (${STEPS[state.step] || "?"}); job ${state.job || "?"}, output ${state.output || "?"}, depth ${state.depth || "?"}${sectionNote(state)}. Next: ${next} Re-open the branch file for the current step before continuing. Start your reply with the step line.`);
    process.exit(0);
  }
  default:
    fail("Unknown command. Use: status | build | done | tells | fonts | ci | hook-pre | hook-post | hook-stop | hook-prompt", 1);
}
