# Asset-first production planning

Before you implement a scene, a hero or a motion piece, find out what already exists. Hand-coding a planet, a room, a cloud or a shader that someone has already made well is how pages end up looking generated. This is the plan you write **before** code.

## The asset plan (one row per essential asset)
Write it into the project (`ASSETS.md`, top section "Plan"), then update it as you build.

| Asset | Intended purpose (what it does on the page) | Source | Usage rights | Quality assessment | Status |
|---|---|---|---|---|---|
| e.g. Apollo 11 surface photo | chapter 3 backdrop, parallax | NASA Image Library, AS11-40-5868 | public domain (credit NASA) | 4000px, sharp, grain suits the page | downloaded |

Rules:
- **Essential** means the page fails without it: the hero, each chapter's key image or object, the main texture or environment, the main motion. Small decoration doesn't need a row.
- **Quality assessment** is something you checked: resolution, polygon or file size, noise, lighting that matches the scene, whether it survives being shown large. "Looks good" is not an assessment.
- **Rights** are copied from the source's own page, not remembered. Anything non-commercial, no-derivatives or unclear is not used.
- Work down the list below before you decide to hand-build anything. If you do hand-build, write the row as "built by hand, because: ..." and say so to the user.

## What to look for, and where
| Look for | Sources (free first) | Notes |
|---|---|---|
| **Photogrammetry and scanned environments** | Sketchfab (filter: downloadable, CC0 or CC-BY), Smithsonian Open Access 3D, Open Heritage 3D, Poly Haven (some scans) | check polycount; decimate for the web; glTF/GLB |
| **Scientific visualization archives** | NASA Scientific Visualization Studio (svs.gsfc.nasa.gov), NASA 3D Resources, NASA Image and Video Library, ESA/Hubble and ESA/Webb image archives, NOAA, NIH 3D | real data renders, public domain or credited; check each item's page |
| **Production-quality 3D models** | Sketchfab CC, Poly Pizza, Kenney, Quaternius, NASA 3D Resources, Smithsonian 3D | one hero model beats ten weak ones |
| **PBR materials and HDR environments** | Poly Haven (CC0), ambientCG (CC0) | HDRI for lighting and reflections; match the light direction to the scene |
| **Volumetric simulations and clouds** | Pre-baked: NASA SVS volumetric/atmosphere renders; sprite sheets or VDB converted to image sequences from CC0 sources; Three.js volume examples for the technique | simulate only when no good capture exists; keep it prebaked for the web |
| **Existing shader implementations** | three.js examples, Codrops tutorials (check license of each demo), Shadertoy (each shader has its own license; many forbid reuse), The Book of Shaders, `three-custom-shader-material`, GSAP and Lenis demos | read the license, credit, adapt; never paste an unlicensed shader |
| **Pre-rendered cinematic footage** | NASA Image and Video Library, ESA Videos, Pexels Videos, Mixkit, Blender Studio open movies (CC-BY) | compress to a short loop, poster frame first, mute, `playsinline`; no autoplay with sound |

Quick fetch for images and fonts: design-studio's `scripts/assets.mjs`.

## Check before you build with an asset
1. Open it in the engine or browser it'll run in. Does it load, light and scale as expected?
2. Weight: page total, and per asset (image under about 400 KB at display size, GLB under about 5 MB, video loop under about 3 MB) unless the user wants a heavy showpiece.
3. Does it look like the same world as the other assets (same light, same era, same grain)?
4. Is the license row filled? If not, don't ship it.

## If you can't download
No network or a source needs sign-in: stop and tell the user exactly what to get (link, file, where to put it). Don't substitute a hand-drawn version without saying so.
