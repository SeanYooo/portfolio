// Fast checks that need only Node: node tests/check.mjs
// Catches the mistakes that are easy to make by hand: a missing file, a
// forgotten version number, a module left out of the import map, a front page
// in index.html that no longer matches content.js.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { build, listing, newest as newestFirst, orphans, readCharts } from '../tools/writing.mjs';
import { markdown, math } from '../tools/markdown.mjs';
const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
let bad = 0; const ok = (name, pass, info = '') => { if (!pass) { bad++; process.exitCode = 1; } console.log(pass ? 'PASS' : 'FAIL', name, info); };

globalThis.window = {}; (0, eval)(read('js/content.js'));
const C = window.CONTENT, html = read('index.html');

const versions = new Set([...html.matchAll(/\?v=(\d+)/g)].map((m) => m[1]));
ok('one version number', versions.size === 1, [...versions].join(', '));

const css = ['base', 'kit', 'front', 'pages', 'desktop', 'writing', 'desk', 'inspect', 'demos'].map((n) => read(`css/${n}.css`)).join('\n');
// the stylesheets reach assets too, the fonts above all
const files = [...(JSON.stringify(C) + html + css).matchAll(/assets\/[\w./-]+\.\w+/g)].map((m) => m[0]);
const gone = [...new Set(files)].filter((f) => !existsSync(new URL(f, root)));
ok('every asset exists', !gone.length, gone.join(', '));

const modules = ['desk3d', 'demos'].flatMap((d) => readdirSync(new URL(`js/${d}/`, root)).map((f) => `${d}/${f}`));
const unlisted = modules.filter((m) => !html.includes(`"${m}"`));
ok('every module is in the import map', !unlisted.length, unlisted.join(', '));

// index.html and the pages in the header: render.js builds them, tools/release.mjs writes them down
const built = ['index.html', ...Object.keys(C.pages).map((k) => `${k}/index.html`)].filter((f) => existsSync(new URL(f, root)));
const text = built.map((f) => read(f).match(/<!--front-->([\s\S]*)<!--\/front-->/)[1]).join('\n').replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').replaceAll('&nbsp;', '\u00a0');
const missing = C.projects.flatMap((p) => [p.title, p.pitch, p.part, p.outcome, p.note]).concat(C.profile.hero, C.profile.about, C.projectsNote, C.contact.availability, C.skills.map((x) => x.group), C.profile.sheet.facts.flat(), C.awards.map((x) => x.name), C.desktop.files.flatMap((f) => [f.name, ...f.text]), C.questions.items.map((q) => q.q)).filter((t) => t && !text.includes(t));
ok('the built pages match content.js (if not: node tools/release.mjs)', !missing.length, missing[0] || '');

const ids = C.projects.map((p) => p.id);
ok('project ids are unique', new Set(ids).size === ids.length);
ok('proof links lead somewhere', C.profile.proof.every((x) => ids.includes(x.project)));
ok('no em dashes in the copy', !JSON.stringify(C).includes('\u2014'));
ok('every link in the header is a page, in order', (() => {
  const hrefs = [...html.match(/<nav class="topbar__nav"[\s\S]*?<\/nav>/)[0].matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  return hrefs.join() === 'about/,research/,projects/,writing/,skills/,contact/' && hrefs.every((x) => existsSync(new URL(x + 'index.html', root)));
})());
ok('every project has a home, and its old address leads there', (() => {
  const w = {}; (0, eval)('(w)=>{' + html.match(/window\.oldLink = function[\s\S]*?\n      };/)[0].replace('window.', 'w.') + '}')(w);
  return C.projects.every((p) => { const to = (p.kind === 'software' ? 'projects/#' : 'research/#') + p.id; return w.oldLink('#/project/' + p.id) === to && w.oldLink('#project-' + p.id) === to && read(to.split('#')[0] + 'index.html').includes(`id="${p.id}"`); }) && w.oldLink('#main') === null;
})());

