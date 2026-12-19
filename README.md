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
- `js/desk3d/inspect.js`: builds each object's popup (laptop window, notebook spread, photo lightbox, tablet, index cards, frame, CV page, phone, journal)
- `js/desk3d/audio.js`: synthesized sounds (off by default)
- `css/inspect.css`: the centered popup and its skins
- `js/desk3d/models.js`: every object, built from rounded plates (`plateGeo`), lathes, extrusions, bent paper sheets (`paperSheet`) and shaped leaves (`leafGeo`)
- `js/desk3d/textures.js`: canvas-drawn textures and normal/roughness maps: wood (boards, cathedral grain, wear), oak floor, plaster, linen/felt/bookcloth/canvas weaves, brushed/cast/aged metal, glazed and terracotta ceramics, cork, leather, page edges, and the painted view out of the window. A reference list is at the bottom of the file

Testing tip: add `?q=high`, `?q=mid`, or `?q=low` to the URL to force a quality tier. Deep links like `#/projects` or `#/project/quakescape` open a popup directly. Keys 1 to 7 jump to sections.
- `js/vendor/three.bundle.min.js`: three.js, bundled once with esbuild so the site needs no build step
