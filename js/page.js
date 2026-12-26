/*
 * page.js: links to a place inside a page, like projects/#tracker. Loaded by
 * every page that render.js builds.
 *
 * The browser would do this by itself, except that a demo is only built when
 * it's about to be seen, and it's taller than the space held for it. So the
 * place is found again each time something above it grows, until the visitor
 * scrolls or clicks for themselves.
 */
(function () {
  "use strict";
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const target = () => (/^#[\w-]+$/.test(location.hash) && document.documentElement.dataset.view === "simple" ? document.getElementById(location.hash.slice(1)) : null);
  let mine = false;

  function aim(behavior) { const t = mine && target(); if (t) t.scrollIntoView({ behavior }); }
  function go(behavior) {
    const t = target();
    if (!t) return;
    // a window that was rolled up opens for its link
    const shut = t.matches(".win.is-shut") ? t : t.querySelector(":scope > .win.is-shut");
    if (shut) shut.querySelector(".win__b").click();
    mine = true;
    aim(behavior);
    if (t.hasAttribute("tabindex")) t.focus({ preventScroll: true });
  }
  for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(e, () => { mine = false; }, { passive: true });
  const again = () => aim("instant");
  document.addEventListener("demo:mounted", again);
  document.addEventListener("scrollend", again);

  window.addEventListener("hashchange", () => go(still.matches ? "instant" : "smooth"));
  // the same link twice: the address doesn't change, but it should still go there
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.hash === location.hash && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) go(still.matches ? "instant" : "smooth");
  });
  if (location.hash) {
    go("instant");
    document.fonts.ready.then(again);
    window.addEventListener("load", () => setTimeout(again));   // after the browser restores its own position
  }
})();
