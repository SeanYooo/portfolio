/*
 * writing.mjs: turns posts/*.md into pages. Node only, nothing to install.
 *
 *   node tools/writing.mjs new "A title"    start drafts/a-title.md
 *   node tools/writing.mjs preview          see drafts and posts at localhost:8000, rebuilt as you save
 *   node tools/writing.mjs publish a-title  move the draft to posts/, dated today, and build
 *   node tools/writing.mjs chart x.png "a line about the week"   add this week's 5x5
 *   node tools/writing.mjs log "What happened"   add a line to lately.log
 *   node tools/writing.mjs                  build everything
 *
 * It writes writing/ (the index and one folder per post), still-open/, corrections/,
 * music/ (once there is a 5x5), launo/, 404.html, feed.xml, sitemap.xml and js/posts.js (the list the front page
 * shows). Those are all made here, so don't edit them by hand.
 * drafts/ is ignored by git: the repository is public, and so is anything in it.
 * tests/check.mjs runs the same build and fails if a page is out of date.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, renameSync, watch } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { markdown, esc, slugify } from './markdown.mjs';

const root = new URL('../', import.meta.url), at = (f) => new URL(f, root), read = (f) => readFileSync(at(f), 'utf8');
const TOPICS = { research: 'Research', math: 'Mathematics', building: 'Building', learning: 'Learning', opinion: 'Opinion', personal: 'Personal' };
// what a ::: block can hold, and the name on its window (the same as on the front page)
const DEMOS = { quakescape: 'route.exe', photosynthesis: 'booth.exe', tracker: 'grade.exe', quercetin: 'assay.exe', erdos1045: 'polygon.exe' };
const CHARTS = { redock: 'results_summary.csv' };
const day = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };

/* ---------- reading a post ---------- */
function size(f) {   // a picture's width and height, from its first bytes
  const b = readFileSync(at(f));
  if (b.toString('latin1', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString('latin1', 8, 12) === 'WEBP') {
    const k = b.toString('latin1', 12, 16);
    if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (k === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  }
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i < b.length;) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); }
  const svg = b.toString('utf8').match(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/); if (svg) return [Math.round(svg[1]), Math.round(svg[2])];
  throw new Error(`Can't read the size of ${f}. Use PNG, JPG, WebP or SVG`);
}

