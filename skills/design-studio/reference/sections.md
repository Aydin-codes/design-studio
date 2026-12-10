# One section at a time (steps 5 to 8)

Design and build one section, get it locked, then move to the next. The person sees each part finished before the next starts, and every later section builds on locked work.

## Order
Start with the first thing people see: the **hero** on a website, the **main screen** of an app or dashboard, the **cover** of a report or print piece. Call it `hero` in the state file either way. Then go top to bottom (or main flow first, for apps). Agree the list of sections at step 4 from the real content; don't add sections the content doesn't need (rule 2).

## The loop
For the current section (`section` in `.studio/state.json`):
1. **Step 5, references** for this section (`references.md`). Entries in `.studio/references.json` carry `"section"`.
2. **Step 6, directions** for this section (`directions.md`), then moves and motion (`moves.md`).
3. **Step 7, spec:** the first section writes `DESIGN.md`; later sections add their part to it.
4. **Step 8, build** this section only.
5. ⛔ **Lock:** "Lock the hero, or change something?" Tappable: **Lock it** · **Change something**.
   - Lock: add the section to `sections_locked`. If sections remain, set `section` to the next one, clear `direction`, set `built: false`, and go back to step 5. After the last one, go to step 9.
   - Change: take the note, fix it, ask again.

Locked sections are frozen (rule 5): later sections don't change them. If the person asks to reopen one, remove it from `sections_locked` and set `section` back to it.

The checks enforce this: after a lock, edits are blocked until the next section has a kept reference and a picked direction.

## By depth
- **Light:** the full loop for the hero only. Then build the rest of the sections in the hero's style, show them together, and lock them together (`section`: `rest`; one reference entry `{ "section": "rest", "same_as": "hero" }`).
- **Moderate:** the full loop for the hero. For each later section, offer a one-tap **Same as the hero** (the reference board's `same_as`): the section reuses the hero's references and the person only picks its direction. They can still pick fresh references.
- **Deep:** the full loop for every section.

## Type and color
Fonts and colors are chosen once, in the first section's step 6, before its directions, and stay fixed for every later section unless the person reopens them. See `directions.md`.

## When it's done
After the last section locks, step 9 checks the whole thing.
