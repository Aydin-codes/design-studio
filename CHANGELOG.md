# Changelog

## v0.14.0
You only pick; you never need a design word.
- **Genre first.** Step 3 opens with "what should it feel like?", shown as small pictures with a real example each. Websites: quiet, editorial, product, portfolio, loud. Apps: quiet, character, atmosphere, data, loud. Polish and fix-a-part say which genre the existing design is instead of asking. Saved as `genre`.
- **Reference pull.** 6-9 real screens for the genre and section, from Mobbin if it's connected, otherwise from human-made galleries (Godly, SiteInspire, Land-book, Httpster); never AI galleries. You tap Keep or Skip on each, then what to take or leave: photos, lettering, layout, colors, movement, wording. Saved to `.studio/references.json` and summed up in DESIGN.md.
- **One section at a time,** hero first. The next section starts only after you lock the current one; locked sections stay frozen. Light does the full loop for the hero only; Moderate offers "same as the hero" for later sections; Deep does every section.
- **Directions from your references:** one per kept reference, at most three. On new and redesign jobs, fonts and colors are settled first and stay fixed, so the directions differ only in layout.
- **Preview moves.** After a pick: three named "push further" moves and three motion presets (slide up, soft fade, none), each a small preview you tap. Claude writes the art-director prompt itself. The review board has a Replay button.
- **Real images.** "Have photos? Upload them, or I'll find free real ones" (Unsplash or Pexels with credit, public-domain art). Placeholder image services now block `done`.
- **Moment check.** The critic and the `done` check require designed empty, error and success (or win) states for every screen that has them (`moments` in the state file; reports and print are exempt). Projects started on an older version need `moments` set before `done` passes.
- **default-atlas link.** If the default-atlas skill is installed, `check.mjs tells` runs its scanner (hits strongest first, saved to `.studio/atlas-hits.json` for the critic), and the new `check.mjs fonts` hides every font it lists as an AI default from the font picker and adds a view of fonts from outside the usual pool. Without it, the built-in scan and picker work as before. Hooks never call it.

## v0.13.1
- The toolkit now has its own repo, github.com/Aydin-codes/toolkit. `skills/toolkit/` is a copy of its 0.1.0 draft, so one install still gets both. Pages that aren't written yet are marked "coming soon" instead of linking to missing files.
- README rebuilt: the nine steps at a glance, five kinds of AI slop it checks for, the checks shown working, and a how-it-works diagram.
- "License" spelled the American way everywhere.

## v0.13
- Fix a part: point at one section and it locks everything else, explains what's wrong in plain words, and shows three fixes for just that part.
- Ranked taste rules: likes and dislikes are saved with strength and scope; repeated patterns become suggested rules (at most 3 per session, asked at the end); you keep up to 15.
- Every direction names a signature element, one thing only this site has, and the critique checks it's built.
- Font picker: Claude's suggestions plus the full library (every Google Font and Fontshare), searchable, on your own text, with common AI picks flagged.
- New tells: slight decorative tilts, second-tier default fonts, meaningless pastel chips, sections built only from code shapes, the fake "terminal" card, explaining the process instead of showing results.

## v0.12.1
- Links updated to the new GitHub name, Aydin-codes.
- The edit check only blocks real UI files. Plain .js and .ts files outside UI folders (components, pages, app, styles...) are never blocked, and you can list paths to always allow in `.studio/state.json` (`allow`).
- If the check script ever hits an unexpected error inside a hook, it lets the edit through instead of blocking your session.
- Tests for the check script, run on Windows, macOS and Linux on every push.

## v0.12
- Asks what matters most: how it looks, how it works, or both. "Works" skips the taste questions, uses clean defaults, and makes directions differ in how fast the main tasks get done.

## v0.11
- Starts with an open talk: sites you love and why, things you hate. All of it goes into your taste profile.
- Tells you which other design skills or rules files could conflict, and asks which one wins.
- Review board: switch between directions, mark Pick, Take parts or Reject, write notes, then copy or download your feedback. Works offline with any AI tool.

## v0.10
- The plugin now includes two companion skills: `toolkit` (stacks, libraries and asset sources with licenses) and `color-and-type-spark` (live picking sheets for colors and fonts). design-studio points to them instead of keeping its own copies.
- Teaches the words: when you describe something in plain language, it tells you the design term and the source.
- Copy rule: every line must pass "could this sentence describe any other product?"
- Starts from human-made references, always: your own first, otherwise two or three real ones it finds and shows. Building is blocked until one is recorded.
- Picking sheets show options in the real page, vary more than hue, and never label the design.
- New tells for Claude's decoration habits: short colored bar under headings, uppercase mono labels, colored table headers, swatch rows.
- A tell scan (`check.mjs tells`) searches the built files for known AI tells. Placeholders, invented social proof and design notes on the page block finishing.
- Real assets first: every direction names its hero asset and source (your photos, a real 3D model, real photo or video, then generated). No hand-coded drawings as the hero unless you pick that.
- Builds from component libraries (shadcn/ui, Magic UI, React Bits) instead of hand-written CSS.
- A fresh-eyes `design-critic` agent reviews screenshots without seeing the builder's chat; you pick which fixes to apply.
- References are shown as real screenshots; new reference set for tech-forward hardware sites.
- More tells: the uppercase-label + serif + pill-button kit, pastel color soup, leftover placeholders, design notes on the page.
- For learning products, it offers three research-backed rules (no distracting detail, no countdown pressure, feedback that explains why). You approve each one.

## v0.9
- Split into a short core plus branch files that open by job, output and step, so Claude reads only what it needs and re-reads it at each step.
- Confirms what the job keeps and changes before doing anything; you can move items between the lists.
- Readers come from you. The skill asks who they are and never invents personas or rules about them.
- Checks that actually stop it: a small script blocks building before you've picked a direction and approved the plan, and blocks finishing before the critique. Runs automatically in Claude Code; any other tool can run it by hand.
- Installs as a Claude Code plugin, with `npx skills add`, or as a zip in the Claude app.

## v0.8
- Pick the job first: new, rebrand, reskin (new UI, same UX), redesign or polish. What's frozen stays frozen.
- Rule one: only what's necessary. Content comes from you; Claude only suggests, separately.
- Designs for the reader's state of mind; first-run setup; an end-of-run check-in; a full toolkit of what you can pull from.

## v0.7
- Asks for your own idea and how the design will really be used (desk, phone, print).
- Every image or diagram must have a job; print and PDF rules added.
- Your dislikes become rules the moment you say them.

## v0.6
- First-run taste setup: pick what you like, and say why.
- Fonts, colors and effects are chosen from visual sheets, never picked for you.
- Every landing-page direction moves and has something to interact with.

## v0.5
- Rule zero: the design must match what the product is.

## v0.4
- Each screen gets a planned look order: what you see first, second, third.

## v0.3
- Always asks how deep to go, and shows which step it's on.
- Motion identity for landing pages; quiet motion for app UI.

## v0.2
- Finds your existing project before designing.
- Light, Moderate and Deep modes.

## v0.1
- First version.
