// Tests for skills/design-studio/scripts/check.mjs. Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CHECK = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "skills", "design-studio", "scripts", "check.mjs");

function project(state, files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ds-test-"));
  if (state !== undefined) {
    fs.mkdirSync(path.join(dir, ".studio"));
    fs.writeFileSync(path.join(dir, ".studio", "state.json"), typeof state === "string" ? state : JSON.stringify(state));
  }
  for (const [f, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), body);
  }
  return dir;
}
// The atlas is off unless a test passes one, so a default-atlas installed on this machine never changes results.
function run(cmd, dir, input, { atlas = "none", args = [] } = {}) {
  const r = spawnSync(process.execPath, [CHECK, cmd, ...args], { cwd: dir, input: input ? JSON.stringify(input) : "", encoding: "utf8",
    env: { ...process.env, DESIGN_STUDIO_ATLAS: atlas } });
  return { code: r.status, out: r.stdout, err: r.stderr };
}
// A stand-in default-atlas: scripts that print fixed JSON, and a tells.json with fonts.
function fakeAtlas({ scan, picks } = {}) {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ds-atlas-")), "default-atlas");
  fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
  fs.mkdirSync(path.join(dir, "data"));
  fs.writeFileSync(path.join(dir, "data", "tells.json"), JSON.stringify([
    { id: "F1", detect: { kind: "fontsOnly", fonts: ["Inter", "Roboto"] } },
    { id: "F2", detect: { fonts: ["Space Grotesk", "Inter"] } },
    { id: "C1", detect: { kind: "regex" } },
  ]));
  fs.writeFileSync(path.join(dir, "scripts", "scan.mjs"), scan ?? `console.log(JSON.stringify({ verdict: "some defaults", hits: [
    { id: "C1", name: "Purple gradient", strength: "P1", fix: "Use a flat accent.", detail: "1x in index.html" },
    { id: "F1", name: "Inter as the only face", strength: "P0", fix: "Pick a display face.", detail: "Inter" } ] }));`);
  fs.writeFileSync(path.join(dir, "scripts", "pick-fonts.mjs"), picks ?? `console.log(JSON.stringify({ seed: process.argv[process.argv.indexOf("--seed") + 1], picks: [
    { family: "Libertinus Serif", category: "serif" }, { family: "Koh Santepheap", category: "serif" } ] }));`);
  return dir;
}
const state = d => JSON.parse(fs.readFileSync(path.join(d, ".studio", "state.json"), "utf8"));
const refs = list => JSON.stringify(list);
const edit = (dir, file) => ({ cwd: dir, tool_name: "Edit", tool_input: { file_path: path.join(dir, file) } });
const READY = { active: true, step: 8, job: "new", output: "landing", depth: "moderate", frozen_confirmed: true, references: ["linear.app: the type"], direction: "A", built: false, critique_done: false };

test("no state file: hooks never block", () => {
  const d = project();
  assert.equal(run("hook-pre", d, edit(d, "src/App.tsx")).code, 0);
  assert.equal(run("hook-stop", d, { cwd: d }).code, 0);
  assert.equal(run("hook-prompt", d, { cwd: d }).out, "");
});

test("corrupt state file: hooks never block", () => {
  const d = project("{ not json");
  assert.equal(run("hook-pre", d, edit(d, "src/App.tsx")).code, 0);
  assert.equal(run("hook-stop", d, { cwd: d }).code, 0);
});

test("empty or garbage stdin: hooks never block", () => {
  const d = project({ ...READY, frozen_confirmed: false });
  const r = spawnSync(process.execPath, [CHECK, "hook-pre"], { cwd: d, input: "garbage", encoding: "utf8" });
  assert.equal(r.status, 0);
});

test("inactive: never blocks", () => {
  const d = project({ ...READY, active: false, frozen_confirmed: false });
  assert.equal(run("hook-pre", d, edit(d, "src/App.tsx")).code, 0);
});

test("blocks UI edits before the build step", () => {
  const d = project({ ...READY, frozen_confirmed: false, references: [], direction: "" });
  const r = run("hook-pre", d, edit(d, "src/App.tsx"));
  assert.equal(r.code, 2);
  assert.match(r.err, /keep\/change/);
  assert.match(r.err, /reference/);
  assert.match(r.err, /direction/);
});

test("always allows .studio files and DESIGN.md", () => {
  const d = project({ ...READY, frozen_confirmed: false });
  assert.equal(run("hook-pre", d, edit(d, ".studio/notes.md")).code, 0);
  assert.equal(run("hook-pre", d, edit(d, "DESIGN.md")).code, 0);
});

