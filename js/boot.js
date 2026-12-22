/*
 * boot.js
 * -------
 * Owns everything the two views share: the view switch, the index menu, the
 * "already opened" marks, and #/ links. It also loads the 3D room, and only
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

  // One order for the index menu, the arrows in popups, and the number keys.
  // `anchor` is where the section sits in the quick read.
  const SECTIONS = [
    { key: "about", label: "About", anchor: "about" },
    { key: "research", label: "Research", anchor: "research" },
    { key: "projects", label: "Projects", anchor: "projects" },
    { key: "skills", label: "Skills", anchor: "skills" },
    { key: "awards", label: "Awards & orgs", anchor: "awards" },
    { key: "cv", label: "CV", anchor: "contact" },
    { key: "music", label: "Music", anchor: "about" },
    { key: "contact", label: "Contact", anchor: "contact" },
  ];

  let desk = null;      // what main.js hands back once the room is running
  let loading = null;

  /* ---------- what has been opened this visit ---------- */
  const seen = new Set();
  try { JSON.parse(sessionStorage.getItem("seen") || "[]").forEach((k) => seen.add(k)); } catch (_) {}
  function paintSeen() {
    document.querySelectorAll("[data-section]").forEach((el) => {
      const on = seen.has(el.dataset.section);
      el.classList.toggle("is-seen", on);
      const note = el.querySelector(".seen-note");
      if (note) note.textContent = on ? " (opened)" : "";
    });
  }
  function markSeen(key) {
    seen.add(key);
    try { sessionStorage.setItem("seen", JSON.stringify([...seen])); } catch (_) {}
    paintSeen();
  }

  /* ---------- going places ---------- */
  function scrollToId(id, behavior) {
    const t = document.getElementById(id);
    if (!t) return;
    t.scrollIntoView({ behavior: behavior || (reduce.matches ? "auto" : "smooth") });
    if (t.hasAttribute("tabindex")) t.focus({ preventScroll: true });
  }
  function openSection(key) {
    if (root.dataset.view === "desk") { if (desk) desk.openSection(key); }
    else { const s = SECTIONS.find((x) => x.key === key); if (s) scrollToId(s.anchor); }
  }
  /* #/research or #/project/tracker, in whichever view is showing. */
  function followHash(how) {
    const behavior = how === "auto" ? "instant" : undefined;   // also called with an event
    const m = location.hash.match(/^#\/(project\/)?([\w-]+)$/);
    if (!m) return;
    if (root.dataset.view === "desk") { if (desk) desk.openRoute(m[1] ? "project:" + m[2] : m[2]); return; }
    if (m[1]) scrollToId("project-" + m[2], behavior);
    else { const s = SECTIONS.find((x) => x.key === m[2]); if (s) scrollToId(s.anchor, behavior); }
  }
  window.addEventListener("hashchange", followHash);

  /* ---------- view switch ---------- */
  const toggle = document.getElementById("view-toggle");
  function setView(v, remember = true) {
    if (desk && v !== "desk") desk.leave();
    root.dataset.view = v;
    toggle.replaceChildren(v === "desk" ? "Quick read" : h("span", null, "3D", h("span", { class: "wide-only" }, " room")));
    toggle.setAttribute("aria-label", v === "desk" ? "Switch to the quick read, everything on one page" : "Switch to the 3D room");
    if (remember) try { localStorage.setItem("view", v); } catch (_) {}
    if (v === "desk") loadDesk();
  }
  function go(v) { setView(v); window.scrollTo(0, 0); }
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
    followHash();
  }
  let slow = 0;
  function loadDesk() {
    if (loading) { if (desk) desk.enter(); return; }
    // Slow connection or phone: offer a way out instead of only a spinner.
    slow = setTimeout(() => {
      const l = document.querySelector(".d3__loader");
      if (l) l.append(h("button", { type: "button", class: "btn btn--small", "data-open-quick": "" }, "Taking a while? Open the quick read"));
    }, 7000);
    loading = import(`./desk3d/main.js`)
      .then((m) => m.start({ SECTIONS, markSeen, fallback }))
      .then((api) => { clearTimeout(slow); desk = api; paintSeen(); if (root.dataset.view === "desk") followHash(); })
      .catch(fallback);
  }

  /* ---------- index menu ---------- */
  const btn = document.getElementById("index-btn");
  const menu = document.getElementById("index-menu");
  SECTIONS.forEach((s, i) => {
    const b = h("button", { type: "button", role: "menuitem", class: "index__item", "data-section": s.key },
      h("span", { class: "index__num" }, String(i + 1)), s.label, h("span", { class: "sr-only seen-note" }));
    b.addEventListener("click", () => { closeMenu(); openSection(s.key); });
    menu.append(b);
  });
  function closeMenu() { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) menu.querySelector("button").focus();
  });
  menu.addEventListener("keydown", (e) => {
    const items = [...menu.querySelectorAll("button")];
    const i = items.indexOf(document.activeElement);
    if (e.key === "Escape") { closeMenu(); btn.focus(); }
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest("#index-menu, #index-btn")) closeMenu(); });

  // Number keys jump to a section when nothing else is using the keyboard.
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
    if (e.target.closest && e.target.closest("input, textarea, select")) return;
    const s = SECTIONS[parseInt(e.key, 10) - 1];
    if (s && root.dataset.view === "desk") openSection(s.key);
  });

  setView(root.dataset.view === "simple" ? "simple" : "desk", false);
  paintSeen();
  if (root.dataset.view === "simple" && location.hash.startsWith("#/")) {
    // Fonts and demos settle just after load and push things around, so line
    // the target up again, unless the visitor has already started scrolling.
    let mine = true;
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => window.addEventListener(t, () => { mine = false; }, { once: true, passive: true }));
    [0, 500, 1300].forEach((ms) => setTimeout(() => { if (mine) followHash("auto"); }, ms));
  }
})();
