# Sean Caguiwa portfolio

Plain HTML, CSS, and JavaScript. No build step.

## Edit content
Everything you'd change is in `js/content.js`. To add a project, copy one object in `projects` and edit it. It shows up on the front page and in the laptop's list. A notebook of its own on the desk also needs an entry in `OBJECTS` in `js/desk3d/main.js`.

## Two views, one source
- **Front page, or quick read** (default): everything on one page, built by `js/render.js` and styled in `css/front.css`. It opens with a shallot to peel, then quercetin dropping into seven wells (`js/peel.js`, plain Canvas 2D). It never downloads three.js, and loads a demo's code only when it's needed. `?view=quick` always opens it.
- **3D room**: `js/desk3d/`, one click away. Objects open popups. `?view=room` links straight to it.
- `js/boot.js` switches between them, and handles the header links and number keys (1 to 8). If the room can't start (no WebGL, blocked file, crash, lost graphics context) it shows the quick read.

Links like `#/projects` or `#/project/quakescape` work in both views.

The short version of a project, its write-up, the docking chart, the poster, a screenshot and the awards are built once in `js/render.js` and used by both views.

A project's `kind` in `js/content.js` decides where it lands: `software` under Projects and in the laptop, `research` as the Research section, `research-code` as the follow-up card at the end of Research (and under the study in the room's lab page).

## Demos
Each one is a small module in `js/demos/` that exports `mount(host, tools)`. The list is in `DEMOS` in `js/render.js`.
- `route.js`: Dijkstra with smoke and crowd penalties, on a made-up map. New for this site; the 2024 QuakEscape code only estimates an evacuation time.
- `booth.js` and `flowers.js`: the photo strip compositor, with the booth's illustrated test guests.
- `grade.js`: runs `tracker-core.js`, an unchanged copy of the Student Tracker's `core.js`. Copy it again when the plugin changes.
- `shallot.js`: the eight assay values from the manuscript's Table 18 (`assay` in `js/content.js`, which the peel uses too).
- `polygon.js`: the Erdős 1045 construction. It computes the product of distances from the points it draws, so the numbers can't drift from the picture.

The route and booth demos send `demo:route` and `demo:booth` events, and the room redraws its corkboard and photo strip from them.

## Run locally
Browsers block modules on pages opened straight from disk, so serve the folder:

```
python3 -m http.server 8000
```
then go to http://localhost:8000. Opening `index.html` directly still shows the front page, without the demos.

## Deploy (GitHub Pages)
Pages serves the `master` branch.

**On every release, change the version number.** In `index.html`, replace every `?v=6` with `?v=7`, and so on. Browsers keep old files for a while, and this makes them fetch the new ones. The number is on the stylesheets and scripts, and a small script in the head passes it on to every module through an import map. If you add a module file, add it to the list in that script.

If you change how the room looks, retake `assets/img/room.webp` (1200x750, on the front page). `assets/img/og.jpg` (link previews, 1200x630) shows the peel. `assets/img/strip-*.webp` are cropped from the booth repo's `docs/strips.jpg`.

## How the 3D desk is organized
- `js/desk3d/main.js`: quality tiers, renderer + post-processing (GTAO, color grade, bloom), lights, clicking (raycasting), camera focus, popups and their Back button behavior, previous/next, paper tags, X-ray, keyboard mirror
- `js/desk3d/perf.js`: GPU detection for the starting quality tier, and static mesh merging (parts of an object that never move relative to each other and share a material are baked into one mesh; which parts move is found by running each object's animations once)
- `js/desk3d/inspect.js`: builds each object's popup (laptop window, notebook spread, lab notebook page, index cards, frame, CV page, envelope, journal page, setlist)
- `js/desk3d/audio.js`: synthesized sounds (off by default)
- `css/inspect.css`: the centered popup and its skins
- `js/desk3d/models.js`: every object, built from rounded plates (`plateGeo`), lathes, extrusions, bent paper sheets (`paperSheet`) and shaped leaves (`leafGeo`)
- `js/desk3d/textures.js`: canvas-drawn textures and normal/roughness maps: wood (boards, cathedral grain, wear), oak floor, plaster, linen/felt/bookcloth/canvas weaves, brushed/cast/aged metal, glazed and terracotta ceramics, cork, leather, page edges, and the painted view out of the window. A reference list is at the bottom of the file

- `js/vendor/three.bundle.min.js`: three.js, bundled once with esbuild so the site needs no build step

Testing tip: add `?q=high`, `?q=mid`, or `?q=low` to the URL to force a quality tier.

## Performance notes
- Quality tiers (high / mid / low) are picked from the GPU the browser reports, memory and pointer type. While running, resolution scales down (and back up) with frame time, then the tier drops if needed. `?q=` turns all of this off.
- Shadows are redrawn only when something moves under the visitor's hand, or at 10 to 30 Hz for idle sway. Behind an open popup the desk stops rendering once the camera settles. Low tier caps idle frames at 30 fps.
- The petri dish is plain transparent glass on every tier. Real refraction would draw the whole scene a second time.
- Add `?debug` to get `window.__desk` (renderer, tier, dpr, merged mesh count, render-loop state) in the console.
