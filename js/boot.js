/*
 * boot.js
 * -------
 * Owns everything the two views share: the view switch, the section links in
 * the header, number keys, and #/ links. The front page (the quick read) is
 * the default; the room is one click away. It also loads the 3D room, and only
 * when the visitor is actually in it.
 *
 * If the room can't start for any reason (old browser, blocked file, a bug),
 * the visitor lands on the quick read instead of a spinner that never ends.
 */
(function () {
  "use strict";

  const root = document.documentElement;
  const { h } = window.Render;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // One order for the arrows in popups and the number keys. `anchor` is where
  // the section sits in the quick read. Music is an aside: it has a number key
  // and the guitars, but no place in the header or the previous/next order.
  const SECTIONS = [
    { key: "research", label: "Research", anchor: "research" },
    { key: "projects", label: "Projects", anchor: "projects" },
    { key: "about", label: "About", anchor: "about" },
    { key: "skills", label: "Skills", anchor: "skills" },
    { key: "awards", label: "Awards", anchor: "awards" },
    { key: "cv", label: "CV", anchor: "contact" },
    { key: "contact", label: "Contact", anchor: "contact" },
    { key: "music", label: "Music", anchor: "about", aside: true },
  ];

  let desk = null;      // what main.js hands back once the room is running
  let loading = null;
  const pageUrl = () => location.pathname + location.search;

  /* ---------- going places ---------- */
  function scrollToId(id, behavior) {
    const t = document.getElementById(id);
    if (!t) return;
    t.scrollIntoView({ behavior: behavior || (reduce.matches ? "auto" : "smooth") });
    if (t.hasAttribute("tabindex")) t.focus({ preventScroll: true });
  }
  /** "#/research", "#/project/tracker" or a plain "#research" as
   *  { id, project }, or null. The section links in the header are written
   *  plain so that a browser with no JavaScript can still follow them. */
  function readHash(hash) {
    const m = hash.match(/^#\/(project\/)?([\w-]+)$/);
    if (m) return { project: !!m[1], id: m[2] };
    const p = hash.match(/^#([\w-]+)$/);
    return p && SECTIONS.some((s) => s.key === p[1] && !s.aside) ? { project: false, id: p[1] } : null;
  }
  /** Open a #/ link in whichever view is showing. In the room a popup adds one
   *  history entry (see main.js), so nothing here touches the history. */
  function follow(hash, { opener, added, behavior } = {}) {
    const to = readHash(hash);
    if (root.dataset.view === "desk") {
      // The room's own history entries are all "#/": write the plain form
      // that way before anything reads it back.
      if (to && !to.project && !hash.startsWith("#/")) { hash = "#/" + to.id; history.replaceState(null, "", hash); }
      // Still loading: note where to go. loadDesk() follows it when ready.
      if (!desk) { history.replaceState(null, "", hash); return; }
      const ok = to && desk.openRoute(to.project ? "project:" + to.id : to.id, { opener, added });
      if (!ok && hash.startsWith("#/")) history.replaceState(null, "", pageUrl());   // a link to nothing
      return;
    }
    if (!to) return;
    if (to.project) scrollToId("project-" + to.id, behavior);
    else { const s = SECTIONS.find((x) => x.key === to.id); if (s) scrollToId(s.anchor, behavior); }
  }
  // Back, Forward, or an address typed by hand.
  window.addEventListener("hashchange", () => { if (readHash(location.hash)) follow(location.hash, { added: true }); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const hash = a.getAttribute("href");
    if (!readHash(hash)) return;   // "#main", "#top": let the browser do it
    if (root.dataset.view === "desk") { e.preventDefault(); follow(hash, { opener: a }); }
    else if (hash === location.hash) follow(hash);   // same link again: no hashchange, but still scroll
  });

  /* ---------- view switch ---------- */
  const toggle = document.getElementById("view-toggle");
  function setView(v, remember = true) {
    if (desk && v !== "desk") desk.leave();
    root.dataset.view = v;
    toggle.textContent = v === "desk" ? "Front page" : "3D room";
    if (remember) try { sessionStorage.setItem("view", v); } catch (_) {}
    document.querySelector('meta[name="theme-color"]').content = v === "desk" ? "#FFF4E2" : "#38102A";
    if (v === "desk") loadDesk();
  }
  function go(v) {
    // The new view starts at its beginning, not at the last section's link.
    if (location.hash) history.replaceState(null, "", pageUrl());
    setView(v);
    window.scrollTo(0, 0);
  }
  toggle.addEventListener("click", () => go(root.dataset.view === "desk" ? "simple" : "desk"));
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-quick]")) go("simple");
    if (e.target.closest("[data-open-desk]")) go("desk");
  });

  /* ---------- the 3D room ---------- */
  function fallback(err) {
    console.warn("The 3D room couldn't start, showing the quick read.", err);
    clearTimeout(slow);
    desk = null;
    setView("simple", false);   // not remembered: it may work next time
    document.querySelectorAll("#view-toggle, [data-open-desk], [data-desk-only]").forEach((e) => e.remove());
    document.querySelector("#desk")?.remove();
    follow(location.hash);
  }
  let slow = 0;
  function loadDesk() {
    if (loading) { if (desk) desk.enter(); return; }
    // Slow connection or phone: offer a way out instead of only a spinner.
    slow = setTimeout(() => {
      const l = document.querySelector(".d3__loader");
      if (l) l.append(h("button", { type: "button", class: "btn btn--small", "data-open-quick": "" }, "Taking a while? Open the front page"));
    }, 7000);
    // The room's stylesheets come with it (see index.html).
    loading = Promise.all([import("./desk3d/main.js"), window.roomCss()])
      .then(([m]) => m.start({ SECTIONS, fallback }))
      .then((api) => { clearTimeout(slow); desk = api; if (root.dataset.view === "desk") follow(location.hash); })
      .catch(fallback);
  }

  // Number keys jump to a section when nothing else is using the keyboard.
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
    if (e.target.closest && e.target.closest("input, textarea, select")) return;
    const s = SECTIONS[parseInt(e.key, 10) - 1];
    if (s && root.dataset.view === "desk") follow("#/" + s.key);
  });

  setView(root.dataset.view === "simple" ? "simple" : "desk", false);
  if (root.dataset.view === "simple" && location.hash.startsWith("#/")) {
    // Fonts arrive just after load and can push things around, so line the
    // target up again then, unless the visitor has already started scrolling.
    let mine = true;
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => window.addEventListener(t, () => { mine = false; }, { once: true, passive: true }));
    const land = () => { if (mine) follow(location.hash, { behavior: "instant" }); };
    land();
    document.fonts.ready.then(land);
    document.addEventListener("demo:mounted", land);   // a demo on the way down is taller than the space held for it
    window.addEventListener("load", () => setTimeout(land));   // after the browser restores its own scroll position
  }
})();
