# Moves and motion (step 6, after the pick)

The person picks a direction; you offer ways to push it, as small previews they tap. They never write a design brief: you write it from their taps.

## Push further
Offer three **named moves** that fit the picked direction, the genre and the product (rule 1). Each is one change, said in plain words, with a small rendered preview of this section with the move applied. Examples:
- **Bigger type:** the headline takes up half the screen
- **More photo:** the image runs edge to edge, words sit on it
- **3D carousel:** the product turns as you scroll
- **Tighter:** less space, more on one screen
- **Calmer:** one color, more space, smaller words

Pick moves that differ from each other and that a reference the person kept actually does. Show them on the review board (`templates/review-board.html`, `"label": "Move"`), one preview file each. The person taps Pick on one, Take parts on several, or Reject all ("It's good as is").

## Motion
For outputs that move (landing, portfolio, game, onboarding), show three motion presets on the same board (`"label": "Motion"`), each a live preview of this section that plays, with Replay:
- **Slide up:** words rise into place one by one on load
- **Soft fade:** everything fades in together, gently
- **None:** it's just there

Use the emil pack's durations and easing. Each preview respects reduced motion. App UI used every day, dashboards and print skip this (`motion.md`).

## Write the prompt yourself
From the picked direction, the taps and the notes, write the art-director prompt for the build, and keep it in `DESIGN.md` under the section: what the section is, the reference it builds on, the move(s), the motion preset, and what to avoid. Show it to the person in one short paragraph of plain words; don't ask them to write or edit a prompt.

## By depth
- **Light:** offer the moves in one line ("Want it pushed further? Bigger type · More photo · Calmer") without a stop; motion defaults to the preset that fits the genre, stated.
- **Moderate and Deep:** the board, then ⛔ for their taps.
