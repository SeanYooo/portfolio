import { readFileSync } from 'node:fs'; import { run } from './serve.mjs'; import { sleep, low } from './chrome.mjs';
// node tests/pages.mjs [looks|goes|lands]: the front page and the pages in the header, in real Chrome.
// Run the three parts separately to finish sooner.
const only = process.argv[2], S = new URL('./shots/', import.meta.url).pathname;
globalThis.window = {}; (0, eval)(readFileSync(new URL('../js/content.js', import.meta.url), 'utf8')); const C = window.CONTENT;
const pages = ['', ...Object.keys(C.pages).map((k) => k + '/')];
const place = (p) => (p.kind === 'software' ? 'projects/' : 'research/');
await run(async (b, U, ok) => {
  let p; const at = () => p.eval('location.href').then((x) => x.replace(U, ''));
  const near = (id) => p.eval(`(()=>{const t=document.getElementById('${id}'),top=t?Math.round(t.getBoundingClientRect().top):null,end=innerHeight+scrollY>=document.documentElement.scrollHeight-2;return{top,ok:top!==null&&(top>-5&&top<170||end&&top<innerHeight-100)}})()`);

  // ---- how they look: every page at every width, with everything opened ----
  if (!only || only === 'looks') await Promise.all(pages.map(async (u) => {
    for (const [w, h] of [[320, 640], [390, 844], [720, 900], [820, 1180], [844, 390], [1024, 768], [1100, 800], [1440, 900], [1920, 1080]]) {
      const p = await b.page({ width: w, height: h, dpr: 1, mobile: w < 800 || h < 500 }); await p.goto(U + u, 700);
      await p.eval("document.querySelectorAll('details').forEach(d=>d.open=true);(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=500){scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,30))}scrollTo({top:0,behavior:'instant'})})()"); await sleep(1500);
      const r = JSON.parse(await p.eval(`(()=>{const R=e=>e.getBoundingClientRect(),shown=e=>e.getClientRects().length;
        const wide=[...document.querySelectorAll('main *')].filter(e=>shown(e)&&R(e).right>${w + 1}&&!e.closest('pre,canvas,svg,.bt__stage,.sr-only')).map(e=>e.className||e.tagName).slice(0,3);
        const li=[...document.querySelectorAll('.radar li')].map(R),hit=li.some((a,i)=>li.slice(i+1).some(c=>a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom));
        const heads=[...document.querySelectorAll('main h1,main h2,main h3,main h4')].filter(shown).map(e=>+e.tagName[1]);
        const spill=[...document.querySelectorAll('.sheet__cell,.win')].filter(shown).some(c=>[...c.querySelectorAll('*')].some(e=>shown(e)&&R(e).right>R(c).right+2&&!e.closest('svg,canvas,pre,.sr-only,.bt__stage,.win__b')));
        return JSON.stringify({spill,over:document.documentElement.scrollWidth-${w},wide,hit,h1:heads.filter(x=>x===1).length,skip:heads.some((x,i)=>i&&x>heads[i-1]+1)})})()`));
      const bad = await p.eval(low()), err = p.log.filter((l) => /EXC|error/i.test(l));
      ok(`${u || 'home'} ${w}x${h}`, r.over <= 0 && !r.wide.length && !r.hit && !r.spill && r.h1 === 1 && !r.skip && !bad && !err.length, JSON.stringify(r) + bad + err.join('|'));
      if (w === 390 || w === 1440) await p.shot(`${S}page-${u.replace('/', '') || 'home'}-${w}.jpg`); await p.close();
    }
  }));
  if (only === 'looks') return;

  // ---- how you get around ----
  if (only !== 'lands') {
  p = await b.page({ dpr: 1 }); await p.goto(U, 700);
  const nav = await p.eval("[...document.querySelectorAll('.topbar__nav a')].map(a=>[a.textContent,a.getAttribute('href')])");
  ok('the header has six pages and no links to a spot on this one', nav.length === 6 && nav.every(([, h]) => /^\w+\/$/.test(h)), JSON.stringify(nav));
  for (const [name, href] of nav) {
    await p.eval(`[...document.querySelectorAll('.topbar__nav a')].find(a=>a.textContent==='${name}').click()`); await sleep(900);
    ok(`${name} is a page of its own`, await at() === href && await p.eval(`scrollY===0&&document.querySelectorAll('.topbar__nav [aria-current=page]').length===1&&document.querySelector('.topbar__nav [aria-current=page]').textContent==='${name}'&&document.title.startsWith('${name}')&&!!document.querySelector('main h1')`), await at());
  }
  await p.eval("history.back()"); await sleep(700); ok('Back returns to the page before', await at() === 'skills/', await at());
  for (const u of pages.slice(1)) {
    await p.goto(U + u, 500); await p.eval("document.querySelector('.win.is-on .win__b--x').click()"); await sleep(700); const shut = await at();
    await p.goto(U + u, 500); await p.eval("document.querySelector('.pg__end a:last-child').click()"); await sleep(700); const next = await at();
    ok(`${u} closes to the desktop, and leads on`, shut === '' && next === C.pages[u.slice(0, -1)].next.href, `${shut || 'home'}, ${next}`);
  }
  // addresses from when this was one page, and links to one project, after its demos have loaded
  const old = { '#/research': 'research/', '#research': 'research/', '#/projects': 'projects/', '#about': 'about/', '#/skills': 'skills/', '#/awards': 'skills/#awards', '#/cv': 'contact/', '#contact': 'contact/', '#/music': 'about/' };
  for (const x of C.projects) { old['#/project/' + x.id] = place(x) + '#' + x.id; old['#project-' + x.id] = place(x) + '#' + x.id; }
  await Promise.all(Object.entries(old).map(async ([from, to], k) => {
    await sleep((k % 6) * 250); const p = await b.page({ dpr: 1 }); await p.goto(U + from, 700); const got = (await p.eval('location.href')).replace(U, ''); ok(`old link ${from}`, got === to, got); await p.close();
  }));
  }
  if (only === 'goes') return;

  // ---- where links land, the portrait, and pages without scripts ----
  // one at a time: Chrome holds back demos in tabs that aren't in front
  for (const x of C.projects) for (const w of x.id === 'quakescape' || x.id === 'rerun' ? [1440, 390] : [1440]) {
    p = await b.page({ width: w, height: 850, dpr: 1, mobile: w < 800 }); await p.goto(`${U}${place(x)}#${x.id}`, 1900); const r = await near(x.id); ok(`${x.id} link lands ${w}px`, r.ok, r.top); await p.close();
  }
  p = await b.page({ dpr: 1 }); await p.goto(U + 'projects/', 700); await p.eval("document.querySelector('.shelf a[href=\"#quakescape\"]').click()"); await sleep(2600); let r = await near('quakescape');
  ok('a file on the page scrolls to its window, past two demos', r.ok, r.top);
  await p.eval("document.querySelector('#quakescape .win__b').click();scrollTo({top:0,behavior:'instant'});document.querySelector('.shelf a[href=\"#quakescape\"]').click()"); await sleep(1600);
  ok('and opens it if it was rolled up', (await near('quakescape')).ok && await p.eval("!document.querySelector('#quakescape .win').classList.contains('is-shut')"));
  await p.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 600, y: 500, deltaX: 0, deltaY: -900 }); await sleep(500); const y1 = await p.eval('scrollY'); await p.eval("document.dispatchEvent(new CustomEvent('demo:mounted'))"); await sleep(300);
  ok('once you scroll, nothing pulls you back', Math.abs(await p.eval('scrollY') - y1) < 5); await p.close();
  // the portrait
  p = await b.page({ dpr: 1 }); await p.goto(U + 'about/', 1700);
  // a pointer left on the picture would clear it, as it should: park it in the margin first
  await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 500 }); await sleep(700); const seen = "getComputedStyle(document.querySelector('.me canvas')).opacity";
  ok('the portrait starts in dots, two pixels wide', await p.eval(seen) === '1' && await p.eval("(()=>{const c=document.querySelector('.me canvas');return Math.abs(c.clientWidth/c.width-2)<0.02})()"));
  await p.eval("document.querySelector('.me__btn').focus()"); await p.key('Enter'); await sleep(800); ok('its button shows the photo', await p.eval(seen) === '0' && await p.eval("document.querySelector('.me__btn').textContent==='Show the dots'"));
  await p.key('Enter'); await sleep(800); ok('and brings the dots back', await p.eval(seen) === '1');
  ok('the chart uses the scores from the study', await p.eval("[...document.querySelectorAll('.radar li')].map(e=>e.innerText.replace(/\\s+/g,' ')).join()").then((t) => C.projects.find((x) => x.redock).redock.every((d) => t.includes(d.target) && t.includes(d.rerun.toFixed(1).replace('-', '−')))));
  await p.eval("document.querySelectorAll('.ex .win__b').forEach(b=>b.click())"); ok('the side pictures roll up to their bars', await p.eval("[...document.querySelectorAll('.ex')].every(e=>e.offsetHeight<45)"));
  await p.eval("[...document.querySelectorAll('.ex a')].find(a=>/strings/.test(a.textContent)).click()"); await sleep(1500); ok('Pluck the strings goes to the strings', (await near('win-strings-exe')).ok, await at()); await p.close();
  p = await b.page({ width: 390, height: 844, dpr: 1, mobile: true }); await p.goto(U + 'about/', 4000); ok('on a touch screen the photo clears by itself', await p.eval(seen) === '0'); await p.close();
  // without JavaScript, and on paper
  for (const [u, words] of [['about/', 'I picked CS because'], ['research/', 'MCL-1 came within 0.07'], ['projects/', '713 checks pass'], ['skills/', 'Valedictorian, STEM'], ['contact/', 'Saturdays and Sundays are free']]) {
    p = await b.page({ dpr: 1 }); await p.send('Emulation.setScriptExecutionDisabled', { value: true }); await p.send('Page.navigate', { url: U + u }); await sleep(900); await p.send('Emulation.setScriptExecutionDisabled', { value: false });
    const plain = await p.eval(`document.querySelector('main').innerText.includes('${words}')&&document.querySelectorAll('.topbar__nav a').length===6`); await p.goto(U + u, 700); await p.send('Emulation.setEmulatedMedia', { media: 'print' });
    ok(`${u} reads without JavaScript, and prints dark on white`, plain && await p.eval(`(()=>{const e=document.querySelector('main .win p'),c=getComputedStyle(e);return document.querySelector('main').innerText.includes('${words}')&&c.color==='rgb(0, 0, 0)'&&[...document.querySelectorAll('.years .is-in')].every(e=>getComputedStyle(e).backgroundImage!=='none')})()`)); await p.close();
  }
  // nothing jumps while a slow phone loads
  for (const u of ['about/', 'research/', 'projects/']) {
    p = await b.page({ width: 412, height: 915, dpr: 2, mobile: true, noCache: true, cpu: 4, net: { latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 } });
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__cls+=e.value}).observe({type:'layout-shift',buffered:true})" });
    await p.goto(U + u, 2500); const m = await p.eval('+__cls.toFixed(3)'); ok(`${u} layout shift under 0.1`, m < 0.1, m); await p.close();
  }
});
