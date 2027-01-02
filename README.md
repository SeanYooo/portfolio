# Sean Caguiwa portfolio

Plain HTML, CSS, and JavaScript. No framework and no dependencies to install. One script writes the ready-made copy of each page before a release.

The code is MIT. The writing, the résumé and the pictures are not, and two assets aren't mine alone to license. See [CREDITS.md](CREDITS.md#license).

## Edit content
Everything you'd change is in `js/content.js`. To add a project, copy one object in `projects` and edit it. It shows up on `projects/`, in the work list on the front page, and in the laptop's list. A notebook of its own on the desk also needs an entry in `OBJECTS` in `js/desk3d/main.js`.

## Write a post

```
node tools/writing.mjs new "A title"      # makes drafts/a-title.md
node tools/writing.mjs preview            # http://localhost:8000/drafts/, rebuilt as you save
node tools/writing.mjs publish a-title    # moves it to posts/, dated today, and builds the page
node tools/release.mjs --bump             # as before every push
```
Only Node is needed, and nothing to install. `drafts/` is ignored by git, because everything in a public repository is public. That also means a draft exists only on this computer until it's published.

A post is one Markdown file. The lines at the top are `title`, `summary`, `date`, `topic` (research, math, building, learning, opinion or personal), and four you can leave out: `updated`, `note` for a line of credits at the end, `pin: yes` to keep it at the top of the list, and `series: A name` to put it in a folder with the other posts that share that name (first part first, once there are two). Parts go by date; if two share a date, or the order is different, give every part a `part: 1`, `part: 2` and so on. To add a topic, add it to `TOPICS` in `tools/writing.mjs`. To fix a published post, edit it in `posts/` and run `node tools/writing.mjs`.

What you can use in a post:
- `##` and `###` headings, `**bold**`, `*italic*`, `~~struck~~`, lists, `>` quotes, tables, `---`
- links: `[text](https://...)`, or inside the site from the top: `[text](/writing/some-post/)`, `[text](/projects/#tracker)`
- a picture on its own line: `![what it shows](/assets/writing/x.webp "caption")`. The description is required.
- a note in the margin: `like this[^1]`, then `[^1]: the note` on a line of its own
- code between ``` lines, with colors for `lean`, `python`, `js` and `bash`
- math: `$n \ge 4$` in a line, `$$ ... $$` on its own. It's a small part of TeX, turned into MathML, so readers download nothing for it.
- two pictures side by side: `::: pair`, the two picture lines, then `:::`
- a picture or table across the whole page: `::: wide`, the picture, then `:::`
- a side story in a small window: `::: aside calcium.txt`, the text, then `:::`
- a demo or the rerun chart, with something inside for readers without JavaScript: `::: demo erdos1045`, the plain version, then `:::`. Charts: `::: chart redock`.

A link to a page that isn't there, a missing picture, an unused note, a stray `:::` or math it doesn't know stops the build and says where. A link to a spot on a page (the part after `#`) is checked by `tests/check.mjs` instead. Markdown is read by `tools/markdown.mjs`, pages are laid out by `tools/writing.mjs`, and styles are in `css/writing.css`.

The writing window has a folder for each topic in use, so a new topic adds its own. `writing/?topic=math` links straight to one. `js/files.js` does the folders and `js/reader.js` the ruler along the top of a post, whose marks are the post's `##` headings.

## How it looks
Every page is the same desktop, and its parts are in `css/kit.css`: colors, windows, buttons, tabs, icons, lists of facts. Change one there and it changes everywhere.
- One window holds one thing. A title over several windows sits on the desktop; a title for one window sits inside it.
- Typewriter type is for the interface, Inter for titles and short text, Fraunces for the text of a post.
- Filled orange is the one thing to do. An outlined button goes somewhere. An underlined link stays on the site.
- `pane()` in `js/render.js` makes a window. A project's file name comes from its title, or `file` in `js/content.js`.

## The pages
The front page is the introduction: the shallot and the desktop. Every link in the header is a page of its own. `about/`, `research/`, `projects/`, `skills/` and `contact/` are built by `PAGES` in `js/render.js`, laid out by `css/pages.css`, and named in `pages` in `js/content.js`. Each opens with a window that closes back to the desktop, and ends with a line to the next page.
- `tools/writing.mjs` makes the file around each one, with the header and footer from `index.html`. `tools/release.mjs` writes what's inside, so they read without JavaScript.
- To add one: a function in `PAGES`, an entry in `pages`, a link in the header in `index.html`. Then run `node tools/writing.mjs` and `node tools/release.mjs`.
- **About** is `js/profile.js`, and everything on it is `profile.sheet` in `js/content.js`: the photo (`assets/img/sean.webp`, 720x900), the facts, the years and the three small pictures. The chart is `redock`, the real docking scores.
- A project's address is `projects/#tracker` or `research/#rerun`. Addresses from when this was one page (`#research`, `#/project/tracker`) still work: `oldLink` in the head of `index.html` sends them on. `js/page.js` keeps a link on target while the demos load.
- `post` on a project names the piece in `posts/` about it.

## The short address
`launo/` is for saying out loud, in a video for example. It has the grade calculator already open and the links to install the plugin. Its text is `launo` in `js/content.js`, and `tools/writing.mjs` builds it.

