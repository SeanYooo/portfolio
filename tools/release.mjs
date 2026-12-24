/*
 * release.mjs: run this before every push, whether you changed text, styles or code.
 *   node tools/release.mjs          write the front page into index.html
 *   node tools/release.mjs --bump   the same, and raise ?v= so browsers fetch the new files
 *
 * The front page is built by js/render.js in the browser. This opens the site
 * in Chrome, builds the same sections once, and saves their HTML in index.html
 * between <!--front--> and <!--/front-->. That is what search engines, link
 * previews and visitors without JavaScript read, and what everyone sees first.
 * Pictures are left out of the copy (their descriptions stay): a browser would
 * fetch them all at once, before it knows which ones are far down the page.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { run } from '../tests/serve.mjs';

const file = new URL('../index.html', import.meta.url);
await run(async (b, url, ok) => {
  const p = await b.page({ width: 1440, height: 900, dpr: 1 });
  await p.goto(url, 800);
  const html = await p.eval("(()=>{const d=document.createElement('div');d.append(...Render.buildFront());d.querySelectorAll('img[loading=lazy]').forEach(i=>i.removeAttribute('src'));return d.innerHTML})()");
  await p.close();
  let s = readFileSync(file, 'utf8');
  const a = s.indexOf('<!--front-->') + 12, z = s.indexOf('<!--/front-->');
  if (a < 12 || z < a) throw new Error('index.html has lost its <!--front--> markers');
  s = s.slice(0, a) + html + s.slice(z);
  if (process.argv.includes('--bump')) { const v = +s.match(/\?v=(\d+)/)[1]; s = s.replaceAll(`?v=${v}`, `?v=${v + 1}`); }
  writeFileSync(file, s);
  ok('front page written', html.includes('id="project-tracker"'), `${Math.round(html.length / 1024)} KB, v=${s.match(/\?v=(\d+)/)[1]}`);
});
