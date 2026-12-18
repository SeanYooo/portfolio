# PLAN.md

> **Changed 2026-12-18:** the flat SVG desk was replaced with a real-time 3D desk built in Three.js (Sean's call after comparing with other 3D portfolios). The object list below was updated in the build; see `js/desk3d/main.js` for the current mapping. Simple view, content.js, and the accessibility rules are unchanged.

## 1. Desk objects and what they open

| Object | Where | Opens |
|---|---|---|
| MacBook | center of desk | **Projects**: PHOTOSYNTHESIS, QuakEscape, student tracker. Keyboard clicks play when it opens. |
| iPad | left of laptop, on a stand | **Research**: the quercetin study |
| Guitar | leaning on the right side of the desk | **About me + music**. Plays a chord on click. |
| Photo strip | pinned on the wall | **PHOTOSYNTHESIS** directly, with link to the live booth |
| Printed CV | paper on the desk, front left | **Downloads the CV PDF** |
| Phone | front right of desk | **Contact**: email, LinkedIn, GitHub |
| Cork board / sticky notes | wall, beside window | **Awards, orgs, skills** |

Decor only (not clickable): window with sunlight, lamp, mug, small plant, cable.

That covers every section in CONTENT.md. Every object shows a label on hover and keyboard focus, and labels are always visible on touch screens.

## 2. Layout

**Always visible top bar (both views):** name on the left. On the right: `Simple view` / `Desk view` toggle, `Download CV`, `Email me`, mute button. This keeps the two goals (email, CV) one click away from anywhere.

**Desktop (wider than ~900px):**
```
+-----------------------------------------------------------+
| Sean Caguiwa          [Simple view] [CV] [Email] [Sound]  |
+-----------------------------------------------------------+
|  [window + sun rays]      [cork board]   [photo strip]    |
|                                                           |
|      lamp                                                 |
|   [iPad]     [ MacBook ]        mug     [guitar leaning]  |
|  [CV paper]                     [phone]                   |
|===================== desk edge ===========================|
+-----------------------------------------------------------+
```
The scene fills the window at 16:9 and is split into 3 layers (wall, desk, front objects). Each layer moves a few pixels with the mouse, the back layer less than the front. That difference is what makes it feel 3D.

Clicking an object opens a panel (a `<dialog>`) on the right side over the scene. Esc or the close button closes it and returns focus to the object.

**Mobile (narrower than ~900px):**
- The scene is cropped closer to the desk so objects are big enough to tap (at least 44px).
- No parallax (no mouse).
- Labels always shown.
- Panels open as a full-height sheet sliding up from the bottom.
- If the scene still feels cramped on small phones during testing, Simple view becomes the default below ~480px. I'll decide this when we test.

**Simple view:** a normal scrolling page: hero with name and one-line intro, About, Projects, Research, Skills, Awards and orgs, Contact. This is built first (Phase 3.1) and is what search engines and screen readers get.

## 3. Visual direction

**Art style:** flat vector illustration with soft gradients, in the spirit of your 4th reference (sunlit room). Drawn by me as inline SVG, so it's original, sharp at every size, and small. Long diagonal light shapes coming from the window give the golden-hour feel.

**Colors:**
| Role | Color | Hex |
|---|---|---|
| Background / paper | cream | `#FFF4E2` |
| Sunlight | warm amber | `#F6B655` |
| Wood / desk | honey brown | `#C9864A` |
| Shadows | dusty plum (cool shadows make the warm light pop, like ref 4) | `#5E4A63` |
| Text | dark coffee | `#2E2018` |
| Accent (buttons, links, focus ring) | poppy red, from your watercolor ref | `#C2352B` |

I'll check text/background contrast against WCAG AA before using them.

**Fonts (free, open license, self-hosted for speed):**
- Headings: **Fraunces** (soft, warm serif)
- Body and UI: **Inter** (clean, very readable)
- Handwritten bits on sticky notes and labels: **Caveat**, used sparingly

**Sound:**
- Guitar chord: generated in the browser with the Web Audio API using the Karplus-Strong plucked-string algorithm. No audio file needed, no licensing issues, and it's a good thing to explain in an interview.
- Keyboard clicks: also generated with Web Audio (short filtered noise bursts with a low "thock"). I'll tune it toward a creamy, muted sound. If it sounds fake, the fallback is a CC0 recording from a free sound library, listed in CREDITS.md.
- Sounds only on click. Mute button always visible, and the choice is remembered.

**Motion:** parallax shift of a few pixels, gentle hover lift on objects, panel slide. With `prefers-reduced-motion`, parallax and slides turn off and panels just appear.

## 4. File structure

```
portfolio/
├── index.html          # page shell: top bar, simple view sections, desk scene, dialog
├── css/
│   ├── base.css        # colors, fonts, simple view layout, top bar
│   └── desk.css        # scene layers, objects, panels, mobile rules
├── js/
│   ├── content.js      # ALL your text and links. The only file you edit to add a project.
│   ├── render.js       # turns content.js into HTML for simple view and panels
│   ├── desk.js         # parallax, object clicks, dialog open/close, view toggle
│   └── sound.js        # Web Audio guitar chord and keyboard clicks, mute state
├── assets/
│   ├── fonts/          # woff2 files
│   ├── img/            # project screenshots
│   └── Caguiwa_CV.pdf  # cleaned CV (TODO)
├── CONTENT.md
├── PLAN.md
├── CREDITS.md          # fonts, any sound or image sources and their licenses
└── README.md           # how to run locally and deploy
```

**Why `content.js` and not `content.json`:** a JSON file has to be loaded with `fetch()`, which browsers block when you open `index.html` straight from your disk. A `.js` file that sets one global object works both locally and on GitHub Pages, with no build step.

**Trade-off to know:** since content is rendered by JavaScript, a visitor with JS disabled sees nothing. I'll add a `<noscript>` block with your email, LinkedIn, and CV link so they're never stuck.

## 5. Build steps

No build tools. Plain files.

- **Phase 3.1:** `index.html`, `base.css`, `content.js`, `render.js`. Complete simple page with all content and the top bar. You check it in your browser.
- **Phase 3.2:** SVG desk scene, `desk.css`, `desk.js`: layers, parallax, clickable objects, dialogs, view toggle, keyboard and mobile support, reduced motion. You check.
- **Phase 3.3:** `sound.js`, hover animations, sunlight details. You check.

**Running locally:** open `index.html`, or run `python3 -m http.server` in the folder and go to `localhost:8000`.

**Deploying (only after you say go):** push to a GitHub repo and turn on GitHub Pages. If the repo is named `seanyooo.github.io`, the site lives at `https://seanyooo.github.io/`. I'll ask before any commit, push, or deploy.

## 6. Open TODOs before launch
- Cleaned, updated CV PDF (no phone or address; add Java, SQL, GDG)
- QuakEscape stack and confirm the award wording
- Tracker language
- Assay name for the 92.78% result; decide on the p-value line
- "About 1,000 students" and "QATAME" (left off until confirmed)
- "What was hard" for PHOTOSYNTHESIS and the research
- Screenshots of PHOTOSYNTHESIS
- Confirm GitHub username `seanyooo`


## Changed 2026-12-18 (redesign)
Popups are now a centered window over the desk (not a sidebar), with a different look per object. Added post-processing (ambient occlusion, color grade, bloom) with quality tiers, camera focus on inspect, index menu, deep links, number keys, synthesized sound (off by default), hidden details (lamp, mug, plant, pencils, QuakEscape tremor, photobooth flash), and a chip row + bottom sheet on phones.
