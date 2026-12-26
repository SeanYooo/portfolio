/*
 * article.js: only on posts that use a ::: block. Swaps the plain version
 * inside the block for the demo or chart, when it's about to be seen.
 */
(function () {
  "use strict";
  const R = window.Render, C = window.CONTENT;
  const io = new IntersectionObserver((seen) => seen.forEach(({ target: el, isIntersecting }) => {
    if (!isIntersecting) return;
    io.unobserve(el);
    const node = el.dataset.demo ? R.buildDemo(el.dataset.demo) : R.buildRedock(C.projects.find((p) => p.redock));
    if (node) { el.querySelector(".win__in").replaceChildren(node); el.classList.add("is-live"); }
  }), { rootMargin: "500px" });
  document.querySelectorAll(".embed").forEach((el) => io.observe(el));
})();