## The desktop
The windows under the shallot (`js/desktop.js`, `css/desktop.css`). Their text is in `js/content.js`:
- **A file to open** (like `daddy_als.txt`): copy a block in `desktop.files`. `since` and `prune` are optional.
- **about_me.txt** is `desktop.facts` and the first and last paragraph of `profile.about`. The rest is on the About page. **wrong.log** shows the `corrections` marked `front`. **still_open.txt** is `questions`.
- **work** lists every project. Each project's `row` in `content.js` is its line: what it is, my role, where it stands.
- **lately.log** shows the newest four lines of `js/lately.js`. Add one with `node tools/writing.mjs log "What happened"`.
- **The weekly 5x5**: save the chart as a picture, then

```
node tools/writing.mjs chart ~/Downloads/chart.png "One line about the week"
node tools/release.mjs --bump
```
The first one adds a `5x5.bmp` window and a page at `music/`. After that the newest shows in the window and the page keeps them all. The list is `js/charts.js`.

**Things I had wrong** (`corrections/`) and **Still open** (`still-open/`) are lists in `js/content.js`, newest first. Run `node tools/writing.mjs` after changing them.

## Two views, one source
- **The pages** (default): built by `js/render.js` and styled in `css/front.css`, `css/desktop.css` and `css/pages.css`. They never download three.js or the room's stylesheets, and load a demo's code only when it is about to be seen or opened. The shallot and the seven wells are plain Canvas 2D (`js/peel.js`).
- **3D room**: `js/desk3d/`, one click away. Objects open popups. `?view=room` links straight to it.
- `js/boot.js` switches between them, and handles number keys (1 to 8) and the header inside the room, where its links open popups. If the room can't start (no WebGL, blocked file, crash, lost graphics context) it shows the front page, or the page the link was for.

Links like `#/projects` or `#/project/quakescape` open a popup in the room and lead to the page everywhere else.

The short version of a project, its write-up, the docking chart, the reported-against-rerun chart (`redock` in `js/content.js`), the poster, a screenshot and the awards are built once in `js/render.js` and used by both views.

A project's `kind` in `js/content.js` decides where it lands: `software` on `projects/` and in the laptop, `research` on `research/`, `research-code` as the follow-up at the end of `research/` (and under the study in the room's lab page).

## Demos
Each one is a small module in `js/demos/` that exports `mount(host, tools)`. The list is in `DEMOS` in `js/render.js`.
- `route.js`: Dijkstra with smoke and crowd penalties, on a made-up map. New for this site; the 2024 QuakEscape code only estimates an evacuation time.
- `booth.js` and `flowers.js`: the photo strip compositor, with the booth's illustrated test guests.
- `grade.js`: runs `tracker-core.js`, an unchanged copy of `core.js` from Launo (the repository is still called student-tracker). Copy it again when the plugin changes.
- `shallot.js`: the eight assay values from the manuscript's Table 18 (`assay` in `js/content.js`, which the peel uses too).
- `strings.js`: the guitar and bass on the desktop. It has the plucked-string sound the room's guitar uses too.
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

**Before every push**, with Google Chrome installed (or `CHROME_BIN` set):

```
node tools/release.mjs --bump
```
It builds the posts, writes what's inside `index.html` and the pages in the header, and raises the `?v=` number on every file, so browsers fetch the new ones. The import map in the head passes the number on to the modules. If you add a module file, add it to the list in that script.

## Test
```
node tests/check.mjs     # a second, Node only; also runs on GitHub
node tests/front.mjs     # the shallot and the wells in real Chrome: peeling, keyboard, fonts, print, layout shift
node tests/writing.mjs   # posts, corrections and the strings: sizes, contrast, keyboard, no JavaScript
node tests/desktop.mjs   # the desktop: windows, files, dragging, keyboard, phones, no JavaScript
node tests/pages.mjs     # every page in the header: sizes, contrast, links, old addresses, the portrait, no JavaScript
node tests/links.mjs     # the demos, the 3D room and its popups, no-WebGL fallback
```
Four of them come in parts you can run side by side: `tests/pages.mjs looks`, `goes` and `lands`, `tests/writing.mjs pages` and `parts`, `tests/links.mjs links` and `room`, `tests/front.mjs layout` and `motion`.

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

Fonts: `inter-latin-wght.woff2` and `fraunces-latin-wght.woff2` are Latin-only,
so a few characters the site uses are not in them. `inter-ext.woff2` and
`fraunces-ext.woff2` hold just those characters, and `unicode-range` in
`css/base.css` means they are fetched only when a page uses one. To rebuild
either, ask Google Fonts for exactly the characters you need, which does the
subsetting server side:

    https://fonts.googleapis.com/css2?family=Inter:wght@100..900&text=%C5%91%CE%94...

and save the woff2 that the returned stylesheet points at. If you add a
character to the copy, `node tests/front.mjs motion` says whether the fonts
cover it.

Testing tip: add `?q=high`, `?q=mid`, or `?q=low` to the URL to force a quality tier.

## Performance notes
- Quality tiers (high / mid / low) are picked from the GPU the browser reports, memory and pointer type. While running, resolution scales down (and back up) with frame time, then the tier drops if needed. `?q=` turns all of this off.
- Shadows are redrawn only when something moves under the visitor's hand, or at 10 to 30 Hz for idle sway. Behind an open popup the desk stops rendering once the camera settles. Low tier caps idle frames at 30 fps.
- The petri dish is plain transparent glass on every tier. Real refraction would draw the whole scene a second time.
- Add `?debug` to get `window.__desk` (renderer, tier, dpr, merged mesh count, render-loop state) in the console.
