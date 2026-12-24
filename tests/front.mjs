import { run } from './serve.mjs'; import { sleep } from './chrome.mjs';
const phone = { width: 412, height: 915, dpr: 2, mobile: true };
// node tests/front.mjs [layout|motion]: run the two halves separately to finish sooner
const only = process.argv[2];
await run(async (b, U, ok) => {
  const S = new URL('./shots/', import.meta.url).pathname; let p;
  if (only !== 'motion') for (const [w, h] of [[320, 640], [360, 640], [412, 915], [768, 1024], [1024, 768], [1440, 900], [844, 390]]) {
    p = await b.page({ width: w, height: h, dpr: 1, mobile: w < 800 || h < 500 }); await p.goto(U, 1600);
    await p.eval("document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelector('.btn--sun').click()"); await sleep(1300);
    const r = await p.eval(`(()=>{const over=document.documentElement.scrollWidth-innerWidth;const wide=[...document.querySelectorAll('#simple *')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>innerWidth+1&&!e.closest('pre,canvas,.bt__stage,.peel__canvas,svg')).map(e=>e.className||e.tagName).slice(0,4);return{over,wide}})()`);
    ok(`no sideways scroll ${w}x${h}`, r.over <= 0 && !r.wide.length, JSON.stringify(r)); ok(`no errors ${w}`, !p.log.filter(l => /EXC|error/i.test(l)).length, p.log.join('|')); await p.shot(`${S}w${w}.jpg`); await p.close();
  }
  if (only === 'layout') return;
  p = await b.page({ dpr: 1 }); await p.goto(U, 1500);
  ok('no room files on the front page', ![...p.net.values()].some(x => /desk\.css|inspect\.css|caveat/.test(x.url)));
  ok('three.js not loaded', ![...p.net.values()].some(x => /three|desk3d/.test(x.url))); ok('front page is default', await p.eval("document.documentElement.dataset.view==='simple'"));
  const peeled = "document.querySelector('.peel').classList.contains('is-peeled')";
  const box = await p.eval("(()=>{const r=document.querySelector('.peel__canvas').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()");
  await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box[0], y: box[1], button: 'left', clickCount: 1 });
  for (let i = 0; i < 25; i++) { await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box[0] + i * 12, y: box[1] + i * 5, button: 'left', buttons: 1 }); await sleep(16); if (i === 14) await p.shot(S + 'mid-peel.jpg'); }
  await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box[0] + 300, y: box[1] + 120, button: 'left', clickCount: 1 }); await sleep(1600); ok('mouse drag peels', await p.eval(peeled));
  await p.eval("document.querySelector('.peel__again').focus()"); await p.key('Enter'); await sleep(900); ok('put the skin back + focus moves', !(await p.eval(peeled)) && await p.eval("document.activeElement.textContent==='Peel it'"));
  await p.key('Enter'); await sleep(1700); ok('keyboard peels + focus moves', await p.eval(peeled) && await p.eval("document.activeElement.className==='peel__again'"));
  ok('peel result announced', /92\.78/.test(await p.eval("document.querySelector('.peel [aria-live]').textContent")));
  const fr = await p.fps(1500); ok('idle fps', fr.fps > 55, JSON.stringify(fr));
  await p.eval("document.querySelector('.btn--sun')&&document.querySelector('.peel__again').click()"); await sleep(1200); await p.eval("document.querySelector('.btn--sun').click()"); const f2 = await p.fps(1300); ok('fps while peeling', f2.fps > 55, JSON.stringify(f2));
  await p.eval("document.querySelectorAll('.wells__pick button')[3].scrollIntoView({block:'center',behavior:'instant'})"); await sleep(400); await p.eval("document.querySelectorAll('.wells__pick button')[3].click()"); const f3 = await p.fps(1300); await sleep(600); await p.shot(S+'wells.jpg'); ok('picking a protein', /^IL-22, reported as −8.4.*rerun gave −6.77/.test(await p.eval("document.querySelector('.wells__say').textContent")), JSON.stringify(f3)); await p.close();
  p = await b.page(phone); await p.goto(U, 1500); const t = async (type, x, y) => p.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await t('touchStart', 90, 260); for (let x = 100; x < 390; x += 12) { await t('touchMove', x, 262); await sleep(16); } await t('touchEnd'); await sleep(1700); ok('touch drag peels', await p.eval(peeled)); await p.close();
  p = await b.page(phone); await p.goto(U, 1500); await p.shot(S + 'phone-1.jpg'); ok('facts visible on first phone screen', await p.eval("document.querySelector('.peel .proof li').getBoundingClientRect().bottom<innerHeight"));
  await t('touchStart', 200, 330); for (let y = 320; y > 100; y -= 12) { await t('touchMove', 200, y); await sleep(16); } await t('touchEnd'); await sleep(700); ok('vertical swipe on shallot still scrolls', await p.eval('scrollY>50'), await p.eval('scrollY')); await p.close();
  p = await b.page(phone); await p.goto(U, 900); await p.eval("document.querySelector('.wells__pick').scrollIntoView({block:'end',behavior:'instant'})"); await sleep(300); await p.eval("document.querySelector('.wells__pick button').click()"); await sleep(1700); await p.shot(S+'wells-phone.jpg'); await p.close();
  p = await b.page({ dpr: 1, reducedMotion: true }); await p.goto(U, 1500); await p.eval("document.querySelector('.btn--sun').click()"); await sleep(200); ok('reduced motion peels at once', await p.eval(peeled)); await p.shot(S + 'reduced.jpg');
  await p.eval("document.querySelector('.wells__canvas').scrollIntoView({block:'center'})"); await sleep(500); ok('reduced motion wells', /S100A8/.test(await p.eval("document.querySelector('.wells__say').textContent"))); await p.close();
  // laptop: the three facts fit, before and after peeling
  p = await b.page({ width: 1366, height: 768, dpr: 1 }); await p.goto(U, 1500); const fits = "document.querySelector('.peel .proof').getBoundingClientRect().bottom<=innerHeight+16";
  ok('facts fit a 1366x768 laptop', await p.eval(fits)); await p.eval("document.querySelector('.btn--sun').click()"); await sleep(1700); ok('still fit once peeled', await p.eval(fits), await p.eval("document.querySelector('.peel .proof').getBoundingClientRect().bottom")); await p.shot(S + 'laptop-peeled.jpg'); await p.close();
  // the rerun chart: seven rows, numbers that match content.js
  p = await b.page({ dpr: 1 }); await p.goto(U + '#/project/rerun', 1200); ok('rerun chart', await p.eval("document.querySelectorAll('.redock li').length===7&&/MCL-1.*8\\.2.*8\\.13/.test(document.querySelector('.redock li.is-match').textContent)")); await p.shot(S + 'rerun.jpg'); await p.close();
  // no JavaScript: the text is still there
  p = await b.page({ dpr: 1 }); await p.send('Emulation.setScriptExecutionDisabled', { value: true }); await p.send('Page.navigate', { url: U }); await sleep(1500); await p.shot(S + 'nojs.jpg'); await p.send('Emulation.setScriptExecutionDisabled', { value: false }); ok('readable without JavaScript', await p.eval("/713 checks pass/.test(document.getElementById('simple').innerText)")); await p.close();

  // every character the page uses has to come from the page's own fonts
  p = await b.page({ dpr: 1 }); await p.goto(U, 2500);
  const gl = await p.eval(`await (async()=>{
    const txt = document.body.innerText, set = [...new Set(txt)].filter(c => c.codePointAt(0) > 127 && c !== '\\u00a0');
    const out = {};
    for (const [f, sel] of [['Inter', 'body'], ['Fraunces', 'h2']]) {
      for (const ch of set) { try { await document.fonts.load('400 48px "' + f + '"', ch); } catch (e) {} }
      const c = document.createElement('canvas').getContext('2d');
      out[f] = set.filter((ch) => { c.font = '400 48px "' + f + '", monospace'; const a = c.measureText(ch).width;
        c.font = '400 48px monospace'; return a === c.measureText(ch).width; }).join('');
    }
    out.n = set.length; return JSON.stringify(out)})()`);
  const g = JSON.parse(gl);
  // Fraunces sets the headings only, so it is checked against what headings use
  const heads = await p.eval("[...new Set([...document.querySelectorAll('h1,h2,h3')].map(e=>e.innerText).join(''))].filter(c=>c.codePointAt(0)>127).join('')");
  ok('the fonts cover every character on the page', !g.Inter && ![...heads].some((c) => g.Fraunces.includes(c)), `${g.n} non-ascii, Inter misses "${g.Inter}", headings use "${heads}" and Fraunces misses "${g.Fraunces}"`);
  await p.close();

  // printed: the rerun chart is backgrounds and borders, which print stylesheets usually drop
  p = await b.page({ dpr: 1 }); await p.goto(U, 2500); await p.send('Emulation.setEmulatedMedia', { media: 'print' });
  const pr = await p.eval(`(()=>{const q=s=>document.querySelector(s),bg=e=>getComputedStyle(e).backgroundColor;
    return JSON.stringify({gap:bg(q('.redock__gap')),gapW:Math.round(q('.redock__gap').getBoundingClientRect().width),dot:bg(q('.redock__plot .redock__new')),key:bg(q('.redock__key .redock__new')),name:getComputedStyle(q('.topbar__name')).color})})()`);
  const pv = JSON.parse(pr);
  ok('printing keeps the rerun chart', ![pv.gap, pv.dot, pv.key].some((c) => /, 0\)$/.test(c)) && pv.gapW > 0 && pv.name === 'rgb(0, 0, 0)', pr);
  await p.close();

  // with no JavaScript the header links have to work on their own
  p = await b.page({ dpr: 1 }); await p.send('Emulation.setScriptExecutionDisabled', { value: true });
  await p.send('Page.navigate', { url: U + '#contact' }); await sleep(1800);
  await p.send('Emulation.setScriptExecutionDisabled', { value: false });
  const nj = JSON.parse(await p.eval("JSON.stringify({y:Math.round(scrollY),top:Math.round(document.getElementById('contact').getBoundingClientRect().top),h:innerHeight})"));
  // it lands lower than it should: the page reflows when the webfont swaps in
  // and, with no script, nothing scrolls a second time
  ok('a header link works with no JavaScript', nj.y > 400 && nj.top > -10 && nj.top < nj.h - 150, JSON.stringify(nj));
  await p.close();
  // layout shift and size on a slow phone
  p = await b.page({ ...phone, noCache: true, cpu: 4, net: { latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 } }); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__cls=0;window.__lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__cls+=e.value}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})" });
  await p.goto(U, 2500); const m = await p.eval('({cls:+__cls.toFixed(3),lcp:Math.round(__lcp)})'); ok('phone layout shift under 0.1', m.cls < 0.1, JSON.stringify({ ...m, ...(await p.bytes()) })); await p.close();
});