function readPost(dir, file, slugs) {
  const where = `${dir}/${file}`, slug = file.replace(/\.md$/, '');
  try {
    if (slug !== slugify(slug)) throw new Error(`Name the file ${slugify(slug)}.md: it becomes the address`);
    const m = read(where).replace(/\r\n?/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) throw new Error('It has to start with the lines between --- and ---');
    const meta = {};
    for (const l of m[1].split('\n')) { if (!l.trim()) continue; const k = l.match(/^(\w+):\s*(.*)$/); if (!k) throw new Error(`Can't read this line: ${l}`); meta[k[1]] = k[2].trim(); }
    for (const k of ['title', 'summary', 'date', 'topic']) if (!meta[k]) throw new Error(`Fill in "${k}:"`);
    const odd = Object.keys(meta).filter((k) => !['title', 'summary', 'date', 'topic', 'updated', 'note', 'pin', 'series', 'part'].includes(k)); if (odd.length) throw new Error(`Unknown line "${odd[0]}:"`);
    for (const k of ['date', 'updated']) if (meta[k] && !(/^\d{4}-\d\d-\d\d$/.test(meta[k]) && !isNaN(new Date(meta[k])))) throw new Error(`"${k}:" has to look like 2026-12-25`);
    if (meta.pin && !/^(yes|no)$/.test(meta.pin)) throw new Error('"pin:" is yes or no');
    if (meta.part && !(meta.series && /^[1-9]\d?$/.test(meta.part))) throw new Error('"part:" is a number, for a post with a "series:"');
    if (!TOPICS[meta.topic]) throw new Error(`"topic:" is one of ${Object.keys(TOPICS).join(', ')}`);
    const link = (href) => {
      if (/^(https?:|mailto:|#)/.test(href)) return href;
      if (href[0] !== '/') throw new Error(`Start a link inside the site with /, like /writing/some-post/ (found ${href})`);
      const path = href.slice(1), post = path.match(/^writing\/([\w-]+)\/?(#.*)?$/), bare = path.split(/[#?]/)[0];
      if (post ? !slugs.includes(post[1]) : bare && !/^(writing|still-open|corrections|launo|about|research|projects|skills|contact)\/$/.test(bare) && !existsSync(at(bare))) throw new Error(`This link goes nowhere: ${href}`);
      return '../../' + path;
    };
    const body = markdown(m[2], {
      link,
      image(src) { const f = src.replace(/^\//, ''); if (!existsSync(at(f))) throw new Error(`There's no picture at ${f}`); const [width, height] = size(f); return { src: '../../' + f, width, height }; },
      embed: (name, arg) => (name === 'demo' && DEMOS[arg] ? `data-demo="${arg}"` : name === 'chart' && CHARTS[arg] ? `data-chart="${arg}"` : null),
      label: (name, arg) => (name === 'demo' ? DEMOS : CHARTS)[arg],
    });
    return { slug, dir, ...meta, pin: meta.pin === 'yes', ...body, note: meta.note && markdown(meta.note, { link }).html, minutes: Math.max(1, Math.round(body.words / 220)) };
  } catch (e) { e.message = `${where}: ${e.message}`; throw e; }
}

/* ---------- the weekly 5x5s ---------- */
/** js/charts.js, checked: one a week, newest first, each with a picture and a line. */
export function readCharts() {
  const box = { window: {} }; new Function('window', read('js/charts.js'))(box.window); const all = box.window.CHARTS;
  all.forEach((c, k) => {
    const bad = (why) => { throw new Error(`js/charts.js, ${c.date || `number ${k + 1}`}: ${why}`); };
    if (!/^\d{4}-\d\d-\d\d$/.test(c.date || '') || isNaN(new Date(c.date))) bad('the date should look like 2026-12-25');
    if (!c.note || !c.day) bad('it needs a note and a day');
    if (!c.src || !existsSync(at(c.src))) bad(`there's no picture at ${c.src}`);
    if (k && all[k - 1].date <= c.date) bad('newest goes first, and one for each date');
  });
  return all;
}
function addChart(file, note) {
  if (!file || !note) throw new Error('Give it a picture and a line about the week:\n  node tools/writing.mjs chart ~/Downloads/chart.png "Mostly OPM this week"');
  if (!existsSync(file)) throw new Error(`There's no picture at ${file}`);
  const date = today(), all = readCharts();
  if (all.some((c) => c.date === date)) throw new Error(`There's already a 5x5 for ${date}. Edit its line in js/charts.js`);
  mkdirSync(at('assets/charts/'), { recursive: true });
  // Smaller for the web. cwebp if it's installed, else sips, which every Mac has.
  let src = `assets/charts/${date}.webp`; const out = (f) => fileURLToPath(at(f));
  if (spawnSync('cwebp', ['-quiet', '-q', '80', '-resize', '900', '0', file, '-o', out(src)]).status !== 0) {
    src = `assets/charts/${date}.jpg`;
    if (spawnSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-Z', '900', file, '--out', out(src)]).status !== 0 || !existsSync(at(src))) throw new Error(`Can't read ${file} as a picture`);
  }
  const [width, height] = size(src), text = read('js/charts.js');
  writeFileSync(at('js/charts.js'), text.slice(0, text.indexOf('window.CHARTS')) + `window.CHARTS = ${JSON.stringify([{ date, day: day(date), note, src, width, height }, ...all], null, 2)};\n`);
}

/* ---------- the pages ---------- */
/* The index's drawing: a shallot cut in half, with one layer for each piece,
 * the oldest in the middle. Longer pieces make thicker layers. */
const LAYERS = 14;
function bulb(posts) {
  const old = posts.slice(0, LAYERS).reverse(); let r = 34;
  const rings = old.map((p) => ({ p, r: (r += 15 + 9 * Math.sqrt(p.minutes)) }));
  const shape = (R, seed) => {   // nearly a circle, never quite regular, and never enough to cross the next one
    const pts = Array.from({ length: 96 }, (_, k) => { const a = (k / 96) * 2 * Math.PI, w = R + Math.min(3.5, R * 0.03) * Math.sin(3 * a + seed) + Math.min(2.5, R * 0.02) * Math.sin(5 * a + seed * 2); return [w * Math.cos(a) * 0.97, w * Math.sin(a) * 1.04]; });
    return 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';
  };
  const R = r + 16, tones = ['#EDA9BD', '#F6D3D0', '#D98A97', '#FBE6E4'];
  return `<svg class="bulb" viewBox="${-R} ${-R * 1.05} ${2 * R} ${2.1 * R}" aria-hidden="true" focusable="false">` +
    `<path class="bulb__skin" d="${shape(r + 9, 1)}"/>` +
    rings.map(({ p, r }, k) => `<a href="${p.slug}/" tabindex="-1" data-k="${p.slug}"><title>${esc(p.title)}</title><path fill="${tones[k % 4]}" d="${shape(r, k * 1.7)}"/></a>`).reverse().join('') +
    `<path class="bulb__core" d="${shape(34, 4)}"/><path class="bulb__sprout" d="M0 22C-13 8-12-10 0-24C12-10 13 8 0 22M0 20C-4 6-4-6 0-16"/></svg>`;
}
/* The 404's: the same shallot with one layer gone. */
const missing = () => bulb([5, 3, 6, 4].map((minutes, k) => ({ slug: 'x' + k, title: '', minutes })))
  .replace(/<a [^>]*><title><\/title>(<path )fill="[^"]+"([^>]*>)<\/a>/g, (() => { let k = 0; return (_, a, b) => (k++ === 1 ? `${a}class="bulb__gone"${b}` : `${a}fill="${['#EDA9BD', '#EDA9BD', '#D98A97', '#F6D3D0'][k - 1]}"${b}`); })());

/* ---------- the parts of a window (css/kit.css) ---------- */
const bar = (name, up, back) => `<div class="win__bar">${up ? `<a class="win__b win__b--x" href="${up}" aria-label="Close, back to ${back}"><i></i></a>` : ''}<p class="win__name">${esc(name)}</p></div>`;
const file = '<i class="icon icon--file" aria-hidden="true"></i>', dir = '<i class="icon--dir" aria-hidden="true"></i>';
const row = (p, H, part) => `<li class="files__row" data-k="${p.slug}" data-topic="${p.topic}" data-minutes="${p.minutes}">${file}<a href="${p.slug}/"><${H}>${esc(p.title)}</${H}></a><p>${esc(p.summary)}${p.pin ? '<br><b>Pinned</b>' : ''}</p>` +
  `<time datetime="${p.date}">${short(p.date)}</time><span class="files__kind">${part ? `Part ${part}` : TOPICS[p.topic]}</span><span class="files__long">${p.minutes} min</span></li>`;
const short = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
/** Posts that share a `series:`, first part first: by `part:` if they have one, or else by date and then name. One on its own isn't a series yet. */
const inOrder = (a, b) => (a.part || 0) - (b.part || 0) || a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug, 'en', { numeric: true });
const seriesOf = (p, all) => { const s = p.series ? all.filter((x) => x.series === p.series).sort(inOrder) : []; return s.length > 1 ? s : null; };
/** Newest first. On a shared date, the later part of a series counts as newer. */
export const newest = (a, b) => b.date.localeCompare(a.date) || (a.series || a.slug).localeCompare(b.series || b.slug) || inOrder(b, a);
function checkParts(all) {
  for (const s of all.map((p) => seriesOf(p, all)).filter(Boolean)) {
    const n = s.map((x) => x.part).filter(Boolean);
    if (n.length && (n.length < s.length || new Set(n).size < n.length)) throw new Error(`Series "${s[0].series}": give every post its own "part:", or none of them`);
  }
  return all;
}
/** The list: pinned first, then newest first. A series is a folder, placed by its newest part. */
export function listing(all) {
  const seen = new Set(), items = [];
  for (const p of all) {
    if (seen.has(p)) continue;
    const s = seriesOf(p, all); (s || [p]).forEach((x) => seen.add(x));
    items.push({ pin: (s || [p]).some((x) => x.pin), html: s
      ? `<li class="files__group"><h2>${dir}${esc(p.series)}</h2><ol>${s.map((x, k) => row(x, 'h3', `${k + 1} of ${s.length}`)).join('')}</ol></li>` : row(p, 'h2') });
  }
  return [...items.filter((x) => x.pin), ...items.filter((x) => !x.pin)].map((x) => x.html).join('');
}

/** js/content.js, read the way a browser would. */
export const content = () => { const w = {}; new Function('window', read('js/content.js'))(w); return w.CONTENT; };

/** Every page, as { address: text }. drafts: true for all of them, or a list of file names. */
export function build({ drafts = false } = {}) {
  const index = read('index.html'), v = index.match(/\?v=(\d+)/)[0], site = index.match(/rel="canonical" href="([^"]+)"/)[1];
  const C = content();
  const charts = readCharts();
  const list = (dir) => (existsSync(at(dir)) ? readdirSync(at(dir)).filter((f) => f.endsWith('.md')).sort() : []);
  const names = { posts: list('posts'), drafts: Array.isArray(drafts) ? drafts : drafts ? list('drafts') : [] }, slugs = [...names.posts, ...names.drafts].map((f) => f.slice(0, -3));
  const posts = checkParts(names.posts.map((f) => readPost('posts', f, slugs)).sort(newest)), wip = checkParts(names.drafts.map((f) => readPost('drafts', f, slugs)).sort(newest));
  const title = Object.fromEntries(C.projects.map((p) => [p.id, p.title]));
  const place = (id) => (C.projects.find((p) => p.id === id).kind === 'software' ? 'projects/#' : 'research/#') + id;

  // The header and the icon come from index.html, so there is one copy of each.
  const icon = index.match(/<link rel="icon"[^>]+>/)[0];
  const top = (up, here, path) => index.match(/<header class="topbar">[\s\S]*?<\/header>/)[0]
    .replace(/<!--[\s\S]*?-->\s*/g, '').replace(/<button type="button" id="sound-btn"[\s\S]*?<\/button>\s*/, '')
    .replace(/<button type="button" id="view-toggle"[\s\S]*?<\/button>/, `<a class="btn btn--small view-toggle" href="${up}?view=room">3D room</a>`)
    .replace(/ data-room="\w+"/g, '').replace(/href="\.\/"/, `href="${up}"`).replace(/href="(?!https?:|mailto:|\.|\/)/g, `href="${up}`)
    .replace(here ? `<a href="${up}${here}"` : '\u0000', `<a href="${up}${here}" aria-current="${here === path ? 'page' : 'true'}"`);
  const foot = (up) => `<footer class="footer">${index.match(/<footer class="footer">([\s\S]*?)<\/footer>/)[1].replace(/<span id="year"><\/span> /, '').replace(/href="(?!https?:|mailto:)/g, `href="${up}`)}</footer>`;
  const page = ({ up, path, name, desc, body, cls = '', here = '', head = '', end = '' }) => `<!doctype html>
<html lang="en" data-view="simple">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(name)} · Sean Caguiwa</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="theme-color" content="#38102A">
  ${path === null ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${site}${path}">
  <meta property="og:url" content="${site}${path}">`}
  <meta property="og:type" content="${cls === 'post' ? 'article' : 'website'}">
  <meta property="og:title" content="${esc(name)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${site}assets/img/og.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="alternate" type="application/rss+xml" title="Sean Caguiwa" href="${site}feed.xml">
  ${icon}
  <link rel="preload" href="${up}assets/fonts/inter-latin-wght.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${up}css/base.css${v}">
  <link rel="stylesheet" href="${up}css/kit.css${v}">
  <link rel="stylesheet" href="${up}css/front.css${v}">
  <link rel="stylesheet" href="${up}css/writing.css${v}">${head}
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  ${top(up, here, path)}

  <main id="main" tabindex="-1" class="wall ${cls}">
${body}
  </main>

  ${foot(up)}${end}
</body>
</html>
`;

  const script = (up, ...names) => names.map((f) => `\n  <script src="${up}js/${f}.js${v}" defer></script>`).join('');
  const X = C.corrections, Q = C.questions;
  // The files that share the writing window. `up` is the way to the top of the site.
  const tabs = (up, here) => `<nav class="tabs" aria-label="In this window">${[['writing/', 'writing'], ['still-open/', 'still_open.txt'], ['corrections/', 'wrong.log'], ...(charts.length ? [['music/', '5x5.bmp']] : [])]
    .map(([href, name]) => `<a href="${up}${href}"${href === here ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav>`;
  /** A page in that window: tabs, a big title, a line about it, and a list. */
  const inside = ({ here, name, title, intro, body, status }) => page({ up: '../', path: here, name: title, desc: intro, here: 'writing/', body: `    <section class="win is-on" aria-labelledby="open-title">
      ${bar(name, '../', 'the front page')}
      ${tabs('../', here)}
      <div class="page">
        <h1 class="win__title" id="open-title">${esc(title)}</h1>
        <p class="book__intro">${esc(intro)}</p>
        ${body}
      </div>
      <div class="status">${status}</div>
    </section>` });

  const out = {};
  const article = (p, all) => {
    const k = all.indexOf(p), newer = all[k - 1], older = all[k + 1], base = p.dir === 'drafts' ? 'drafts' : 'writing', big = p.headings.filter((x) => x.level === 2), set = seriesOf(p, all);
    const uses = /class="win win--run embed"/.test(p.html), up = '../../', fact = (dt, dd) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`;
    const map = uses ? { imports: Object.fromEntries(readdirSync(at('js/demos/')).sort().map((f) => [`${up}js/demos/${f}`, `${up}js/demos/${f}${v}`])) } : null;
    out[`${base}/${p.slug}/index.html`] = page({
      up, path: base === 'drafts' ? null : `writing/${p.slug}/`, name: p.title, desc: p.summary, cls: 'post', here: 'writing/',
      head: uses ? `\n  <link rel="stylesheet" href="${up}css/demos.css${v}">\n  <script type="importmap">${JSON.stringify(map)}</script>` : '',
      end: script(up, ...(uses ? ['content', 'render', 'article'] : []), ...(big.length > 1 ? ['reader'] : [])),
      body: `    <article class="win is-on">
      ${bar(p.slug.replace(/-/g, '_') + '.txt', '../', 'writing')}
      <nav class="path" aria-label="Where this is"><ol><li><a href="${up}">desktop</a></li><li><a href="../">${base}</a></li><li><a href="../?topic=${p.topic}">${TOPICS[p.topic].toLowerCase()}</a></li></ol></nav>
${big.length > 1 ? `      <div class="ruler" aria-hidden="true" hidden><span class="ruler__at" data-start="${esc(p.title)}">${esc(p.title)}</span><div class="ruler__track"><i class="ruler__head"></i></div></div>\n` : ''}      <header class="post__head">
        <h1 class="win__title">${esc(p.title)}</h1>
        <p class="post__lead">${esc(p.summary)}</p>
      </header>
      <div class="post__sheet">
        <div class="post__side"><div class="post__stay">
          <dl class="facts2">${base === 'drafts' ? fact('state', '<strong>Draft</strong>') : ''}${fact('written', `<time datetime="${p.date}">${short(p.date)}</time>`)}${p.updated ? fact('updated', `<time datetime="${p.updated}">${short(p.updated)}</time>`) : ''}${fact('kind', TOPICS[p.topic])}${fact('length', `${p.minutes} min read`)}${set ? fact('part', `${set.indexOf(p) + 1} of ${set.length}, ${esc(p.series)}`) : ''}</dl>
${big.length > 1 ? `          <nav class="post__toc" aria-labelledby="toc-title"><h2 id="toc-title">in this piece</h2><ol>${big.map((x) => `<li><a href="#${x.id}">${x.text}</a></li>`).join('')}</ol></nav>\n` : ''}        </div></div>
        <div class="post__text">
          <div class="post__body">
${p.html}
${p.note ? `<div class="post__note">${p.note}</div>\n` : ''}          </div>
          <p class="post__wrong">Found something wrong? <a href="mailto:${C.contact.email}?subject=${encodeURIComponent('Something wrong in: ' + p.title)}">Tell me</a>. I keep a list of <a href="${up}corrections/">things I had wrong</a>.</p>
        </div>
      </div>
${older || newer ? `      <nav class="post__more" aria-label="More writing">${older ? `<a href="../${older.slug}/" rel="prev"><span>Older</span> ${esc(older.title)}</a>` : ''}${newer ? `<a href="../${newer.slug}/" rel="next"><span>Newer</span> ${esc(newer.title)}</a>` : ''}</nav>\n` : ''}      <div class="status"><p>${all.length - k} of ${all.length}</p><a href="../">All writing</a></div>
    </article>`,
    });
  };
  const contents = (all, base) => {
    const used = Object.keys(TOPICS).filter((t) => all.some((p) => p.topic === t)), n = (t) => all.filter((p) => !t || p.topic === t).length;
    const folder = (t, name) => `<button type="button" data-topic="${t}" aria-pressed="${!t}">${dir}${name}<span>${n(t)}</span></button>`;
    out[`${base}/index.html`] = page({
      up: '../', path: base === 'drafts' ? null : 'writing/', name: base === 'drafts' ? 'Drafts' : 'Writing', desc: C.writing.intro, here: 'writing/',
      body: `    <section class="win is-on" aria-labelledby="writing-title">
      ${bar(base, '../', 'the front page')}
      ${tabs('../', `${base}/`)}
      <div class="book">
        <div class="book__side">
          ${bulb(all)}
          <p class="book__key">${esc(C.writing.bulb)}${all.length > LAYERS ? ` Only the newest ${LAYERS} are drawn.` : ''}</p>
          ${used.length > 1 ? `<div class="folders" role="group" aria-label="Show one topic">${folder('', 'All')}${used.map((t) => folder(t, TOPICS[t])).join('')}</div>` : ''}
        </div>
        <div class="book__main">
          <h1 class="win__title" id="writing-title">${base === 'drafts' ? 'Drafts' : esc(C.writing.title)}</h1>
          <p class="book__intro">${esc(C.writing.intro)}</p>
          <ul class="files">${listing(all)}</ul>
        </div>
      </div>
      <div class="status"><p data-count aria-live="polite">${all.length} ${all.length === 1 ? 'piece' : 'pieces'}, ${all.reduce((s, p) => s + p.minutes, 0)} min</p><a href="../feed.xml">RSS feed</a></div>
    </section>`,
      end: script('../', 'files'),
    });
  };
  posts.forEach((p) => article(p, posts)); contents(posts, 'writing');
  if (drafts) { wip.forEach((p) => article(p, wip)); contents(wip, 'drafts'); }

  const from = (id) => `<p class="log__from"><a href="../${place(id)}">${esc(title[id])}</a></p>`;
  out['still-open/index.html'] = inside({ here: 'still-open/', name: 'still_open.txt', title: Q.title, intro: Q.intro,
    body: `<ul class="log">${Q.items.map((q) => `<li><h2>${esc(q.q)}</h2><div class="log__text"><p>${esc(q.text)}</p>${from(q.project)}</div></li>`).join('')}</ul>`,
    status: `<p>${Q.items.length} questions</p><a href="mailto:${C.contact.email}?subject=${encodeURIComponent('I know the answer to one')}">Tell me an answer</a>` });
  out['corrections/index.html'] = inside({ here: 'corrections/', name: 'wrong.log', title: X.title, intro: X.intro,
    body: `<ol class="log" reversed>${X.items.map((c) => `<li>
          <div><p class="wrong__had"><span class="sr-only">I had: </span><del>${esc(c.had)}</del></p>
          <h2>${esc(c.is)}</h2>
          ${from(c.project)}</div>
          <dl><div><dt>How I found out</dt><dd>${esc(c.how)}</dd></div><div><dt>What changed</dt><dd>${esc(c.now)}</dd></div></dl></li>`).join('\n        ')}</ol>`,
    status: `<p>${X.items.length} entries</p><a href="mailto:${C.contact.email}?subject=${encodeURIComponent('You got something wrong')}">Add one</a>` });
  if (charts.length) out['music/index.html'] = inside({ here: 'music/', name: '5x5.bmp', title: C.charts.title, intro: C.charts.intro,
    body: `<ol class="weeks__list" reversed>${charts.map((c, k) => `<li id="${c.date}"><img src="../${c.src}" alt="My 5 by 5 music chart, ${c.day}." width="${c.width}" height="${c.height}"${k ? ' loading="lazy"' : ''}><div><h2><time datetime="${c.date}">${c.day}</time></h2><p>${esc(c.note)}</p></div></li>`).join('\n        ')}</ol>`,
    status: `<p>${charts.length} ${charts.length === 1 ? 'week' : 'weeks'}</p>` });
  // A short address for the grade calculator, already open. js/article.js starts it.
  const L = C.launo, demos = { imports: Object.fromEntries(readdirSync(at('js/demos/')).sort().map((d) => [`../js/demos/${d}`, `../js/demos/${d}${v}`])) };
  out['launo/index.html'] = page({ up: '../', path: 'launo/', name: L.title, desc: L.desc, here: 'projects/', cls: 'short',
    head: `\n  <link rel="stylesheet" href="../css/demos.css${v}">\n  <script type="importmap">${JSON.stringify(demos)}</script>`,
    end: script('../', 'content', 'render', 'article'),
    body: `    <section class="win is-on" aria-labelledby="open-title">
      ${bar('launo.exe', '../', 'the front page')}
      <div class="page">
        <h1 class="win__title" id="open-title">${esc(L.title)}</h1>
        <div class="embed" data-demo="tracker"><div class="win__in"><noscript><p>The calculator needs JavaScript. The links below work without it.</p></noscript></div></div>
        <p class="book__intro">${esc(L.intro)}</p>
        <h2>${esc(L.more.title)}</h2>
        <p class="short__text">${esc(L.more.text)}</p>
        <p class="short__links">${L.links.map((l, k) => `<a class="btn${k ? '' : ' btn--primary'}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`).join('')}</p>
      </div>
      <div class="status"><p>made by Sean Caguiwa</p><a href="../projects/#tracker">How I built it</a></div>
    </section>` });
  // Shown at any address, so its links start from the top of the site.
  out['404.html'] = page({ up: '/', path: null, name: 'Nothing here', desc: 'There is no page at this address.', cls: 'lost',
    body: `    <section class="win is-on" aria-labelledby="lost-title">
      ${bar('404', '/', 'the front page')}
      <div class="lost__in">${missing()}<div><h1 class="win__title" id="lost-title">This layer isn't here.</h1><p>The address might have a typo, or the page moved. Try the <a href="/">front page</a> or <a href="/writing/">everything I've written</a>.</p></div></div>
    </section>` });

  // The pages render.js builds. Chrome writes what's inside them (tools/release.mjs);
  // this makes everything around it, and keeps what's already there.
  for (const [key, P] of Object.entries(C.pages)) {
    const f = `${key}/index.html`, had = existsSync(at(f)) ? read(f).match(/<!--front-->([\s\S]*)<!--\/front-->/) : null, up = '../';
    const map = { imports: Object.fromEntries(readdirSync(at('js/demos/')).sort().map((d) => [`${up}js/demos/${d}`, `${up}js/demos/${d}${v}`])) };
    out[f] = page({ up, path: `${key}/`, name: P.title, desc: P.desc, here: `${key}/`,
      head: `\n  <link rel="stylesheet" href="${up}css/demos.css${v}">\n  <link rel="stylesheet" href="${up}css/pages.css${v}">\n  <script type="importmap">${JSON.stringify(map)}</script>`,
      body: `    <div id="simple" class="simple" data-page="${key}" data-up="${up}"><!--front-->${had ? had[1] : ''}<!--/front--></div>${/research|projects/.test(key) ? '\n    <noscript><p>The demos and the write-ups that open need JavaScript.</p></noscript>' : ''}`,
      end: script(up, 'content', ...(key === 'about' ? ['desktop', 'profile'] : []), ...(key === 'research' ? ['peel'] : []), ...(/research|projects/.test(key) ? ['posts'] : []), 'render', 'page') });
  }

  const paths = ['', ...Object.keys(C.pages).map((k) => k + '/'), 'writing/', ...posts.map((p) => `writing/${p.slug}/`), 'still-open/', 'corrections/', 'launo/', ...(charts.length ? ['music/'] : [])];
  out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
  out['feed.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
  <title>Sean Caguiwa</title><link>${site}writing/</link><description>${esc(C.writing.intro)}</description><language>en</language>
  <atom:link href="${site}feed.xml" rel="self" type="application/rss+xml"/>
${posts.map((p) => `  <item><title>${esc(p.title)}</title><link>${site}writing/${p.slug}/</link><guid>${site}writing/${p.slug}/</guid><pubDate>${new Date(p.date + 'T00:00:00Z').toUTCString()}</pubDate><category>${TOPICS[p.topic]}</category><description>${esc(p.summary)}</description></item>`).join('\n')}
</channel></rss>\n`;
  out['js/posts.js'] = `/* Made by tools/writing.mjs from posts/. Don't edit it here. */\nwindow.POSTS = ${JSON.stringify(posts.map((p) => ({ slug: p.slug, title: p.title, summary: p.summary, date: p.date, day: day(p.date), topic: TOPICS[p.topic], minutes: p.minutes })), null, 2)};\n`;
  return out;
}

/** Folders that no longer have a post, or a single 5x5, behind them. */
export const orphans = () => (existsSync(at('music/')) && !readCharts().length ? ['music'] : []).concat(existsSync(at('writing/')) ? readdirSync(at('writing/'), { withFileTypes: true }).filter((d) => d.isDirectory() && !existsSync(at(`posts/${d.name}.md`))).map((d) => `writing/${d.name}`) : []);

export function save(options) {
  const out = build(options); let n = 0;
  for (const [f, text] of Object.entries(out)) { if (existsSync(at(f)) && read(f) === text) continue; mkdirSync(new URL('./', at(f)), { recursive: true }); writeFileSync(at(f), text); n++; }
  return { files: Object.keys(out).length, changed: n };
}

/* ---------- the commands ---------- */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, arg] = process.argv.slice(2);
  const go = (options) => { const r = save(options); console.log(`Built ${r.files} files, ${r.changed} changed.`); orphans().forEach((d) => console.log(`${d}/ has nothing behind it any more. Move it to the Trash.`)); };
  try {
    if (cmd === 'new') {
      const slug = slugify(arg || ''); if (!slug) throw new Error('Give it a title: node tools/writing.mjs new "A title"');
      if (existsSync(at(`drafts/${slug}.md`)) || existsSync(at(`posts/${slug}.md`))) throw new Error(`There's already a post called ${slug}`);
      mkdirSync(at('drafts/'), { recursive: true });
      writeFileSync(at(`drafts/${slug}.md`), `---\ntitle: ${arg}\nsummary: One sentence: what a reader will know after this.\ndate: ${today()}\ntopic: building\n---\n\nStart with the point.\n`);
      console.log(`Write in drafts/${slug}.md\nSee it:   node tools/writing.mjs preview\nPublish:  node tools/writing.mjs publish ${slug}`);
    } else if (cmd === 'publish') {
      const slug = (arg || '').replace(/^.*\/|\.md$/g, ''), from = `drafts/${slug}.md`, to = `posts/${slug}.md`;
      if (!slug || !existsSync(at(from))) throw new Error(`There's no draft at ${from}`);
      if (existsSync(at(to))) throw new Error(`${to} already exists`);
      const text = read(from); if (/^summary: One sentence: what a reader/m.test(text)) throw new Error('Write the summary first');
      build({ drafts: [`${slug}.md`] });   // stops here, before anything moves, if it's broken or links to another draft
      mkdirSync(at('posts/'), { recursive: true }); writeFileSync(at(from), text.replace(/^date:.*$/m, `date: ${today()}`)); renameSync(at(from), at(to)); go();
      console.log(`Ready at writing/${slug}/. Before you push: node tools/release.mjs --bump`);
    } else if (cmd === 'chart') {
      addChart(arg, process.argv[4]); go();
      console.log('Added. Before you push: node tools/release.mjs --bump');
    } else if (cmd === 'log') {
      if (!arg?.trim() || process.argv[4]) throw new Error('Say what happened, in quotes: node tools/writing.mjs log "What happened"');
      const box = { window: {} }, text = read('js/lately.js'); new Function('window', text)(box.window);
      writeFileSync(at('js/lately.js'), text.slice(0, text.indexOf('window.LATELY')) + `window.LATELY = [\n${[{ date: today(), text: arg.trim() }, ...box.window.LATELY].map((x) => '  ' + JSON.stringify(x)).join(',\n')}\n];\n`);
      console.log('Added to lately.log. Before you push: node tools/release.mjs --bump');
    } else if (cmd === 'preview') {
      const again = () => { try { go({ drafts: true }); } catch (e) { console.log('Not built. ' + e.message); } }; again();
      let t; for (const d of ['posts', 'drafts']) if (existsSync(at(d))) watch(at(d), (_, f) => { if (/\.md$/.test(f || '')) { clearTimeout(t); t = setTimeout(again, 150); } });
      spawn('python3', ['-m', 'http.server', '8000', '--bind', '127.0.0.1', '-d', root.pathname], { stdio: 'ignore' }).on('exit', () => { console.log('Port 8000 is busy. Close the other server and try again.'); process.exit(1); });
      console.log('Drafts:    http://localhost:8000/drafts/\nPublished: http://localhost:8000/writing/\nReload the page after you save. Ctrl+C stops it.');
    } else if (cmd) throw new Error(`I don't know "${cmd}". Try new, preview, publish, chart, log, or nothing at all`);
    else go();
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
