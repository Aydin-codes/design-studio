# site-library

1,159 human-made websites, captured and sorted, with a local rating page. Rate them, and get a `taste.json` that says what you like, per kind of site.

Sources: Minimal Gallery, One Page Love, Httpster, Awwwards, SiteInspire, Godly (recent.design). Human-curated galleries only.

## How the library is sorted

A pile of 1,000 sites with no structure teaches nothing, so every site carries labels you can slice by.

| Label | Values | From |
|---|---|---|
| **Category** (16) | SaaS, app landing, agency, designer portfolio, artist portfolio, personal/blog, editorial, nonprofit, restaurant/cafe, shop, event, culture/museum, architecture, education, health, fintech/corporate | gallery tags + page text |
| **Genre** (5) | quiet, editorial, product, portfolio, loud | gallery tags + page text |
| **Tone** | dark, mid, light | real page background |
| **Type** | sans, serif, serif + sans, mono, display | fonts the page really loads |
| **Corners** | sharp, tight, soft, round, pill | most-used border radius |
| **Color** | neutral, tinted, vivid | how much saturated color the page uses |
| **Type scale** | modest, large, oversized | biggest font size on the page |
| **Page length** | single-screen, medium, long | page height |

Category and genre are heuristic and not hand-checked. The style labels are measured from the page, so they are more reliable, but font names are matched against a list, so custom serifs may read as sans.

In `rate.html` the filter bar slices by any combination (for example dark + serif + sharp corners), and **Browse** (`G`) shows the slice as a thumbnail grid.

## Files

| File | What |
|---|---|
| `sites.json` | The library: id, url, title, category, genre, sources, status (`ok` / `failed`) |
| `styles.json` | Style labels per site (from `node style.mjs`) |
| `shots/` | `<id>-d.jpg` desktop first view, `-d-full.jpg` full page (capped 5000px), `-m.jpg` / `-m-full.jpg` phone. Not in git (about 1 GB). |
| `tokens/` | `<id>.json`: real fonts, colors, radii, shadows, page meta, motion hints |
| `failed.log` | Sites that could not be captured (149), one JSON line each |
| `rate.html` + `sites.js` + `owner-ratings.js` | Offline rating page. Keep the three together. |
| `ratings.owner.json` | The owner's published ratings (when present) |

## Rate

Open `rate.html` in Chrome or Edge (double-click, no server). Ratings save in the browser.

- **Quick:** `1`-`9`, `0` = 10 for the score; `T C L I D O` toggle the best part (typography, color, layout, imagery, details, originality); `Enter` saves and moves on; `S` skips; `Z` goes back; `O` opens the live site.
- **Deep** (`M`): `↑/↓` pick an aspect, a digit scores it and moves down, `N` marks motion n/a, `Enter` saves.
- `V` desktop / phone / both. `F` first view / full page. `G` browse grid. `E` export `ratings.json`. `Esc` progress and stop.
- **Session size** (header dropdown): Extra small 10, Small 25, Medium 50, Large 100, Extreme 200, or Free (no target, the default). The header counts rated sites in this session. At the target a dialog offers export, another round, keep going, or stop. Skips don't count. To rate only part of the library, use the filters first, such as one category, genre or style. With no filters you get the mixed random order.
- Export every 50 ratings. Browser storage can be cleared.

## Owner's ratings and yours

Both work, separately or together.

- **Use the owner's ratings.** If `owner-ratings.js` has data, `rate.html` shows two buttons: **Owner scores** (`W`) shows the owner's score next to each site, and **Use owner's ratings** copies them in for sites you haven't rated. Then rate any site yourself and your score replaces theirs.
- **Use yours.** Rate as normal and export `ratings.json`.
- **Combine.** `taste.mjs` can read the owner's, yours, or both:

```powershell
node taste.mjs ratings.json --use mine     # only your ratings
node taste.mjs --use owner                 # only the owner's, no rating needed from you
node taste.mjs ratings.json --use merge    # owner as base, yours replace theirs (default when both exist)
```

The owner publishes theirs with `node owner.mjs ratings.json`, which writes `ratings.owner.json` and `owner-ratings.js`.

## Taste

`taste.json` contains the top sites per category, which aspects you rate highest (deep-mode means and best-part taps), and your preferences by genre and by each style label (`slices`). It also lists the best two-label combos such as "dark + serif" (`bestStyleCombos`), and the fonts, corner radii and dark-vs-light that recur in sites you scored 8+.

## Rebuild

```powershell
node collect.mjs; node collect-browser.mjs; node collect-targeted.mjs   # raw lists in data/
node tag.mjs         # dedupe, tag, balance -> sites.json (OVERWRITES sites.json, so run before capture only)
node capture.mjs --workers 10                                          # resumable
node finalize.mjs    # re-tag from page text, mark status
node style.mjs       # style labels
node build-rate.mjs  # writes sites.js for rate.html
```

Land-book is not included: it blocks scripts, and the library does not bypass that.