// A check that can't fail is worse than no check: every await in a test file
// must be inside an async function, and a Promise handed to p.eval must be
// awaited there too, or Chrome returns {} and the check always passes.
const unawaited = ['front.mjs', 'links.mjs', 'pages.mjs', 'desktop.mjs'].flatMap((f) => [...read(`tests/${f}`).matchAll(/p\.eval\(([^\n]*?)\)\); /g)]
  .filter((m) => /new Promise/.test(m[1]) && !/await new Promise/.test(m[1])).map((m) => `${f}: ${m[1].slice(0, 50)}`));
ok('every promise in a check is awaited', !unawaited.length, unawaited.join(' | '));

// ---- writing ----
let pages = {}; try { pages = build(); } catch (e) { ok('every post builds', false, e.message); }
const stale = Object.keys(pages).filter((f) => !existsSync(new URL(f, root)) || read(f) !== pages[f]);
ok('pages match their posts (if not: node tools/writing.mjs)', Object.keys(pages).length > 6 && !stale.length, stale.join(', '));
ok('no page without a post', !orphans().length, orphans().join(', '));
ok('no em dashes in the posts', !readdirSync(new URL('posts/', root)).some((f) => read('posts/' + f).includes('\u2014')));
const newest = JSON.parse(pages['js/posts.js']?.match(/= ([\s\S]*);/)?.[1] || '[]').slice(0, 3);
ok('front page lists the newest posts', newest.length > 0 && newest.every((p) => html.includes(`href="writing/${p.slug}/"`)));
ok('corrections and questions point at projects', [...C.corrections.items, ...C.questions.items].every((x) => ids.includes(x.project)));
// every address inside the made pages leads to a file that exists
const lost = Object.entries(pages).filter(([f]) => f.endsWith('.html') && f !== '404.html').flatMap(([f, t]) => [...t.matchAll(/(?:href|src)="(?!https?:|mailto:|data:|#)([^"#?]*)[^"]*"/g)]
  .map((m) => new URL(m[1] || './', new URL(f, root))).filter((u) => !existsSync(u.href.endsWith('/') ? new URL('index.html', u) : u)).map((u) => `${f}: ${u.pathname}`));
ok('links between pages lead somewhere', !lost.length, lost.slice(0, 3).join(', '));
// and a link to a spot on a page finds that spot
const spots = Object.entries({ ...pages, 'index.html': html }).filter(([f]) => f.endsWith('.html') && f !== '404.html').flatMap(([f, t]) => [...t.matchAll(/href="(?!https?:|mailto:|data:)([^"#?]*)#([\w-]+)"/g)]
  .map((m) => [new URL(m[1] ? new URL(m[1], new URL(f, root)) : new URL(f, root)), m[2]]).map(([u, id]) => [u.href.endsWith('/') ? new URL('index.html', u) : u, id]).filter(([u, id]) => !readFileSync(u, 'utf8').includes(`id="${id}"`)).map(([u, id]) => `${f}: ${u.pathname}#${id}`));
ok('and so do links to a spot on one', !spots.length, spots.slice(0, 3).join(', '));
ok('posts named in content.js exist', C.projects.every((p) => !p.post || existsSync(new URL(`posts/${p.post}.md`, root))));

// the desktop
const names = C.desktop.files.map((f) => f.name.toLowerCase());
ok('files on the desktop have their own names and some text', new Set(names).size === names.length && !names.includes('still_open.txt') && C.desktop.files.every((f) => f.text.length && f.text.every(Boolean)));
ok('desktop pictures lead somewhere', C.desktop.pictures.every((p) => p.alt && (p.href ? existsSync(new URL(p.href + 'index.html', root)) : ids.includes(p.project))));
let charts = null; try { charts = readCharts(); } catch (e) { ok('the 5x5s are in order', false, e.message); }
if (charts) ok('the 5x5s are in order', charts.every((c) => statSync(new URL(c.src, root)).size < 400000) && (!charts.length || html.includes(charts[0].src) || html.includes(charts[0].note.replace(/&/g, '&amp;'))), charts.length ? `newest ${charts[0].date}` : 'none yet');

const md = (t) => markdown(t, { image: (src) => ({ src, width: 1, height: 1 }), link: (x) => x, embed: (kind) => kind === 'demo' ? 'data-x' : '' }).html;
const breaks = (f) => { try { f(); return false; } catch { return true; } };
ok('markdown: the basics', md('## A *b*\n\n**c** `<d>` [e](/f_g_h) ~~i~~') === '<h2 id="a-b">A <em>b</em></h2>\n<p><strong>c</strong> <code>&lt;d&gt;</code> <a href="/f_g_h">e</a> <del>i</del></p>');
ok('markdown: HTML is text', !/<script|<img/.test(md('<script>x</script> <img src=x onerror=y>')));
ok('markdown: money is not math', !md('It cost $500 and made $2,500.').includes('<math'));
ok('markdown: snake_case and 2 * 3 * 4 stay as typed', md('a snake_case_name, 2 * 3 * 4') === '<p>a snake_case_name, 2 * 3 * 4</p>');
ok('markdown: nested list', md('- a\n  - b\n- c') === '<ul><li>a\n<ul><li>b</li></ul></li><li>c</li></ul>', JSON.stringify(md('- a\n  - b\n- c')));
ok('math: scripts and fractions', math('\\frac{a_1}{b^2}') === '<math><mfrac><mrow><msub><mi>a</mi><mn>1</mn></msub></mrow><mrow><msup><mi>b</mi><mn>2</mn></msup></mrow></mfrac></math>');
ok('math: braces and signs survive in a line', md('$\\{1,2\\}$ and $-1$').includes('<mo>{</mo><mn>1</mn>') && md('$-1$').includes('form="prefix"') && !md('$a-1$').includes('prefix'));
ok('markdown: small print', md('## Using C#').includes('Using C#</h2>') && md('[a](/b "c")').includes('title="c"') && md('***a***') === '<p><strong><em>a</em></strong></p>' && md('In\n2025. Then') === '<p>In\n2025. Then</p>' && md('- a\n\n  ```\n  x\n\n\n  y\n  ```').includes('x\n\n\ny'));
ok('mistakes stop the build', ['\\nope', '{a', 'x^', 'a}'].every((t) => breaks(() => math(t))) && ['```\nx', '::: demo x\ny', 'a[^1]', '[^1]: b', 'a[^1]\n\n[^1]: b\n\n  second', '![](x.png)', '# Title'].every((t) => breaks(() => md(t))));
// laying a post out, and ordering the list
const pic = '![a](x.png)';
ok('markdown: pair, wide and aside', /^<div class="pair"><figure>[\s\S]*<figure>/.test(md(`::: pair\n${pic}\n${pic}\n:::`)) && md(`::: wide\n${pic}\n:::`).startsWith('<div class="wide">') && /class="win aside"[\s\S]*side\.txt/.test(md('::: aside side.txt\nx\n:::')));
ok('and their mistakes stop the build', [`::: pair\n${pic}\n:::`, `::: pair\n${pic}\n${pic}\nx\n:::`, '::: wide\ntext\n:::', '::: aside\n\n:::', `::: wide name\n${pic}\n:::`, '::: nothing\nx\n:::'].every((t) => breaks(() => md(t))));
const post = (slug, more) => ({ slug, title: slug, summary: 's', date: '2026-01-01', topic: 'math', minutes: 1, ...more }), order = (list) => [...listing(list).matchAll(/data-k="([^"]+)"/g)].map((m) => m[1]).join();
ok('the list: pinned first, then newest first', order([post('c'), post('b'), post('a', { pin: true })]) === 'a,c,b');
ok('a series is a folder, first part first, where its newest part goes', order([post('d'), post('c', { series: 'S' }), post('b'), post('a', { series: 'S' })]) === 'd,a,c,b' && /files__group/.test(listing([post('b', { series: 'S' }), post('a', { series: 'S' })])) && !/files__group/.test(listing([post('a', { series: 'S' })])));
const day = { series: 'S', date: '2026-01-01' }, sorted = (list) => order(list.sort(newestFirst));
ok('parts published on one day keep their order', sorted([post('s-one', day), post('s-two', day)]) === 's-one,s-two' && sorted([post('s-two', { ...day, part: '2' }), post('s-three', { ...day, part: '3' }), post('s-one', { ...day, part: '1' })]) === 's-one,s-two,s-three');
ok('an aside can have a name with spaces, and a stray ::: stops the build', md('::: aside my note.txt\nx\n:::').includes('my note.txt') && breaks(() => md('x\n\n:::')));

console.log(bad ? `${bad} failed` : 'all passed');
