# Genre (step 3, first question)

The genre is the feel, in words anyone knows. Ask it before anything else, so every later choice (references, directions, moves) starts from it. The person never has to know a design word; they only pick.

| Websites | Apps |
|---|---|
| **quiet:** lots of empty space, few words, nothing shouts | **quiet:** calm and plain, gets out of the way |
| **editorial:** reads like a magazine, big headlines, columns, photos | **character:** has a personality, friendly shapes, maybe a mascot |
| **product:** shows the thing, what it does and what it costs | **atmosphere:** a mood you step into, full-screen images, soft light |
| **portfolio:** the work up front, the words small | **data:** numbers first, charts and tables, lots on one screen |
| **loud:** bold color, huge words, things moving | **loud:** big numbers, strong color, every tap feels like a win |

Websites cover landing pages, reports and print. Apps cover apps, dashboards and games.

## How to ask
- **Show pictures, not words.** Copy `templates/genre-picker.html`, set `project` and `show` (`sites`, `apps`, or `both` when the output isn't known yet), and open it. Each card has a small drawing of the feel and a link to a real example. The person taps one; "Copy choice" brings it back. If you can swap an example for a real one closer to the project (a site in the same field), put it in `examples`. Only real, human-made work.
- No browser: give the five choices for their row as clickable options, each with its one-line description and a real example link.
- "In between two" is a fine answer. Record the closer one as `genre` and the note in the taste profile.

## Polish and fix a part
Don't ask. Look at the existing design, say which genre it is in one line ("This reads as quiet: lots of space, one color"), and set `genre` to it. The person can correct it.

## After the answer
Save it to `.studio/state.json` as `genre` (one of the words above). It shapes:
- **References (step 5):** search by genre and section ("quiet hero", "data dashboard").
- **Directions (step 6):** all three stay inside the genre; they differ in layout.
- **Moves (step 6):** the three "push further" moves fit the genre (a quiet page doesn't get a 3D carousel unless the person asks).
