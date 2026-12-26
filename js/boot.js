/*
 * boot.js
 * -------
 * Only on index.html, which holds the two views: the front page, which is the
 * default, and the 3D room, one click away. Owns the switch between them,
 * number keys, #/ links, and what the header does inside the room. It also loads the 3D room, and only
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

  // One order for the arrows in popups and the number keys. Music is an aside: it has a number key
  // and the guitars, but no place in the header or the previous/next order.
  const SECTIONS = [
    { key: "research", label: "Research" },
    { key: "projects", label: "Projects" },
    { key: "about", label: "About" },
    { key: "skills", label: "Skills" },
    { key: "awards", label: "Awards" },
    { key: "cv", label: "CV" },
    { key: "contact", label: "Contact" },
    { key: "music", label: "Music", aside: true },
  ];

  let desk = null;      // what main.js hands back once the room is running
  let loading = null;
  const pageUrl = () => location.pathname + location.search;

  /* ---------- going places ----------
   * The room opens its popups at "#/research" and "#/project/tracker". Outside
   * the room those same addresses, and the ones from when this site was one
   * long page, lead to pages (window.oldLink, in index.html's head). */
  /** "#/research" or "#/project/tracker" as { id, project }, or null. */
  function readHash(hash) {
    const m = hash.match(/^#\/(project\/)?([\w-]+)$/);
    if (m) return { project: !!m[1], id: m[2] };
    const p = hash.match(/^#([\w-]+)$/);
    return p && SECTIONS.some((s) => s.key === p[1] && !s.aside) ? { project: false, id: p[1] } : null;
  }
  /** Open a #/ link in whichever view is showing. In the room a popup adds one
   *  history entry (see main.js), so nothing here touches the history. */
  function follow(hash, { opener, added } = {}) {
    const to = readHash(hash);
    if (root.dataset.view !== "desk") { const page = window.oldLink(hash); if (page) location.replace(page); return; }
    // The room's own history entries are all "#/": write the plain form
    // that way before anything reads it back.
    if (to && !to.project && !hash.startsWith("#/")) { hash = "#/" + to.id; history.replaceState(null, "", hash); }
    // Still loading: note where to go. loadDesk() follows it when ready.
    if (!desk) { history.replaceState(null, "", hash); return; }
    const ok = to && desk.openRoute(to.project ? "project:" + to.id : to.id, { opener, added });
    if (!ok && hash.startsWith("#/")) history.replaceState(null, "", pageUrl());   // a link to nothing
  }
  // Back, Forward, or an address typed by hand.
  window.addEventListener("hashchange", () => { if (root.dataset.view !== "desk" || readHash(location.hash)) follow(location.hash, { added: true }); });
  // In the room the header opens popups. Everywhere else its links are pages.
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[data-room], a[href^="#/"]');
    if (!a || root.dataset.view !== "desk" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const hash = a.dataset.room ? "#/" + a.dataset.room : a.getAttribute("href");
    if (readHash(hash)) { e.preventDefault(); follow(hash, { opener: a }); }
  });

  /* ---------- view switch ---------- */
  const toggle = document.getElementById("view-toggle");
  function setView(v, remember = true) {
    if (desk && v !== "desk") desk.leave();
    root.dataset.view = v;
    toggle.textContent = v === "desk" ? "Front page" : "3D room";
    if (remember) try { sessionStorage.setItem("view", v); } catch (_) {}
    document.querySelector('meta[name="theme-color"]').content = "#38102A";
    if (v === "desk") loadDesk();
  }
  function go(v) {
    // The new view starts at its beginning, not at the last section's link.
    // ?view= goes too, or a reload would undo the switch.
    const search = location.search.replace(/([?&])view=(quick|room)&?/, "$1").replace(/[?&]$/, "");
    if (location.hash || search !== location.search) history.replaceState(null, "", location.pathname + search);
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
})();
