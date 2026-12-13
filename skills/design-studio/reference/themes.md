# Theme packs

A short starting kit per subject, so references, type, real images and motion match the theme from the first minute. **Packs are a starting point, never the answer** (rule 3): show the user the picks, keep what they keep, drop what they skip. Never copy a reference's styling, only the one move named.

**How to use** (step 5 and 6):
1. Pick the pack whose subject fits. If none fits, say so and build the same five parts by hand (references, fonts, images, motion, avoid).
2. References: screenshot 4-6 of the listed sites (live, with Playwright or Mobbin). Skip any that are dead. Show them on `templates/reference-board.html`. The names are human-made, shipped sites; the list is a pointer, check each is still up.
3. Fonts: show 2 or 3 of the pairs in the font picker, then self-host the pick: `node scripts/assets.mjs font "<Family>" --weights 400,700 --out assets/fonts`.
4. Images: run the listed queries, look at what came back, keep the best, delete the rest: `node scripts/assets.mjs image <nasa|wikimedia|openverse> "<query>" --n 6 --out assets/img`. It writes `assets/ASSETS.md` (source, license, credit). Credit CC-BY and CC-BY-SA images on the page. No network: stop and tell the user (`assets.md`).
5. Motion: pick one or two of the recipes, not all. Build on the named library; don't hand-write what it already does.
6. Avoid: the theme's most common tells. These add to `tells.md`.

Each pack ends with "Match", the single test: can someone who has never seen the brief tell what the page is about from the pictures, the type and the movement alone?

---

## space / science / exploration
- **Feel:** vast, quiet, precise. Dark is earned by the subject, but contrast comes from scale and silence, not neon.
- **References (verify live):** spacex.com (full-bleed footage, tiny type), blueorigin.com, igloo.inc (scroll as a journey), bruno-simon.com (3D you can drive), lusion.co, activetheory.net, apple.com product pages (scroll-scrubbed objects).
- **Fonts:** Space Grotesk is a tell here, skip it. Use `Instrument Serif` + `Inter`; `IBM Plex Mono` for data and dates; `Fraunces` + `Public Sans` for a warmer, archival feel.
- **Images:** nasa "apollo 11" · nasa "voyager golden record" · nasa "hubble deep field" · nasa "james webb" · nasa "saturn cassini" · wikimedia "Apollo 11 lunar module" · wikimedia "Sputnik 1" · wikimedia "Yuri Gagarin". NASA media is public domain; Wikimedia Apollo images are mostly public domain; check the license column.
- **Motion:** scroll-scrubbed image sequence or one pinned object that changes state per chapter (GSAP ScrollTrigger `pin` + `scrub`); a drifting star field in a single canvas, paused when off-screen and under reduced motion; numbers that count up to real data with `tabular-nums`; smooth scroll with Lenis.
- **Avoid:** purple-blue nebula gradients, glowing orbs, twinkling dots as the whole idea, fake mission control UI, invented dates and facts, glassmorphism cards over space.
- **Match:** a real photograph or footage frame carries each chapter, and one fact per scroll.

## food and drink (coffee, restaurant, bakery)
- **Feel:** warm, tactile, local. The product is the hero.
- **References (verify live):** bluebottlecoffee.com, counterculturecoffee.com, onyxcoffeelab.com, sey.coffee, aesop.com (for restraint), kinfolk.com (editorial warmth).
- **Fonts:** `Fraunces` + `Inter`; `DM Serif Display` + `DM Sans`; `Newsreader` + `Public Sans`; `Syne` only for a loud roaster.
- **Images:** openverse "coffee roasting" · openverse "espresso pour" · wikimedia "coffee beans" · openverse "bakery bread crust" · openverse "pour over coffee".
- **Motion:** slow image reveal on scroll (clip-path or opacity, 600ms, ease-out); a hover that lifts one product; a marquee only if it is the menu. Nothing bounces.
- **Avoid:** cream + terracotta + serif as the whole idea, stock "barista smiling", leaf icons, "crafted with love" copy.
- **Match:** you can smell it: real beans, real steam, a real price.