test("plain .js/.ts logic files are not blocked; UI-folder ones are", () => {
  const d = project({ ...READY, frozen_confirmed: false });
  assert.equal(run("hook-pre", d, edit(d, "src/api/client.ts")).code, 0);
  assert.equal(run("hook-pre", d, edit(d, "lib/math.js")).code, 0);
  assert.equal(run("hook-pre", d, edit(d, "vite.config.ts")).code, 0);
  assert.equal(run("hook-pre", d, edit(d, "src/components/Button.ts")).code, 2);
});

test("allow list in state lets listed paths through", () => {
  const d = project({ ...READY, frozen_confirmed: false, allow: ["src/legacy/"] });
  assert.equal(run("hook-pre", d, edit(d, "src/legacy/Old.tsx")).code, 0);
  assert.equal(run("hook-pre", d, edit(d, "src/New.tsx")).code, 2);
});

test("ready to build: allows UI edits, post-hook marks built", () => {
  const d = project(READY, { "DESIGN.md": "# Plan" });
  assert.equal(run("hook-pre", d, edit(d, "src/App.tsx")).code, 0);
  assert.equal(run("hook-post", d, edit(d, "src/App.tsx")).code, 0);
  assert.equal(JSON.parse(fs.readFileSync(path.join(d, ".studio", "state.json"), "utf8")).built, true);
});

test("polish job needs no references", () => {
  const d = project({ ...READY, job: "polish", references: [] }, { "DESIGN.md": "# Plan" });
  assert.equal(run("build", d).code, 0);
});

test("stop blocks once without a critique, then lets go", () => {
  const d = project({ ...READY, built: true }, { "DESIGN.md": "# Plan" });
  assert.equal(run("hook-stop", d, { cwd: d }).code, 2);
  assert.equal(run("hook-stop", d, { cwd: d }).code, 0);
});

test("stop respects stop_hook_active", () => {
  const d = project({ ...READY, built: true }, { "DESIGN.md": "# Plan" });
  assert.equal(run("hook-stop", d, { cwd: d, stop_hook_active: true }).code, 0);
});

test("done passes with a critique, checked moments and a clean page", () => {
  const d = project({ ...READY, built: true, critique_done: true, moments: [] }, { "DESIGN.md": "# Plan", ".studio/critique.md": "ok", "site/index.html": "<h1>Spoke &amp; Chain</h1>" });
  assert.equal(run("done", d).code, 0);
});

test("tell scan: placeholders and design notes block, soft tells only warn", () => {
  const bad = project(READY, { "site/index.html": "<p>Lorem ipsum</p>\n<footer>Colors: Radix Colors</footer>" });
  const r = run("tells", bad);
  assert.equal(r.code, 1);
  assert.match(r.err, /placeholder/);
  assert.match(r.err, /design notes/);
  const soft = project(READY, { "site/style.css": "h1{font-family:Inter}" });
  const s = run("tells", soft);
  assert.equal(s.code, 0);
  assert.match(s.out, /default AI font/);
});

test("tell scan flags tilts and second-tier fonts as possible tells", () => {
  const d = project(READY, { "site/style.css": ".card{transform:rotate(-1.5deg)}\nh1{font-family:\"Plus Jakarta Sans\"}" });
  const r = run("tells", d);
  assert.equal(r.code, 0);
  assert.match(r.out, /slight tilt/);
  assert.match(r.out, /second-tier default font/);
});

test("fix-a-part job needs no references", () => {
  const d = project({ ...READY, job: "fix-part", references: [] }, { "DESIGN.md": "# Plan" });
  assert.equal(run("build", d).code, 0);
});

test("tell scan skips node_modules", () => {
  const d = project(READY, { "node_modules/x/index.html": "<p>Lorem ipsum</p>" });
  assert.equal(run("tells", d).code, 0);
});

test("prompt hook prints the current step", () => {
  const d = project(READY);
  assert.match(run("hook-prompt", d, { cwd: d }).out, /design-studio is active/);
});

test("ci: checks DESIGN.md sections", () => {
  const full = ["Job", "Thesis", "Readers", "Tokens", "Layout", "Look order", "Components and states", "Motion"].map(h => "## " + h).join("\n");
  assert.equal(run("ci", project(undefined, { "DESIGN.md": full })).code, 0);
  assert.equal(run("ci", project(undefined, { "DESIGN.md": "## Job" })).code, 1);
  assert.equal(run("ci", project()).code, 0);
});

