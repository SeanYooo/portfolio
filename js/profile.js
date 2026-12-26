/*
 * profile.js: the About page. One dark sheet, laid out like a character card,
 * with three small pictures beside it. Everything on it comes from content.js.
 *
 * The chart in the middle of a card like this is usually a set of made-up
 * ratings. This one is the seven docking scores from the shallot study, as
 * reported and as they came back, so it can be checked.
 */
(function () {
  "use strict";
  const C = window.CONTENT, S = C.profile.sheet;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const NS = "http://www.w3.org/2000/svg";
  function s(tag, attrs, ...kids) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.append(...kids);
    return el;
  }

  /* ---------- the portrait ----------
   * The photo, under a copy of itself in the shallot's four colors. The dots
   * are always two pixels wide, so the copy is redrawn when its size changes. */
  function portrait({ h, at }) {
    const p = S.photo;
    const img = h("img", { src: at(p.src), alt: p.alt, width: p.width, height: p.height });
    const btn = h("button", { type: "button", class: "me__btn" }, "Show the photo");
    const pic = h("div", { class: "me__pic" }, img);
    const fig = h("figure", { class: "me" }, pic, h("figcaption", null, h("span", null, p.file), btn));
    let cover = null, size = "", timer = 0;
    const clear = (on) => { fig.classList.toggle("is-clear", on); btn.textContent = on ? "Show the dots" : "Show the photo"; };
    btn.addEventListener("click", () => clear(!fig.classList.contains("is-clear")));
    function draw(dot) {
      const w = Math.round(pic.clientWidth / dot), hh = Math.round(pic.clientHeight / dot);
      if (!w || !hh) return;
      cover.width = w; cover.height = hh;
      const g = cover.getContext("2d", { willReadFrequently: true }), k = Math.max(w / img.naturalWidth, hh / img.naturalHeight);
      g.imageSmoothingQuality = "high";
      g.drawImage(img, (w - img.naturalWidth * k) / 2, 0, img.naturalWidth * k, img.naturalHeight * k);
      window.Desktop.dither(g, w, hh, 1.2);
    }
    function start() {
      cover = h("canvas", { "aria-hidden": "true" });
      pic.append(cover);
      size = pic.clientWidth + "x" + pic.clientHeight;
      // It arrives the way pictures did on a slow line: big blocks, then small.
      const steps = still.matches ? [2] : [16, 8, 4, 2];
      const step = () => { draw(steps.shift()); if (steps.length) timer = setTimeout(step, 170); };
      step();
      new ResizeObserver(() => { const now = pic.clientWidth + "x" + pic.clientHeight; if (now !== size) { size = now; clearTimeout(timer); draw(2); } }).observe(pic);
      // Nothing to hover with: the photo clears by itself once it's in view.
      if (matchMedia("(hover: none)").matches) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => clear(true), 1500); } }, { threshold: 0.6 }).observe(pic);
    }
    if (img.complete && img.naturalWidth) requestAnimationFrame(start); else img.addEventListener("load", start, { once: true });
    return fig;
  }

  /* ---------- the chart ---------- */
  function radar({ h, at }) {
    const rows = C.projects.find((p) => p.redock).redock, n = rows.length, R = 100, MAX = 11;
    const spot = (i, r) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const shape = (f) => rows.map((d, i) => spot(i, f(d, i)).map((v) => v.toFixed(2)).join()).join(" ");
    const num = (v, d) => v.toFixed(d).replace("-", "−");
    const svg = s("svg", { viewBox: "-104 -104 208 208", "aria-hidden": "true" },
      ...[3, 6, 9, MAX].map((v) => s("polygon", { class: v === MAX ? "radar__edge" : "radar__ring", points: shape(() => (v / MAX) * R) })),
      ...rows.map((_, i) => { const [x, y] = spot(i, R); return s("line", { class: "radar__ring", x1: 0, y1: 0, x2: x, y2: y }); }),
      s("polygon", { class: "radar__new", points: shape((d) => (-d.rerun / MAX) * R) }),
      s("polygon", { class: "radar__old", points: shape((d) => (-d.reported / MAX) * R) }),
      ...rows.map((d, i) => { const [x, y] = spot(i, (-d.rerun / MAX) * R); return s("circle", { class: "radar__dot", cx: x, cy: y, r: 2.4 }); }));
    return h("figure", { class: "radar" },
      h("h2", null, S.chart.title),
      h("div", { class: "radar__plot" }, svg,
        h("ul", null, rows.map((d, i) => {
          const [x, y] = spot(i, 1);
          return h("li", { style: `--x:${x.toFixed(3)};--y:${y.toFixed(3)}` }, h("b", null, d.target), " ",
            h("span", null, h("span", { class: "sr-only" }, "reported "), num(d.reported, 1), h("span", { "aria-hidden": "true" }, " / "), h("span", { class: "sr-only" }, ", rerun "), num(d.rerun, 1)));
        }))),
      h("figcaption", null,
        h("p", { class: "radar__key" }, h("span", null, h("i", { class: "radar__k1" }), "reported in 2025"), h("span", null, h("i", { class: "radar__k2" }), "rerun in 2026")),
        h("p", null, S.chart.text, " ", h("a", { href: at("research/#rerun") }, S.chart.link))));
  }

  /* ---------- which year held what ---------- */
  function years({ h }) {
    const all = S.years.flatMap((y) => y.in), from = Math.min(...all), list = Array.from({ length: Math.max(...all) - from + 1 }, (_, i) => from + i);
    return h("table", { class: "years" },
      h("caption", null, S.yearsTitle),
      h("thead", null, h("tr", null, h("td", null), list.map((y) => h("th", { scope: "col" }, String(y))))),
      h("tbody", null, S.years.map((r) => h("tr", null, h("th", { scope: "row" }, r.name),
        list.map((y) => h("td", { class: r.in.includes(y) ? "is-in" : null }, r.in.includes(y) ? h("span", { class: "sr-only" }, "yes") : null))))));
  }

  /* ---------- three small pictures ---------- */
  const draw = {
    // a shallot cut across: two hearts, and rings that wobble
    shallot() {
      const ring = (cx, cy, r, k) => {
        const pts = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, q = r * (1 + 0.035 * Math.sin(a * 3 + k) + 0.02 * Math.sin(a * 5 - k * 2)); return `${(cx + Math.cos(a) * q * 0.9).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`; });
        return s("path", { d: "M" + pts.join("L") + "Z", class: r > 74 ? "ex__skin" : "" });
      };
      return [82, 76, 69, 62, 55, 48].map((r, i) => ring(100, 100, r, i * 0.5))
        .concat([36, 28, 20, 12, 5].map((r, i) => ring(84, 88, r * 0.62, i)), [36, 28, 20, 12, 5].map((r, i) => ring(114, 114, r * 0.66, i + 2)));
    },
    // the neck of a guitar: six strings, the frets closer together as they go
    neck() {
      const fret = [0, 1, 2, 3, 4, 5, 6].map((k) => 12 + (1 - 2 ** (-k / 12)) * 600);
      return [s("path", { d: "M12 40V160M8 40V160", class: "ex__skin" }), ...fret.slice(1).map((x) => s("path", { d: `M${x.toFixed(1)} 40V160` })),
        ...[0, 1, 2, 3, 4, 5].map((i) => s("path", { d: `M8 ${48 + i * 20.8}H196`, style: `stroke-width:${1 + i * 0.42}` })),
        ...[2, 4].map((k) => s("circle", { cx: ((fret[k] + fret[k + 1]) / 2).toFixed(1), cy: 100, r: 5, class: "ex__fill" }))];
    },
    // a front page with one line struck out
    paper() {
      const lines = (x, y, w, n) => Array.from({ length: n }, (_, i) => s("path", { d: `M${x} ${y + i * 9}H${x + (i === n - 1 ? w * 0.6 : w)}` }));
      return [s("path", { d: "M34 18H166V182H34Z", class: "ex__skin" }), s("path", { d: "M46 32H154V46H46Z", class: "ex__fill" }), s("path", { d: "M46 54H154" }),
        s("path", { d: "M46 64H96V104H46Z" }), s("path", { d: "M46 98L62 82L74 92L84 78L96 92" }),
        ...lines(104, 66, 50, 5), ...lines(46, 116, 50, 7), ...lines(104, 116, 50, 7), s("path", { d: "M100 134H158", class: "ex__cut" })];
    },
  };
  const exhibits = ({ pane, h, at }) => S.exhibits.map((x) => pane(x.file, { cls: "win--dark ex", title: "h2" },
    s("svg", { viewBox: "0 0 200 200", "aria-hidden": "true" }, ...draw[x.draw]()),
    h("p", null, x.text, " ", h("a", { href: at(x.href) }, x.link))));

  /* ---------- the sheet ---------- */
  function build(kit) {
    const { h, pane, at } = kit;
    return h("div", { class: "sheet" },
      pane("about_me.txt", { cls: "win--dark is-on sheet__main", up: true },
        h("header", { class: "sheet__name" }, h("h1", { class: "win__title" }, C.profile.shortName), h("p", null, S.line)),
        h("div", { class: "sheet__cell sheet__cell--me" }, portrait(kit)),
        h("div", { class: "sheet__cell" }, radar(kit)),
        h("div", { class: "sheet__cell" },
          h("dl", { class: "facts2" }, S.facts.map(([k, v]) => h("div", null, h("dt", null, k), h("dd", null, v)))),
          years(kit)),
        h("div", { class: "sheet__cell sheet__bio" }, C.profile.about.map((t) => h("p", null, t)))),
      h("div", { class: "sheet__side" }, h("i", { class: "slashes", "aria-hidden": "true" }), exhibits(kit)));
  }

  window.Profile = { build };
})();
