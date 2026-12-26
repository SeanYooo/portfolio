/*
 * files.js: the writing window. A folder shows one topic, and the address
 * remembers which (writing/?topic=math), so it can be linked to. Pointing at a
 * piece lifts its layer in the shallot, and the other way round. Without this
 * the window is still a full list of links.
 */
(function () {
  "use strict";
  const list = document.querySelector(".files"); if (!list) return;
  const rows = [...list.querySelectorAll("li[data-topic]")], folders = [...document.querySelectorAll(".folders button")], count = document.querySelector("[data-count]");
  const all = count && count.textContent;

  function show(topic, remember) {
    if (!folders.some((b) => b.dataset.topic === topic)) topic = "";
    folders.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.topic === topic)));
    let n = 0, minutes = 0;
    rows.forEach((li) => { const on = !topic || li.dataset.topic === topic; li.hidden = !on; if (on) { n++; minutes += +li.dataset.minutes; } });
    list.querySelectorAll(".files__group").forEach((g) => { g.hidden = ![...g.querySelectorAll("li[data-topic]")].some((li) => !li.hidden); });
    document.querySelectorAll(".bulb a").forEach((a) => a.classList.toggle("is-off", !rows.some((li) => li.dataset.k === a.dataset.k && !li.hidden)));
    if (count) count.textContent = topic ? `${n} of ${rows.length} pieces, ${minutes} min` : all;
    if (remember) history.replaceState(null, "", topic ? `?topic=${topic}` : location.pathname);
  }
  folders.forEach((b) => b.addEventListener("click", () => show(b.dataset.topic, true)));
  show(new URLSearchParams(location.search).get("topic") || "", false);

  for (const type of ["over", "out"]) document.addEventListener("pointer" + type, (e) => {
    const k = e.target.closest("[data-k]");
    if (k) document.querySelectorAll(`[data-k="${k.dataset.k}"]`).forEach((x) => x.classList.toggle("is-lit", type === "over"));
  });
})();
