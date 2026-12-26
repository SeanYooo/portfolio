import { run } from './serve.mjs'; import { sleep } from './chrome.mjs';
// node tests/links.mjs [links|room]: run the two halves separately to finish sooner
const only = process.argv[2];
await run(async (b, U, ok) => {
  const S = new URL('./shots/', import.meta.url).pathname; let p;
  if (only !== 'room') {
  p = await b.page({ dpr: 1 }); await p.goto(U + 'projects/', 800);
  await p.eval("document.querySelectorAll('details').forEach(d=>d.open=true)"); for (const id of ['tracker', 'erdos1045', 'quakescape']) { await p.eval(`document.getElementById('${id}').scrollIntoView({behavior:'instant'})`); await sleep(1300); }
  ok('four demos run on projects/', (await p.eval("[...document.querySelectorAll('.demo')].filter(d=>d.querySelector('button,input')).length")) === 4);
  // the space held for a demo is about what it needs, so the page doesn't move when one loads
  const held = await p.eval("[...document.querySelectorAll('.work__demo')].map(e=>e.firstChild.offsetHeight-parseFloat(getComputedStyle(e).minHeight))"); ok('a demo fits the space held for it', held.length === 3 && held.every((x) => Math.abs(x) < 60), held.join());
  await p.goto(U + 'research/', 800); await p.eval("document.querySelectorAll('details').forEach(d=>d.open=true)"); await sleep(1300); ok('and assay.exe on research/', (await p.eval("document.querySelectorAll('.sh__row').length")) === 4); await p.close();
  }
  if (only === 'links') return;
  p = await b.page({ dpr: 1 }); await p.goto(U, 800); await p.eval("document.getElementById('view-toggle').click()"); for (let i = 0; i < 60 && !(await p.eval("!!document.querySelector('.desk.is-ready')")); i++) await sleep(100); await sleep(1200);
  ok('room opens from the front page', await p.eval("!!document.querySelector('.desk.is-ready')")); await p.shot(S + 'room.jpg');
  for (const r of ['research', 'projects', 'project/photosynthesis', 'project/tracker', 'project/erdos1045', 'project/rerun', 'project/quakescape', 'skills', 'awards', 'about', 'cv', 'contact', 'music']) { await p.eval(`location.hash='#/${r}'`); await sleep(1100); const w = await p.eval("document.querySelector('#panel[open]')?.innerText.length||0"); if (/^project/.test(r)) ok('AI use stated in ' + r, await p.eval("/AI coding tools/.test(document.querySelector('#panel').innerText)")); if (/^project/.test(r)) await p.shot(S + 'pop-' + r.replace('/', '-') + '.jpg'); await p.eval('history.back()'); await sleep(700); ok('popup ' + r, w > 40 && !(await p.eval("!!document.querySelector('#panel[open]:not(.is-closing)')")), w); }
  await p.eval("document.getElementById('view-toggle').click()"); await sleep(600); ok('back to front page, canvas drawn', await p.eval("document.documentElement.dataset.view==='simple'&&document.querySelector('.peel__canvas').width>300")); await p.shot(S + 'back.jpg'); ok('no errors', !p.log.filter(l => /EXC|error/i.test(l)).length, p.log.join('|')); await p.close();
  p = await b.page({ dpr: 1 }); await p.goto(U + '?view=room', 5000); ok('direct room link is styled', await p.eval("!!document.querySelector('.desk.is-ready')&&getComputedStyle(document.querySelector('.intro')).display==='grid'")); ok('rerun link opens at the rerun', await p.eval("(location.hash='#/project/rerun',await new Promise(r=>setTimeout(()=>{const t=document.querySelector('.lab__after').getBoundingClientRect().top-document.querySelector('.inspect__body').getBoundingClientRect().top;r(t>-5&&t<60)},1500)))")); await p.eval('history.back()'); await sleep(800); ok('CV popup image', await p.eval("(location.hash='#/cv',await new Promise(r=>setTimeout(()=>r(document.querySelector('.doc__page')?.naturalWidth===910),1500)))")); await p.close();
  // leaving the room for the front page sticks: the address stops asking for the room, and so do later links
  p = await b.page({ dpr: 1 }); await p.goto(U + '?view=room', 4000); await p.eval("document.getElementById('view-toggle').click()"); await sleep(500);
  ok('leaving the room clears ?view=room', await p.eval("!/view=/.test(location.search)&&document.documentElement.dataset.view==='simple'"), await p.eval('location.href'));
  await p.eval("document.getElementById('view-toggle').click()"); await sleep(800); await p.goto(U + 'writing/', 500); await p.eval("document.querySelector('.topbar__name').click()"); await sleep(1500);
  ok('a link opens the front page even after a visit to the room', await p.eval("location.pathname==='/'&&document.documentElement.dataset.view==='simple'"), await p.eval('location.href+document.documentElement.dataset.view'));
  await p.send('Page.reload'); await sleep(1500); ok('and stays there on a reload', await p.eval("document.documentElement.dataset.view==='simple'"));
  await p.eval("document.getElementById('view-toggle').click()"); await sleep(800); await p.send('Page.reload'); await sleep(3500); ok('a reload stays in the room', await p.eval("document.documentElement.dataset.view==='desk'")); await p.close();
  // in the room the header opens popups; Writing is a page, so it leaves
  p = await b.page({ dpr: 1 }); await p.goto(U + '?view=room', 4500); await p.eval("document.querySelector('.topbar__nav [data-room=projects]').click()"); await sleep(1300);
  ok('in the room the header opens a popup', await p.eval("location.pathname==='/'&&location.hash==='#/projects'&&!!document.querySelector('#panel[open]')"), await p.eval('location.href')); await p.close();
  p = await b.page({ dpr: 1, noWebGL: true }); await p.goto(U + '?view=room#/project/rerun', 3000); ok('a room link without WebGL goes to the page', await p.eval("location.pathname==='/research/'&&location.hash==='#rerun'"), await p.eval('location.href')); await p.close();
  // the narrowest phones: nothing inside a popup may make the card wider than the screen
  for (const w of [320, 360]) {
    p = await b.page({ width: w, height: 640, dpr: 1, mobile: true }); await p.goto(U + '?view=room#/project/tracker', 4500);
    const r = await p.eval("(()=>{const c=document.querySelector('.inspect__card').getBoundingClientRect(),x=document.querySelector('.inspect__close').getBoundingClientRect();return{card:Math.round(c.width),closeR:Math.round(x.right),over:document.documentElement.scrollWidth-innerWidth}})()");
    ok(`popup fits ${w}px`, r.card <= w && r.closeR <= w && !r.over, JSON.stringify(r)); await p.shot(`${S}popup-${w}.jpg`); await p.close();
  }
  p = await b.page({ dpr: 1, noWebGL: true }); await p.goto(U + '?view=room', 2500); ok('no WebGL falls back', await p.eval("document.documentElement.dataset.view==='simple'&&!!document.querySelector('.peel__title')")); await p.shot(S + 'nowebgl.jpg');
});