// ---- v0.14: genre, sections, references.json, moments, placeholder images, default-atlas ----

test("genre: required when the state has the key, except for polish and fix-a-part", () => {
  const d = project({ ...READY, genre: "" }, { "DESIGN.md": "# Plan" });
  const r = run("build", d);
  assert.equal(r.code, 1);
  assert.match(r.err, /genre/);
  assert.equal(run("build", project({ ...READY, genre: "editorial" }, { "DESIGN.md": "# Plan" })).code, 0);
  assert.equal(run("build", project({ ...READY, genre: "", job: "polish" }, { "DESIGN.md": "# Plan" })).code, 0);
  assert.equal(run("build", project({ ...READY, genre: "", job: "fix-part", references: [] }, { "DESIGN.md": "# Plan" })).code, 0);
  // state files from before v0.14 have no genre key and aren't blocked by it
  assert.equal(run("build", project(READY, { "DESIGN.md": "# Plan" })).code, 0);
});

test("references.json: only kept entries for the current section count", () => {
  const base = { ...READY, references: [], section: "hero" };
  const kept = project(base, { "DESIGN.md": "# Plan", "inv/facts.json": "{}", "inv/notes.md": "# done\n- borrow: the type", ".studio/references.json": refs([{ section: "hero", url: "https://example.com", investigation: "inv", kept: true, take: ["layout"] }]) });
  assert.equal(run("build", kept).code, 0);
  const skipped = project(base, { "DESIGN.md": "# Plan", ".studio/references.json": refs([{ section: "hero", url: "https://example.com", kept: false }]) });
  assert.match(run("build", skipped).err, /No kept reference for the "hero" section/);
  const other = project(base, { "DESIGN.md": "# Plan", ".studio/references.json": refs([{ section: "pricing", kept: true }]) });
  assert.equal(run("build", other).code, 1);
  // { references: [...] } works too, and a same-as-hero entry counts for its section
  const wrapped = project({ ...base, section: "features" }, { "DESIGN.md": "# Plan", ".studio/references.json": JSON.stringify({ references: [{ section: "features", kept: true, same_as: "hero" }] }) });
  assert.equal(run("build", wrapped).code, 0);
});

test("a kept reference with a url must be investigated, with no TODO left in its notes", () => {
  const base = { ...READY, references: [], section: "hero" };
  const none = project(base, { "DESIGN.md": "# Plan", ".studio/references.json": refs([{ section: "hero", url: "https://example.com", kept: true }]) });
  assert.match(run("build", none).err, /not investigated/);
  const todo = project(base, { "DESIGN.md": "# Plan", "inv/facts.json": "{}", "inv/notes.md": "- borrow: TODO", ".studio/references.json": refs([{ section: "hero", url: "https://example.com", investigation: "inv", kept: true }]) });
  assert.match(run("build", todo).err, /not investigated/);
  const user = project(base, { "DESIGN.md": "# Plan", ".studio/references.json": refs([{ section: "hero", kept: true, note: "user screenshot" }]) });
  assert.equal(run("build", user).code, 0);
});

test("references.json replaces the old references list once it exists", () => {
  const d = project({ ...READY, references: ["linear.app: the type"] }, { "DESIGN.md": "# Plan", ".studio/references.json": "[]" });
  assert.equal(run("build", d).code, 1);
});

test("locking a section blocks UI edits again until the next direction is picked", () => {
  const files = { "DESIGN.md": "# Plan", ".studio/references.json": refs([{ section: "hero", kept: true }, { section: "features", kept: true }]) };
  const next = project({ ...READY, built: true, section: "features", sections_locked: ["hero"], direction: "" }, files);
  const r = run("hook-pre", next, edit(next, "src/App.tsx"));
  assert.equal(r.code, 2);
  assert.match(r.err, /direction for the "features" section/);
  // the prompt hook points at the missing direction, not at locking the unbuilt section
  const hint = run("hook-prompt", next, { cwd: next }).out;
  assert.match(hint, /direction for the "features" section/);
  assert.doesNotMatch(hint, /lock the "features"/);
  const picked = project({ ...READY, built: true, section: "features", sections_locked: ["hero"], direction: "B: big type" }, files);
  assert.equal(run("hook-pre", picked, edit(picked, "src/App.tsx")).code, 0);
});

