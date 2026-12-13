# References (step 5)

Run this once per section (`sections.md`). The person taps; you never ask them to describe a style.

**Frankenstein, not "which is closest"** (method from Kole Jain). For each section (hero, proof, features, pricing, call to action) or each screen, pick one real reference and note what to change: "this hero, but with the product's objects scattered"; "these tabs, with a bigger image and 90% less text." Keep only the wireframe; discard their styling.

Pick references whose technique fits this product (rule 1). A technique only transfers if it shows what this product does.

**Human-made and shipped.** A reference is a real product, site, app or printed piece that people designed and shipped. Not AI-generated galleries, not concept shots made for likes (most of Dribbble and Behance), not your own earlier output. If you can't tell who made it or whether it shipped, don't use it.

**Ask first.** The user's own references beat anything you find. Ask once; if they have none, find two or three, from different angles (a same-category leader, a quiet brand, one from a different field with the right feel).

**Show real screenshots, not names.** Most users can't describe what they like but recognize it instantly. Capture screenshots (or ask the user for links) and show them; ask which parts they'd take.

## The reference pull
Search by the genre and the current section ("quiet hero", "data dashboard main screen", "loud pricing"), in this order:
1. **Mobbin**, if its tool is connected: search screens or sections for the genre and section, and take 6-9 real screens.
2. **A `reference/sites/` folder** of screenshots, if the project or this skill has one.
3. **Human-made galleries:** Godly (godly.website), SiteInspire (siteinspire.com), Land-book (land-book.com), Httpster (httpster.net). Screenshot 6-9 sites that fit.

Never AI galleries: no "made with" showcases of AI site builders (Lovable, v0, Bolt and the like), no AI image boards. If you can't tell whether a site was made by people, skip it.

## Investigate before you keep (mandatory)
A list of URLs is never finished research. A reference can only be kept, and a direction can only name it, after it has been investigated.
1. **Pick and justify a genre** first, in one line, tied to what the product does (rule 1).
2. **Open every shortlisted site**, not just the ones that look good in a thumbnail: `node scripts/investigate.mjs <url> --out .studio/investigations/<name>`. It records the initial, intermediate and settled states, idle movement, scroll at 0/25/50/75/100%, hover on the first interactive things, the motion libraries, fonts and transitions.
3. **Look at the frames and fill `notes.md`**: states and timing, idle movement, scrolling, hover and transitions, lighting, composition, materials, typography, pacing, then the one move to **borrow exactly, and why it helps this product**, and what to leave. No blanks, no "TODO".
4. If the site can't be opened (blocked, login, dead), say so and drop it; don't describe it from memory.
5. Show the user the frames and your borrow line on the reference board, not just the URL.
6. **After building**, compare your page against what you meant to borrow: `node scripts/investigate.mjs compare .studio/investigations/<name> <your-url> --out .studio/compare/<name>`. Open `compare.html`, name what still differs, and fix it or tell the user why not.
`check.mjs` and the critique treat a kept reference with no `facts.json` or with TODOs left in `notes.md` as missing.

## Keep, skip, take
Copy `templates/reference-board.html`, fill in `section`, `genre` and the 6-9 screens (title, source, link, screenshot), and open it. The person taps **Keep** or **Skip** on each. On each kept one they tap what to take, or mark as "not this": photos, lettering (type), layout, colors, movement (motion), wording (copy). Later sections at Moderate depth get a **Same as the hero** button (`same_as`).

"Copy choices" brings back entries; add them to `.studio/references.json` (a list):
```json
{ "section": "hero", "source": "Mobbin", "url": "...", "investigation": ".studio/investigations/<name>", "image": "...", "kept": true, "take": ["layout", "photos"], "skip": ["colors"], "note": "" }
```
Keep skipped ones too (`"kept": false`): they're dislikes, and go in the taste profile. No browser: show the screenshots in chat, ask Keep or Skip on each, then the six take/skip parts as tappable choices.

Then add a `## References` part to `DESIGN.md`: one line per kept reference, by section: what it is, what to take, what to leave.

## Reference types
- **Top product sites:** Scale AI, Railway, Render, Raycast, Igloo, Brilliant, Linear, Stripe, Vercel, Cursor, Resend.
- **Tech-forward hardware and defense:** Anduril, Helsing, Shield AI, Saronic, Nothing, Rivian, Framework. Real 3D renders, technical type, confident restraint.
- **Quiet brands,** simple but unmistakably themselves: Apple, Aesop, Patagonia, Notion, Teenage Engineering.
- **Same-category sites:** competitors and neighbors, to see the category's defaults (and avoid them).
- **The user's own picks** from the taste profile.

## Other sources
Figma frames if the user has them (start from those), and sites the user names, always come first. The reference types above help pick which sites to screenshot.

## Identity board (Deep)
Start from one image that carries the mood. Pull the palette from images, add one or two accents, pick textures and type from the subject's world, then icons in the accent colors. Every choice goes through a picking sheet (`picking-sheets.md`).
