// Publishes the owner's ratings so anyone using the library can read them in rate.html and taste.mjs.
// Usage: node owner.mjs [ratings.json]
//   -> ratings.owner.json   (what taste.mjs reads with --use owner)
//   -> owner-ratings.js     (what rate.html loads offline: "Owner scores" toggle and "Use owner's ratings")
// Records you copied from someone else's owner file (from:"owner") are not re-published as yours.
import fs from "node:fs";
const src = process.argv[2] || "ratings.json";
const j = JSON.parse(fs.readFileSync(src, "utf8"));
const mine = (j.ratings || []).filter((r) => r.from !== "owner");
const out = { version: 1, publishedAt: new Date().toISOString(), ratings: mine };
fs.writeFileSync("ratings.owner.json", JSON.stringify(out, null, 1));
fs.writeFileSync("owner-ratings.js", "window.OWNER_RATINGS = " + JSON.stringify(out) + ";\n");
console.log(`owner ratings published: ${mine.filter((r) => !r.skipped).length} rated, ${mine.filter((r) => r.skipped).length} skipped`);
