/*
 * release.mjs: run this before every push, whether you changed text, styles or code.
 *   node tools/release.mjs          write index.html and the pages in the header
 *   node tools/release.mjs --bump   the same, and raise ?v= so browsers fetch the new files
 *
 * The front page, about/, research/, projects/, skills/ and contact/ are built
 * by js/render.js in the browser. This opens each in Chrome, builds it once,
 * and saves the HTML in its file between <!--front--> and <!--/front-->. That is what search engines, link
 * previews and visitors without JavaScript read, and what everyone sees first.
 * Pictures are left out of the copy (their descriptions stay): a browser would
 * fetch them all at once, before it knows which ones are far down the page.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { run } from '../tests/serve.mjs';
import { content, save } from './writing.mjs';

const at = (f) => new URL('../' + f, import.meta.url);
save();   // the posts first: the front page lists the newest three
await run(async (b, url, ok) => {
  // index.html, and every page in the header that render.js builds
  const pages = [['home', 'index.html'], ...Object.keys(content().pages).map((k) => [k, `${k}/index.html`])];
  const made = await Promise.all(pages.map(async ([key, file]) => {
    const p = await b.page({ width: 1440, height: 900, dpr: 1 });
    await p.goto(url + (key === 'home' ? '' : key + '/'), 800);
    const html = await p.eval(`(()=>{const d=document.createElement('div');d.append(...Render.buildPage('${key}'));d.querySelectorAll('img[loading=lazy]').forEach(i=>i.removeAttribute('src'));return d.innerHTML})()`);
    await p.close();
    return [key, file, html];
  }));
  for (const [key, file, html] of made) {
    let s = readFileSync(at(file), 'utf8');
    const a = s.indexOf('<!--front-->') + 12, z = s.indexOf('<!--/front-->');
    if (a < 12 || z < a) throw new Error(file + ' has lost its <!--front--> markers');
    s = s.slice(0, a) + html + s.slice(z);
    if (key === 'home') {
      if (process.argv.includes('--bump')) { const v = +s.match(/\?v=(\d+)/)[1]; s = s.replaceAll(`?v=${v}`, `?v=${v + 1}`); }
      const d = new Date(), iso = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
      s = s.replace(/(<time id="updated" datetime=")[^<]*/, `$1${iso}">${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`);
    }
    writeFileSync(at(file), s);
    ok(`${file} written`, typeof html === 'string' && html.includes('<h1') && html.length > 2000, `${Math.round(html.length / 1024)} KB`);
  }
  save();   // again, because they take their header and version number from index.html
});
