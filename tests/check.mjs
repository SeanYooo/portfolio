// Fast checks that need only Node: node tests/check.mjs
// Catches the mistakes that are easy to make by hand: a missing file, a
// forgotten version number, a module left out of the import map, a front page
// in index.html that no longer matches content.js.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
let bad = 0; const ok = (name, pass, info = '') => { if (!pass) { bad++; process.exitCode = 1; } console.log(pass ? 'PASS' : 'FAIL', name, info); };

globalThis.window = {}; (0, eval)(read('js/content.js'));
const C = window.CONTENT, html = read('index.html');

const versions = new Set([...html.matchAll(/\?v=(\d+)/g)].map((m) => m[1]));
ok('one version number', versions.size === 1, [...versions].join(', '));

const css = ['base', 'front', 'desk', 'inspect', 'demos'].map((n) => read(`css/${n}.css`)).join('\n');
// the stylesheets reach assets too, the fonts above all
const files = [...(JSON.stringify(C) + html + css).matchAll(/assets\/[\w./-]+\.\w+/g)].map((m) => m[0]);
const gone = [...new Set(files)].filter((f) => !existsSync(new URL(f, root)));
ok('every asset exists', !gone.length, gone.join(', '));

const modules = ['desk3d', 'demos'].flatMap((d) => readdirSync(new URL(`js/${d}/`, root)).map((f) => `${d}/${f}`));
const unlisted = modules.filter((m) => !html.includes(`"${m}"`));
ok('every module is in the import map', !unlisted.length, unlisted.join(', '));

const text = html.slice(html.indexOf('<!--front-->'), html.indexOf('<!--/front-->')).replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').replaceAll('&nbsp;', '\u00a0');
const missing = C.projects.flatMap((p) => [p.title, p.pitch, p.part, p.outcome, p.note]).concat(C.profile.hero, C.profile.about, C.projectsNote).filter((t) => t && !text.includes(t));
ok('index.html matches content.js (if not: node tools/release.mjs)', !missing.length, missing[0] || '');

const ids = C.projects.map((p) => p.id);
ok('project ids are unique', new Set(ids).size === ids.length);
ok('proof links lead somewhere', C.profile.proof.every((x) => ids.includes(x.project)));
ok('no em dashes in the copy', !JSON.stringify(C).includes('\u2014'));
ok("header links work without scripts", (() => {
  // the links in the header must point at ids that exist in the built page,
  // or a browser with no JavaScript has nothing to scroll to
  const nav = html.match(/<nav class="topbar__nav"[\s\S]*?<\/nav>/)[0];
  const hrefs = [...nav.matchAll(/href="#([\w-]+)"/g)].map((m) => m[1]);
  const missing = hrefs.filter((id) => !html.includes(`id="${id}"`));
  return hrefs.length === 6 && !missing.length;
})(), "nav links and their targets");

console.log(bad ? `${bad} failed` : 'all passed');

// A check that can't fail is worse than no check: every await in a test file
// must be inside an async function, and a Promise handed to p.eval must be
// awaited there too, or Chrome returns {} and the check always passes.
const unawaited = ['front.mjs', 'links.mjs'].flatMap((f) => [...read(`tests/${f}`).matchAll(/p\.eval\(([^\n]*?)\)\); /g)]
  .filter((m) => /new Promise/.test(m[1]) && !/await new Promise/.test(m[1])).map((m) => `${f}: ${m[1].slice(0, 50)}`));
ok('every promise in a check is awaited', !unawaited.length, unawaited.join(' | '));
