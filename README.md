# Sean Caguiwa portfolio

Plain HTML, CSS, and JavaScript. No build step.

## Edit content
Everything you'd change is in `js/content.js`. To add a project, copy one object in `projects` and edit it.

## Run locally
The 3D desk is an ES module, and browsers block modules on pages opened straight from disk (`file://`). Opening `index.html` directly still works, but only shows Simple view. To see the desk, serve the folder:

```
python3 -m http.server 8000
```
then go to http://localhost:8000

## Deploy (GitHub Pages)
Push this folder to a repo, then Settings → Pages → Deploy from branch → `main` / root.

## How the 3D desk is organized
- `js/desk3d/main.js`: quality tiers, renderer + post-processing (GTAO, color grade, bloom), lights, clicking (raycasting), camera focus, popup, index menu, deep links, keyboard support
- `js/desk3d/perf.js`: GPU detection for the starting quality tier, and static mesh merging (parts of an object that never move relative to each other and share a material are baked into one mesh; which parts move is found by running each object's animations once)
- `js/desk3d/inspect.js`: builds each object's popup (laptop window, notebook spread, photo lightbox, tablet, index cards, frame, CV page, phone, journal)
- `js/desk3d/audio.js`: synthesized sounds (off by default)
- `css/inspect.css`: the centered popup and its skins
- `js/desk3d/models.js`: every object, built from rounded plates (`plateGeo`), lathes, extrusions, bent paper sheets (`paperSheet`) and shaped leaves (`leafGeo`)
- `js/desk3d/textures.js`: canvas-drawn textures and normal/roughness maps: wood (boards, cathedral grain, wear), oak floor, plaster, linen/felt/bookcloth/canvas weaves, brushed/cast/aged metal, glazed and terracotta ceramics, cork, leather, page edges, and the painted view out of the window. A reference list is at the bottom of the file

Testing tip: add `?q=high`, `?q=mid`, or `?q=low` to the URL to force a quality tier. Deep links like `#/projects` or `#/project/quakescape` open a popup directly. Keys 1 to 7 jump to sections.
- `js/vendor/three.bundle.min.js`: three.js, bundled once with esbuild so the site needs no build step

## Performance notes
- Quality tiers (high / mid / low) are picked from the GPU the browser reports, memory and pointer type. While running, resolution scales down (and back up) with frame time, then the tier drops if needed. `?q=` turns all of this off.
- Shadows are redrawn only when something moves under the visitor's hand, or at 10 to 30 Hz for idle sway. Behind an open popup the desk stops rendering once the camera settles. Low tier caps idle frames at 30 fps.
- Refracting glass (transmission) is high tier only; below that the glass is plain transparent, which saves a whole extra scene pass.
- Add `?debug` to get `window.__desk` (renderer, tier, dpr, merged mesh count, render-loop state) in the console.
