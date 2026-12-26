/*
 * reader.js: the ruler along the top of a post, after the timeline in old
 * Flash. Its marks are the post's headings, set where they really fall, and
 * the orange playhead is where you are. Clicking a mark goes there.
 *
 * It is a shortcut for the mouse and the eye. The same headings are ordinary
 * links in "In this piece", so nothing here is needed to read or get around.
 */
(function () {
  "use strict";
  const body = document.querySelector(".post__body"), ruler = document.querySelector(".ruler");
  if (!body || !ruler) return;
  const track = ruler.querySelector(".ruler__track"), head = ruler.querySelector(".ruler__head"), label = ruler.querySelector(".ruler__at");
  const parts = [...body.querySelectorAll("h2[id]")], links = new Map([...document.querySelectorAll(".post__toc a")].map((a) => [a.hash.slice(1), a]));
  const marks = parts.map((h) => { const a = document.createElement("a"); a.href = "#" + h.id; a.tabIndex = -1; a.title = h.textContent; track.append(a); return a; });
  let from = 0, span = 1, tops = [], now = -2, due = false;

  // The line you're reading is taken to be a third of the way down the window.
  function measure() {
    const r = body.getBoundingClientRect(), eye = innerHeight / 3;
    from = r.top + scrollY - eye; span = Math.max(1, Math.min(r.height, document.documentElement.scrollHeight - innerHeight - from));
    tops = parts.map((h) => h.getBoundingClientRect().top + scrollY - eye);
    marks.forEach((a, k) => { a.style.left = `${Math.min(100, Math.max(0, ((tops[k] - from) / span) * 100))}%`; });
    move();
  }
  function move() {
    due = false;
    const done = Math.min(1, Math.max(0, (scrollY - from) / span)), k = done === 1 ? parts.length - 1 : tops.findLastIndex((t) => t <= scrollY + 4);
    head.style.left = `${done * 100}%`;
    if (k === now) return;
    now = k; label.textContent = k < 0 ? label.dataset.start : parts[k].textContent;
    marks.forEach((a, i) => a.classList.toggle("is-past", i <= k));
    links.forEach((a, id) => { if (k >= 0 && id === parts[k].id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  }
  addEventListener("scroll", () => { if (!due) { due = true; requestAnimationFrame(move); } }, { passive: true });
  new ResizeObserver(measure).observe(body);   // fonts, pictures and demos all change where the marks fall
  addEventListener("resize", measure);
  ruler.hidden = false; measure();
})();
