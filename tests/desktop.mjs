import { run } from './serve.mjs'; import { sleep, low } from './chrome.mjs';
// node tests/desktop.mjs: the desktop on the front page, in real Chrome
const S = new URL('./shots/', import.meta.url).pathname;
const open = (name) => `[...document.querySelectorAll('.dtop__icons button')].find(b=>b.textContent==='${name}')`;
await run(async (b, U, ok) => {
  await Promise.all([[320, 640], [390, 844], [768, 1024], [1024, 768], [1100, 800], [1280, 720], [1440, 900], [1920, 1080]].map(async ([w, h]) => {
    const p = await b.page({ width: w, height: h, dpr: 1, mobile: w < 800 }); await p.goto(U, 1500);
    await p.eval("document.querySelector('.strings__host').scrollIntoView({behavior:'instant'})"); await sleep(700);
    const r = JSON.parse(await p.eval(`(()=>{const R=e=>e.getBoundingClientRect(),W=[...document.querySelectorAll('.win:not(.is-closed),.dtop__icons')].map(e=>[e.id||'icons',R(e)]),hit=[];
      W.forEach(([n,a],i)=>W.slice(i+1).forEach(([m,c])=>{if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)hit.push(n+'/'+m)}));
      const small=[...document.querySelectorAll('.dtop :is(button,.win__all a)')].filter(e=>e.getClientRects().length&&R(e).height<35).map(e=>e.className);
      const wide=[...document.querySelectorAll('.dtop *')].filter(e=>e.getClientRects().length&&R(e).right>${w}+1&&!e.closest('svg,.sr-only')).map(e=>e.className);
      return JSON.stringify({over:document.documentElement.scrollWidth-${w},hit,small,wide})})()`));
    await p.eval("document.querySelectorAll('.dtop__icons button[aria-controls]').forEach(b=>b.click())"); await sleep(500);
    const off = await p.eval(`[...document.querySelectorAll('.win--file')].filter(e=>{const r=e.getBoundingClientRect();return !r.width||r.left<0||r.right>${w}}).length`), bad = await p.eval(low('.dtop *')), over = await p.eval(`document.documentElement.scrollWidth-${w}`);
    ok(`desktop ${w}px`, r.over <= 0 && over <= 0 && !r.hit.length && !r.small.length && !r.wide.length && !off && !bad && !p.log.filter((l) => /EXC|error/i.test(l)).length, JSON.stringify({ ...r, off, bad, log: p.log }));
    await p.shot(`${S}desktop-${w}.jpg`); await p.close();
  }));
  let p = await b.page({ dpr: 1 }); await p.goto(U, 1200);
  const work = await p.eval("[...document.querySelectorAll('.win--work a')].map(a=>a.getAttribute('href'))"); ok('the work list has every project', work.length === 7 && work.every((x) => /^(projects|research)\/#[\w-]+$/.test(x)), work.join());
  ok('and leads to its page', await p.eval("setTimeout(()=>document.querySelector('.win--work a').click()),1") === 1 && await sleep(1200) === undefined && await p.eval("/^\\/(projects|research)\\/$/.test(location.pathname)"), await p.eval('location.href')); await p.goto(U, 1200);
  await p.eval("document.querySelector('.win--about').scrollIntoView({behavior:'instant'})");
  await p.eval(`${open('rabbit_hole.txt')}.focus()`); await p.key('Enter'); await sleep(500);
  ok('a file opens from the keyboard and takes focus', await p.eval("document.activeElement.id==='win-rabbit-hole-txt'&&document.activeElement.getClientRects().length>0"));
  await p.eval("document.querySelector('#win-rabbit-hole-txt .btn2').click()"); ok('pruning strikes the line out', await p.eval("!!document.querySelector('#win-rabbit-hole-txt del')&&/pruned/.test(document.querySelector('#win-rabbit-hole-txt [aria-live]').textContent)"));
  await p.eval("document.querySelector('#win-rabbit-hole-txt .btn2').click()"); ok('and puts it back', await p.eval("!document.querySelector('#win-rabbit-hole-txt del')"));
  await p.key('Escape'); await sleep(200); ok('Escape closes it, back to its icon', await p.eval(`document.activeElement===${open('rabbit_hole.txt')}&&document.activeElement.getAttribute('aria-expanded')==='false'`));
  await p.eval("document.querySelector('.win--about').scrollIntoView({block:'start',behavior:'instant'});scrollBy({top:-140,behavior:'instant'})"); await sleep(400);
  const at = await p.eval("(()=>{const r=document.querySelector('.win--about .win__name').getBoundingClientRect();return[r.left+r.width/2,r.top+8]})()"), m = (type, x, y) => p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 }), left = () => p.eval("Math.round(document.querySelector('.win--about').getBoundingClientRect().left)");
  const x0 = await left(); await m('mousePressed', ...at); await m('mouseMoved', at[0] + 80, at[1] + 30); const x1 = await left(); await m('mouseMoved', at[0] + 5000, at[1] + 30); const x2 = await left(); await m('mouseReleased', at[0] + 5000, at[1] + 30);
  ok('a window drags, and stays on the desktop', x1 - x0 === 80 && x2 < 1440 - 40 && await p.eval('document.documentElement.scrollWidth') <= 1440, [x0, x1, x2].join());
  await p.eval("document.querySelector('.dtop__tidy').click()"); ok('tidy up puts it back', await left() === x0);
  await p.eval("document.querySelector('.win--wrong .win__b').click()"); ok('a window rolls up', await p.eval("document.querySelector('.win--wrong').offsetHeight<45&&document.querySelector('.win--wrong .win__b').getAttribute('aria-expanded')==='false'"));
  // about_me starts as the window in use, so check that it really comes to the front
  let p2 = await b.page({ dpr: 1 }); await p2.goto(U, 1200); await p2.eval("document.querySelector('.win--about').scrollIntoView({block:'start',behavior:'instant'});scrollBy({top:-140,behavior:'instant'})"); await sleep(400);
  const q = await p2.eval("(()=>{const r=document.querySelector('.win--about .win__name').getBoundingClientRect();return[r.left+r.width/2,r.top+8]})()"), mm = (type, x, y) => p2.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 });
  await mm('mousePressed', ...q); await mm('mouseMoved', q[0] + 300, q[1] + 60); await mm('mouseReleased', q[0] + 300, q[1] + 60);
  ok('the first window dragged lies on top', await p2.eval("(()=>{const a=document.querySelector('.win--about').getBoundingClientRect(),o=document.querySelector('.win--writing').getBoundingClientRect();return !!document.elementFromPoint(o.left+20,Math.max(o.top,a.top)+20).closest('.win--about')})()")); await p2.shot(S + 'desktop-front.jpg');
  await p2.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false }); await sleep(500);
  ok('a dragged window comes home when the layout changes', await p2.eval("(()=>{const r=document.querySelector('.win--about').getBoundingClientRect();return r.left>=0&&r.right<=390})()"));
  ok('long file names wrap', await p2.eval("(()=>{document.querySelectorAll('.dtop__icons button').forEach(b=>b.lastChild.data='a_very_long_file_name_indeed.txt');return [...document.querySelectorAll('.win:not(.is-closed),.dtop__icons button')].every(e=>e.getBoundingClientRect().right<=390)})()")); await p2.close();
  // the small shallot follows the big one
  const sum = "(()=>{const c=document.querySelector('.dtop__bulb'),d=c.getContext('2d').getImageData(0,0,96,104).data;let n=0,s=0;for(let i=0;i<d.length;i+=4)if(d[i+3]){n++;s+=d[i+1]}return[n,Math.round(s/n)]})()", whole = await p.eval(sum);
  await p.eval("document.querySelector('.btn--sun').click()"); await p.eval("scrollTo({top:300,behavior:'instant'})"); await sleep(2200); await p.eval("document.querySelector('.win--about').scrollIntoView({behavior:'instant'})"); await sleep(400);
  const bare = await p.eval(sum); ok('peeling the shallot peels the small one', whole[0] > 1500 && bare[0] > 1000 && bare[1] - whole[1] > 20, JSON.stringify([whole, bare])); await p.shot(S + 'desktop-peeled.jpg');
  await p.eval(`${open('my_desk (3D)')}.click()`); await sleep(400); ok('my_desk opens the room', await p.eval("document.documentElement.dataset.view==='desk'")); await p.close();
  p = await b.page({ width: 390, height: 844, dpr: 1, mobile: true }); await p.goto(U + '?view=quick', 700); await p.eval("document.querySelector('.dtop__pics').scrollIntoView({block:'center',behavior:'instant'})"); await sleep(1800);
  ok('pictures clear on a touch screen', await p.eval("document.querySelectorAll('.dtop__pics .is-clear').length===3"));
  ok('the work list keeps my role on a phone', await p.eval("[...document.querySelectorAll('.win--work a.row')].every(a=>[...a.children].every(c=>c.offsetHeight>0))"));
  ok('two windows start rolled up on a phone', await p.eval("['strings','wrong'].every(n=>{const w=document.querySelector('.win--'+n);return w.offsetHeight<45&&w.querySelector('.win__b').getAttribute('aria-expanded')==='false'})"));
  await p.eval("document.querySelector('.win--strings .win__name').click();document.querySelector('.win--strings').scrollIntoView({behavior:'instant'})"); await sleep(900);
  ok('and a tap on the bar opens one', await p.eval("document.querySelectorAll('.strings__row').length===6&&document.querySelector('.win--strings').offsetHeight>200")); await p.close();
  for (const media of ['no JavaScript', 'print']) {
    p = await b.page({ dpr: 1 });
    if (media === 'print') { await p.goto(U, 900); await p.send('Emulation.setEmulatedMedia', { media: 'print' }); }
    else { await p.send('Emulation.setScriptExecutionDisabled', { value: true }); await p.send('Page.navigate', { url: U }); await sleep(1500); }
    const t = await p.eval("document.querySelector('.dtop').innerText"); ok(`every file reads with ${media}`, /Daddy Al/.test(t) && /Loki/.test(t) && /S100A8/.test(t) && !/Prune it/.test(t), t.length);
    if (media !== 'print') await p.shot(S + 'desktop-nojs.jpg', { full: true }); await p.close();
  }
});
