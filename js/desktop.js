/*
 * desktop.js: the desktop under the shallot. Who I am, as windows and files.
 * The text comes from content.js, posts.js and charts.js.
 *
 * The windows sit in a normal CSS grid, so they never cover each other or run
 * off the page. Dragging only shifts one from its place, and is never needed.
 * Files are in the page from the start and marked closed, so they can still be
 * read without JavaScript and on paper (css/desktop.css opens them there).
 *
 * An ordinary script, so it also runs when index.html is opened from disk.
 */
(function () {
  "use strict";
  const C = window.CONTENT, D = C.desktop;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const small = window.matchMedia("(max-width: 699px)");
  const roomy = window.matchMedia("(min-width: 1100px) and (pointer: fine)");
  const slug = (name) => "win-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  /* ---------- four colors ----------
   * Old screens faked shades by mixing dots. This does the same with the
   * shallot's four colors and an 8 by 8 pattern. */
  const TONES = [[56, 16, 42], [181, 89, 47], [237, 169, 189], [255, 246, 243]];
  const GRID = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
  function dither(g, w, h, gain = 1) {
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 100) { d[i + 3] = 0; continue; }
      const light = (d[i] * 0.35 + d[i + 1] * 0.5 + d[i + 2] * 0.15) / 255;
      const c = TONES[Math.max(0, Math.min(3, Math.floor(((light - 0.5) * gain + 0.5) * 3.15 + (GRID[(y & 7) * 8 + (x & 7)] + 0.5) / 64 - 0.08)))];
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }

  function build({ h, whenNear, pane, at, placeOf }) {
    let top = 1, desk, inFront = null;

    /* ---------- a window ----------
     * `file` windows start closed and have a Close button. The rest are always
     * there and roll up into their title bar. */
    function win(name, { cls, file, title }, ...body) {
      const w = pane(name, { id: slug(name), cls: (cls || "") + (file ? " win--file is-closed" : ""), title: title || "h3", close: file }, ...body);
      const bar = w.firstChild, btn = bar.firstChild;
      const front = () => {
        if (inFront === w) return;
        desk.querySelectorAll(".win.is-on").forEach((x) => x.classList.remove("is-on"));
        inFront = w; w.classList.add("is-on"); w.style.zIndex = ++top;
      };
      w.addEventListener("pointerdown", front); w.addEventListener("focusin", front);
      drag(w, bar);
      // On a phone the longest two start rolled up.
      if (small.matches && /strings|wrong/.test(cls || "")) { w.classList.add("is-shut"); btn.setAttribute("aria-expanded", "false"); }
      return w;
    }

    function drag(w, bar) {
      let from = null, x = 0, y = 0;
      bar.addEventListener("pointerdown", (e) => {
        if (e.button || !roomy.matches || e.target.closest("button")) return;
        const r = w.getBoundingClientRect(), d = desk.getBoundingClientRect();
        // at least 90px of the bar stays on the desktop
        from = { x: e.clientX - x, y: e.clientY - y, l: d.left - r.right + x + 90, r: d.right - r.left + x - 90, t: d.top - r.top + y, b: d.bottom - r.top + y - 40 };
        bar.setPointerCapture(e.pointerId);
      });
      bar.addEventListener("pointermove", (e) => {
        if (!from) return;
        x = Math.min(from.r, Math.max(from.l, e.clientX - from.x)); y = Math.min(from.b, Math.max(from.t, e.clientY - from.y));
        w.style.translate = `${Math.round(x)}px ${Math.round(y)}px`; desk.classList.add("is-moved");
      });
      for (const t of ["pointerup", "pointercancel"]) bar.addEventListener(t, () => { from = null; });
      w.home = () => { x = y = 0; w.style.translate = ""; };
    }

    /* ---------- pictures ---------- */
    /* The hero's shallot in four colors. It copies the canvas each time that
     * one draws, so a peeled shallot up there is a peeled one down here. */
    function bulb() {
      const c = h("canvas", { class: "dtop__bulb", width: 96, height: 104, "aria-hidden": "true" });
      let near = false, due = false;
      const copy = () => {
        const s = document.querySelector(".peel__canvas"); due = true;
        if (!near || !s || !s.clientWidth) return;
        due = false;
        const r = s.width / s.clientWidth, H = Math.min(s.clientHeight * 0.68, s.clientWidth * 0.86) * r, sh = H * 1.24, sw = sh * (96 / 104);
        const g = c.getContext("2d", { willReadFrequently: true });
        g.clearRect(0, 0, 96, 104); g.drawImage(s, s.width / 2 - sw / 2, s.height * 0.48 - H * 0.58, sw, sh, 0, 0, 96, 104);
        dither(g, 96, 104);
      };
      new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && due) copy(); }, { rootMargin: "200px" }).observe(c);
      requestAnimationFrame(() => { const s = document.querySelector(".peel__canvas"); if (s) { s.onpaint = copy; copy(); } });
      return c;
    }
    /* A real picture under a dithered copy of itself. Pointing at it, or on a
     * touch screen just reaching it, clears the dots. */
    function picture(p) {
      const img = h("img", { src: p.src, alt: p.alt, loading: "lazy", width: 160, height: 120, style: "object-position:" + p.at });
      const link = h("a", { href: at(p.href || placeOf(C.projects.find((x) => x.id === p.project))) }, h("span", { class: "pic" }, img), p.label);
      const cover = () => {
        const W = p.fine ? 160 : 80, H = W * 0.75, c = h("canvas", { width: W, height: H, "aria-hidden": "true" }), g = c.getContext("2d", { willReadFrequently: true });
        const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, hh = img.naturalHeight * k, [ax, ay] = p.at.split(" ").map((v) => parseFloat(v) / 100);
        g.drawImage(img, (W - w) * ax, (H - hh) * ay, w, hh); dither(g, W, H, p.fine ? 1.2 : 1); img.after(c);
        if (matchMedia("(hover: none)").matches) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => link.classList.add("is-clear"), 500); } }, { threshold: 1 }).observe(c);
      };
      img.addEventListener("load", cover, { once: true });
      return h("li", null, link);
    }

    /* ---------- what's in the windows ---------- */
    const strings = h("div", { class: "strings__host" });
    whenNear(strings, () => import("./demos/strings.js").then((m) => m.mount(strings, { h, says: D.strings, still: still.matches })).catch(() => strings.closest(".win").remove()));

    const chart = (window.CHARTS || [])[0], all = (href, text) => h("p", { class: "win__all" }, h("a", { href }, text));
    const about = win("about_me.txt", { cls: "win--about is-on", title: "p" },
        h("h2", { id: "about-title", class: "win__title" }, D.title),
        h("div", { class: "dtop__me" }, bulb(), h("dl", { class: "facts2" }, D.facts.map(([k, v]) => h("div", null, h("dt", null, k), h("dd", null, v))))),
        [C.profile.about[0], C.profile.about.at(-1)].map((t) => h("p", null, t)), all("about/", "Open my profile"));
    const lately = (window.LATELY || []).slice(0, 4), when = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
    const side = [
      window.POSTS && window.POSTS.length ? win("writing", { cls: "win--writing" },
        h("ul", { class: "dtop__posts" }, window.POSTS.slice(0, 3).map((p, k) => h("li", null, h("h4", null, h("a", { href: `writing/${p.slug}/` }, p.title)), k ? null : h("p", null, p.summary)))),
        all("writing/", "Everything I've written")) : null,
    ].filter(Boolean);
    // Everything I've made, at a glance: the quick way in for anyone in a hurry.
    const work = win("work", { cls: "win--work" },
        h("div", { class: "row row--head", "aria-hidden": "true" }, ["Name", "What it is", "My role", "Where it stands", "When"].map((t) => h("span", null, t))),
        h("ul", null, [...C.projects].sort((a, b) => (a.small ? 1 : 0) - (b.small ? 1 : 0)).map((p) => h("li", null, h("a", { class: "row", href: at(placeOf(p)) },
          h("strong", null, p.kind === "software" ? p.title : p.kind === "research" ? "The shallot study" : "The rerun"), h("span", null, p.row.what), h("span", null, p.row.role), h("span", null, p.row.status), h("span", null, p.when.match(/20\d\d/g).pop()))))));
    const rest = [
      win("strings.exe", { cls: "win--strings" }, strings),
      lately.length ? win("lately.log", { cls: "win--lately" }, h("ol", { class: "dtop__lately" }, lately.map((x) => h("li", null, h("time", { datetime: x.date }, when(x.date)), h("span", null, x.text))))) : null,
      win("wrong.log", { cls: "win--wrong" },
        h("p", null, "Things I had wrong, and what they turned out to be."),
        h("ol", { class: "dtop__log" }, C.corrections.items.filter((c) => c.front).map((c) => h("li", null,
          h("span", { class: "sr-only" }, "I had: "), h("del", null, c.had), h("strong", null, c.is)))),
        all("corrections/", `All ${C.corrections.items.length}, and how I found out`)),
      win("pictures", { cls: "win--pictures" }, h("ul", { class: "dtop__pics" }, D.pictures.map(picture))),
      chart ? win("5x5.bmp", { cls: "win--chart" },
        h("img", { src: chart.src, alt: `My 5 by 5 music chart, ${chart.day}.`, width: chart.width, height: chart.height, loading: "lazy" }),
        h("div", null, h("p", null, h("strong", null, chart.day)), h("p", null, chart.note), all("music/", "Every week so far"))) : null,
      win("say_hi.txt", { cls: "win--hi" }, h("p", null, C.pages.contact.line), h("p", { class: "win__go" }, h("a", { class: "btn btn--sun", href: "mailto:" + C.contact.email }, "Email me"), h("a", { class: "btn btn2", href: at("contact/") }, "Contact"))),
    ].filter(Boolean);

    /* ---------- files ---------- */
    function prune(f, body) {   // one joke, and it uses the same marks as wrong.log
      const b = h("button", { type: "button", class: "btn btn2" }, "Prune it"), out = h("p", { "aria-live": "polite" });
      b.addEventListener("click", () => {
        const cut = body.classList.toggle("is-cut");
        body.replaceChildren(...f.text.map((t) => h("p", null, cut ? h("del", null, t) : t)));
        out.replaceChildren(...(cut ? [h("strong", null, f.prune)] : [])); b.textContent = cut ? "Put it back" : "Prune it";
      });
      return [out, b];
    }
    const files = [
      ...D.files.map((f) => {
        const body = h("div", null, f.text.map((t) => h("p", null, t)));
        return win(f.name, { file: true }, f.since ? h("p", { class: "win__since" }, "Since " + f.since) : null, body, f.prune ? prune(f, body) : null);
      }),
      win("still_open.txt", { file: true }, h("ul", { class: "dtop__open" }, C.questions.items.map((q) => h("li", null, q.q))), all("still-open/", "What I know so far")),
    ];
    const paper = () => h("i", { class: "icon icon--file", "aria-hidden": "true" });
    const icons = files.map((w) => {
      const name = w.querySelector(".win__name").textContent;
      const b = h("button", { type: "button", "aria-expanded": "false", "aria-controls": w.id }, paper(), name);
      const set = (open) => { w.classList.toggle("is-closed", !open); b.setAttribute("aria-expanded", String(open)); };
      const shut = () => { set(false); w.home(); b.focus({ preventScroll: true }); };
      b.addEventListener("click", () => { if (!w.classList.contains("is-closed")) { shut(); return; } set(true); w.focus({ preventScroll: true }); w.scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" }); });
      w.querySelector(".win__b").addEventListener("click", shut);
      w.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); shut(); } });
      return h("li", null, b);
    });
    const tidy = h("button", { type: "button", class: "btn btn2 dtop__tidy" }, "Tidy up");
    const home = () => { [about, ...side, work, ...rest, ...files].forEach((w) => w.home()); desk.classList.remove("is-moved"); };
    // a new width is a new layout, and an old position could be off its edge
    let wide = window.innerWidth;
    window.addEventListener("resize", () => { if (window.innerWidth !== wide) { wide = window.innerWidth; home(); } });
    tidy.addEventListener("click", () => { home(); desk.querySelector(".dtop__icons button").focus({ preventScroll: true }); });

    desk = h("section", { id: "desktop", class: "dtop", "aria-labelledby": "about-title", tabindex: "-1" },
      h("div", { class: "dtop__grid" }, about,
        h("div", { class: "dtop__side" },
          h("div", { class: "dtop__shelf" },
            h("ul", { class: "dtop__icons", "aria-label": "Files" }, icons,
              h("li", null, h("button", { type: "button", "data-open-desk": "" }, h("i", { class: "icon icon--room", "aria-hidden": "true" }), "my_desk (3D)"))),
            tidy),
          h("div", { class: "dtop__files" }, files), side),
        work, rest));
    return desk;
  }

  window.Desktop = { build, dither };
})();
