# Sean Caguiwa portfolio

Plain HTML, CSS, and JavaScript. No build step.

## Edit content
Everything you'd change is in `js/content.js`. To add a project, copy one object in `projects` and edit it.

## Two views, one source
- **3D room** (default): `js/desk3d/`. Objects open popups.
- **Quick read**: everything on one page, built by `js/render.js`. It never downloads three.js. Link straight to it with `?view=quick`, for example in an application form.
- `js/boot.js` switches between them. If the room can't start (no WebGL, blocked file, crash, lost graphics context) it shows the quick read.

Links like `#/projects` or `#/project/quakescape` work in both views.

## Demos
Each one is a small module in `js/demos/` that exports `mount(host, tools)`. The list is in `DEMOS` in `js/render.js`.
- `route.js`: Dijkstra with smoke and crowd penalties. A rebuild with a made-up map, not the 2024 code.
- `booth.js` and `flowers.js`: the photo strip compositor, with the booth's illustrated test guests.
- `grade.js`: runs `tracker-core.js`, an unchanged copy of the Student Tracker's `core.js`. Copy it again when the plugin changes.
- `shallot.js`: the eight assay values from the manuscript's Table 18.

The route and booth demos send `demo:route` and `demo:booth` events, and the room redraws its corkboard and photo strip from them.

## Run locally
Browsers block modules on pages opened straight from disk, so serve the folder:

```
python3 -m http.server 8000
```
then go to http://localhost:8000. Opening `index.html` directly still shows the quick read, without the demos.

## Deploy (GitHub Pages)
Pages serves the `master` branch. When you change a demo, bump `VERSION` in `js/render.js` so browsers fetch the new file.

If you change how the room looks, retake `assets/img/room.webp` (quick read) and `assets/img/og.jpg` (link previews, 1200x630).

## How the 3D desk is organized
- `js/desk3d/main.js`: quality tiers, renderer + post-processing (GTAO, color grade, bloom), lights, clicking (raycasting), camera focus, popup, X-ray, keyboard mirror
- `js/desk3d/perf.js`: GPU detection for the starting quality tier, and static mesh merging (parts of an object that never move relative to each other and share a material are baked into one mesh; which parts move is found by running each object's animations once)
- `js/desk3d/inspect.js`: builds each object's popup (laptop window, notebook spread, photo lightbox, tablet, index cards, frame, CV page, phone, journal)
- `js/desk3d/audio.js`: synthesized sounds (off by default)
- `css/inspect.css`: the centered popup and its skins
- `js/desk3d/models.js`: every object, built from rounded plates (`plateGeo`), lathes, extrusions, bent paper sheets (`paperSheet`) and shaped leaves (`leafGeo`)
- `js/desk3d/textures.js`: canvas-drawn textures and normal/roughness maps: wood (boards, cathedral grain, wear), oak floor, plaster, linen/felt/bookcloth/canvas weaves, brushed/cast/aged metal, glazed and terracotta ceramics, cork, leather, page edges, and the painted view out of the window. A reference list is at the bottom of the file

Testing tip: add `?q=high`, `?q=mid`, or `?q=low` to the URL to force a quality tier. Number keys jump to sections.
- `js/vendor/three.bundle.min.js`: three.js, bundled once with esbuild so the site needs no build step

## Performance notes
- Quality tiers (high / mid / low) are picked from the GPU the browser reports, memory and pointer type. While running, resolution scales down (and back up) with frame time, then the tier drops if needed. `?q=` turns all of this off.
- Shadows are redrawn only when something moves under the visitor's hand, or at 10 to 30 Hz for idle sway. Behind an open popup the desk stops rendering once the camera settles. Low tier caps idle frames at 30 fps.
- Refracting glass (transmission) is high tier only; below that the glass is plain transparent, which saves a whole extra scene pass.
- Add `?debug` to get `window.__desk` (renderer, tier, dpr, merged mesh count, render-loop state) in the console.