test("stop hook stays quiet while a built section waits to be locked", () => {
  const files = { "DESIGN.md": "# Plan" };
  const waiting = project({ ...READY, built: true, section: "hero", sections_locked: [] }, files);
  assert.equal(run("hook-stop", waiting, { cwd: waiting }).code, 0);
  assert.notEqual(state(waiting).stop_reminded, true);
  assert.match(run("hook-prompt", waiting, { cwd: waiting }).out, /lock the "hero" section/);
  const lockedAll = project({ ...READY, built: true, section: "hero", sections_locked: ["hero"] }, files);
  assert.equal(run("hook-stop", lockedAll, { cwd: lockedAll }).code, 2);
});

test("moments: required at done except for report and print; each state done or n/a", () => {
  const files = { "DESIGN.md": "# Plan", ".studio/critique.md": "ok" };
  const base = { ...READY, output: "app", built: true, critique_done: true };
  const missing = run("done", project(base, files));
  assert.equal(missing.code, 1);
  assert.match(missing.err, /moment check/);
  const open = run("done", project({ ...base, moments: [{ screen: "Inbox", empty: "done", error: "todo", success: "n/a" }] }, files));
  assert.equal(open.code, 1);
  assert.match(open.err, /Inbox/);
  assert.equal(run("done", project({ ...base, moments: [{ screen: "Inbox", empty: "done", error: "Done", success: "n/a" }] }, files)).code, 0);
  assert.equal(run("done", project({ ...base, output: "report" }, files)).code, 0);
  assert.equal(run("done", project({ ...base, output: "print" }, files)).code, 0);
});

test("tell scan: placeholder images must be fixed", () => {
  const d = project(READY, { "site/index.html": '<img src="https://placehold.co/600x400" alt="">\n<img src="https://picsum.photos/200">' });
  const r = run("tells", d);
  assert.equal(r.code, 1);
  assert.match(r.err, /placeholder image/);
});

test("default-atlas: its hits replace the style list, P0 first; content checks still block", () => {
  const atlas = fakeAtlas();
  const d = project(READY, { "site/index.html": "<p>Lorem ipsum</p>", "site/style.css": "h1{font-family:Inter}" });
  const r = run("tells", d, null, { atlas });
  assert.equal(r.code, 1);
  assert.match(r.out, /default-atlas/);
  assert.match(r.out, /P0 F1 Inter as the only face[\s\S]*P1 C1 Purple gradient/);
  assert.doesNotMatch(r.out, /default AI font/);
  assert.match(r.err, /placeholder text/);
  const saved = JSON.parse(fs.readFileSync(path.join(d, ".studio", "atlas-hits.json"), "utf8"));
  assert.equal(saved.hits[0].id, "F1");
});

test("default-atlas: the state's atlas path works, and a broken atlas falls back to the built-in scan", () => {
  const atlas = fakeAtlas();
  const viaState = project({ ...READY, atlas }, { "site/style.css": "h1{font-family:Inter}" });
  assert.match(run("tells", viaState).out, /P0 F1/);
  const broken = fakeAtlas({ scan: "process.exit(3)" });
  const d = project(READY, { "site/style.css": "h1{font-family:Inter}" });
  const r = run("tells", d, null, { atlas: broken });
  assert.equal(r.code, 0);
  assert.match(r.out, /default AI font/);
});

test("fonts: exclude list and outside picks from default-atlas, built-in fallback without it", () => {
  const atlas = fakeAtlas();
  const d = project(READY);
  const f = JSON.parse(run("fonts", d, null, { atlas, args: ["seed-1"] }).out);
  assert.equal(f.source, "default-atlas");
  assert.deepEqual(f.exclude.sort(), ["Inter", "Roboto", "Space Grotesk"]);
  assert.deepEqual(f.outside.map(x => x.family), ["Libertinus Serif", "Koh Santepheap"]);
  assert.equal(f.seed, "seed-1");
  const none = JSON.parse(run("fonts", d).out);
  assert.equal(none.source, "built-in");
  assert.deepEqual(none.exclude, []);
});

test("hooks never call the atlas: a hanging atlas can't slow or block a stop", () => {
  const atlas = fakeAtlas({ scan: "setTimeout(() => {}, 600000)" });
  const d = project({ ...READY, built: true, critique_done: true, moments: [] }, { "DESIGN.md": "# Plan", ".studio/critique.md": "ok" });
  const t = Date.now();
  assert.equal(run("hook-stop", d, { cwd: d }, { atlas }).code, 0);
  assert.ok(Date.now() - t < 10000);
});