## AI tool / SaaS / developer product
- **Feel:** precise, calm, shows the product doing its job.
- **References (verify live):** linear.app, stripe.com, raycast.com, resend.com, vercel.com, cursor.com, railway.com, notion.com (for plain-spoken copy).
- **Fonts:** `Geist` (via Fontsource `geist`) or `Inter Tight` + `JetBrains Mono`; `Instrument Sans` + `Instrument Serif` for one expressive moment.
- **Images:** the product itself (real screenshots, real UI). Never stock. Logos only if the user supplies them.
- **Motion:** the hero is the product running (typed input, one result appearing); a single scroll-linked section; 150ms hover and focus states.
- **Avoid:** indigo-to-violet gradient, glow behind the hero, three identical feature cards with icons, "10x faster" claims, fake logos and testimonials.
- **Match:** cover the logo; you still know what it does.

## photography / art / portfolio
- **Feel:** the work leads, the chrome disappears.
- **References (verify live):** magnumphotos.com, cargo.site portfolios, rauno.me, readymag sites, pentagram.com.
- **Fonts:** `Instrument Serif` or `Cormorant Garamond` for a name; `Inter` or `Geist` for captions; one weight of mono for metadata.
- **Images:** the user's own, always. For tests only: wikimedia "street photography" · openverse "black and white portrait" (check the license).
- **Motion:** image-to-image transitions with a shared frame; a slow horizontal scroller; cursor-following caption. Cursor effects only if they help read the image.
- **Avoid:** masonry of identical thumbnails, lightbox with heavy shadow, "available for work" in neon, hover zoom on everything.
- **Match:** the first screen is a photograph, not a heading.

## finance / budgeting / dashboards
- **Feel:** trustworthy, dense but calm, numbers first.
- **References (verify live):** mercury.com, monzo.com, copilot.money, ramp.com, stripe.com/dashboard screenshots.
- **Fonts:** `Inter` or `Geist`, with tabular figures (`font-variant-numeric: tabular-nums`); a serif only for one big number.
- **Images:** none; use real charts (Recharts or Chart.js) on real-looking data the user gives or labelled sample data.
- **Motion:** numbers ease to value once; chart draws on load; none on repeated actions.
- **Avoid:** rainbow charts, piggy-bank clip art, green-up/red-down only (add a shape), invented balances shown as real.
- **Match:** you can read the one number that matters in one second.

## editorial / magazine / long read
- **Feel:** a clear voice, a strong measure, one memorable layout move.
- **References (verify live):** pudding.cool, theverge.com features, nytimes.com interactive features, kinfolk.com, thenewindustrials.com.
- **Fonts:** `Newsreader`, `Source Serif 4`, `Literata` for text; `Inter` or `Public Sans` for UI; one display face for headlines only.
- **Images:** the story's own; else wikimedia / nasa / openverse by subject.
- **Motion:** scroll-linked reveals that carry the argument (a chart that builds as you read); sticky figure beside the text; a reading-progress line.
- **Avoid:** drop cap on every article, full-width pull quotes every 300 words, newsletter modal on load.
- **Match:** it reads well before it looks good.

## culture / events / music / agency
- **Feel:** loud allowed, but one idea.
- **References (verify live):** locomotive.ca, monopo.co.jp, dogstudio.co, hedroom.fm, activetheory.net.
- **Fonts:** one big display face used at scale (`Anton`, `Bebas Neue`, `Syne`, `Unbounded`) over `Inter` or `DM Sans`; or a mono for a technical feel.
- **Images:** the artists' or event's own. Else openverse by subject with credit.
- **Motion:** type as the animated object (variable-font weight, split-text reveal with GSAP SplitText), page transitions, cursor follower used once.
- **Avoid:** neon on black by default, glitch effect, marquee of nothing, 12 effects on one page.
- **Match:** one move you could describe in a sentence.

## health / nonprofit / education
- **Feel:** human, clear, kind, with proof.
- **References (verify live):** charitywater.org, khanacademy.org, headspace.com, calm.com, patagonia.com (for mission-led restraint).
- **Fonts:** `Source Sans 3` or `Public Sans` with `Fraunces` or `Newsreader` for warmth.
- **Images:** the user's own people and places; else openverse / wikimedia with credit. Never generated faces.
- **Motion:** minimal; a gentle count-up of real impact numbers; focus rings that are clearly visible.
- **Avoid:** stock handshake, hero with a stethoscope, blue-green gradient, donation counters that are invented.
- **Match:** one real person or place within the first screen.

---

## Checking a pack against tests
When a pack changes the result, record in `.studio/state.json` which pack and which parts the user kept. If the user skipped a part, that goes in the taste profile as a dislike. A pack's names, fonts and queries are updated from what users kept, not from taste.
