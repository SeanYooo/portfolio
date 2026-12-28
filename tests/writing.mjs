import { readdirSync } from 'node:fs'; import { run } from './serve.mjs'; import { sleep, low } from './chrome.mjs';
// node tests/writing.mjs: the posts, the index, the corrections page and the strings, in real Chrome
// node tests/writing.mjs [pages|parts]: run the two halves separately to finish sooner
const only = process.argv[2];
const S = new URL('./shots/', import.meta.url).pathname;
const pages = ['writing/', 'still-open/', 'corrections/', 'launo/', '404.html', ...readdirSync(new URL('../posts/', import.meta.url)).filter((f) => f.endsWith('.md')).map((f) => `writing/${f.slice(0, -3)}/`)];
await run(async (b, U, ok) => {
  const post = U + 'writing/what-counts-as-proved/'; let p;
  if (only !== 'parts') await Promise.all(pages.map(async (u) => {
    for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1100, 800], [1440, 900], [1920, 1080]]) {
      const p = await b.page({ width: w, height: h, dpr: 1, mobile: w < 800 }); await p.goto(U + u, 500);
      await p.eval("(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=500){scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,30))}scrollTo({top:0,behavior:'instant'})})()"); await sleep(400);
      // against the width asked for: a phone's innerWidth grows to fit whatever overflows
      const over = await p.eval(`document.documentElement.scrollWidth-${w}`), wide = await p.eval(`[...document.querySelectorAll('main *')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>${w + 1}&&!e.closest('.table,.math,.code,svg,.sr-only')).map(e=>e.className||e.tagName).slice(0,3).join()`);
      const clash = await p.eval("(()=>{const n=[...document.querySelectorAll('.note')].map(e=>e.getBoundingClientRect());return n.some((a,i)=>n[i+1]&&a.bottom>n[i+1].top+1)})()");
      const bad = await p.eval(low()), err = p.log.filter((l) => /EXC|error/i.test(l));
      ok(`${u} ${w}px`, over <= 0 && !wide && !clash && !bad && !err.length, [wide, clash && 'notes overlap', bad, err.join('|')].filter(Boolean).join(' / '));
      if (w === 390 || w === 1440) await p.shot(`${S}${u.replace(/\W+/g, '-')}${w}.jpg`, { full: true }); await p.close();
    }
  }));
  if (only === 'pages') return;
  // things the posts so far don't have: neighboring notes, and a word wider than a phone
  for (const w of [390, 1440]) { p = await b.page({ width: w, height: 900, dpr: 1, mobile: w < 800 }); await p.goto(post, 500);
    ok(`crowded notes and long words ${w}px`, await p.eval(`(()=>{const n=document.querySelector('.note');for(let i=0;i<3;i++)n.after(n.cloneNode(true));document.querySelector('.post__body p').innerHTML='<code>'+'a_long_name'.repeat(12)+'</code>';document.querySelector('h1').textContent='Pneumono'.repeat(9);
      const r=[...document.querySelectorAll('.note')].map(e=>e.getBoundingClientRect());return r.length>3&&r.every((a,i)=>!r[i+1]||a.bottom<=r[i+1].top+1)&&document.documentElement.scrollWidth<=${w}})()`)); await p.close(); }
  p = await b.page({ dpr: 1 }); await p.send('Emulation.setScriptExecutionDisabled', { value: true }); await p.send('Page.navigate', { url: post }); await sleep(900); await p.send('Emulation.setScriptExecutionDisabled', { value: false });
  ok('a post reads in full without JavaScript', await p.eval("document.querySelector('.post__body').innerText.length>1500&&document.querySelector('.embed p').getClientRects().length>0")); await p.close();
  p = await b.page({ dpr: 1 }); await p.goto(U + 'writing/what-counts-as-proved/', 500); await p.eval("document.querySelector('.embed').scrollIntoView({behavior:'instant'})"); await sleep(900);
  ok('the demo loads inside a post', await p.eval("!!document.querySelector('.embed.is-live input[type=range]')"));
  await p.eval("document.getElementById('ref-1').click()"); await sleep(300); ok('a note link lands on its note', await p.eval("location.hash==='#note-1'&&!!document.querySelector('.note:target')")); await p.close();
  p = await b.page({ dpr: 1 }); await p.goto(U + 'writing/', 500); await p.eval("document.querySelector('.topbar__nav a[href=\"../research/\"]').click()"); await sleep(1000);
  ok('header links lead to the other pages', await p.eval("location.pathname==='/research/'&&!!document.querySelector('.wells')"), await p.eval('location.href')); await p.close();
  // the writing window: folders, tabs and the way out
  p = await b.page({ dpr: 1 }); await p.goto(U + 'writing/', 500); const seen = "[...document.querySelectorAll('.files li[data-topic]')].filter(e=>e.getClientRects().length).map(e=>e.dataset.topic)", total = await p.eval(seen + '.length');
  await p.eval("document.querySelector('.folders [data-topic=math]').click()"); await sleep(200);
  ok('a folder shows only its topic, and the address says so', await p.eval(`(()=>{const s=${seen};return s.length>0&&s.length<${total}&&s.every(t=>t==='math')&&location.search==='?topic=math'&&/ of ${total} pieces/.test(document.querySelector('[data-count]').textContent)&&document.querySelectorAll('.folders [aria-pressed=true]').length===1})()`), await p.eval("location.search+document.querySelector('[data-count]').textContent"));
  await p.eval("document.querySelector('.folders [data-topic=\\'\\']').click()"); ok('All brings them back', await p.eval(`${seen}.length===${total}&&!location.search`));
  await p.goto(U + 'writing/?topic=math', 500); ok('a link to a folder opens it', await p.eval(`${seen}.length<${total}&&${seen}.every(t=>t==='math')`));
  await p.goto(U + 'writing/?topic=nope', 500); ok('a folder that isn\'t there shows everything', await p.eval(`${seen}.length===${total}`));
  for (const [u, n] of [['writing/', 'writing'], ['still-open/', 'still_open.txt'], ['corrections/', 'wrong.log']]) { await p.goto(U + u, 300); ok(`${u} is the open tab, and closes to the front page`, await p.eval(`document.querySelector('.tabs [aria-current=page]').textContent==='${n}'&&document.querySelectorAll('.tabs [aria-current]').length===1&&new URL(document.querySelector('.win__b--x').href).pathname==='/'`)); } await p.close();
  // a post: easy to read, and it knows where you are
  p = await b.page({ dpr: 1 }); await p.goto(post, 700);
  const type = JSON.parse(await p.eval("(()=>{const w=document.createTreeWalker(document.querySelector('.post__body'),4),px=parseFloat(getComputedStyle(document.querySelector('.post__body p')).fontSize),per=[];for(const e of document.querySelectorAll('.post__body > p')){const lines=e.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight),r=document.createRange();if(lines<2.5)continue;const t=e.firstChild;if(t.nodeType!==3)continue;let n=0,y=null;for(let i=0;i<t.length;i++){r.setStart(t,i);r.setEnd(t,i+1);const b=r.getBoundingClientRect();if(y===null)y=b.top;if(b.top>y+8){per.push(n);n=0;y=b.top}n++}}per.sort((a,b)=>a-b);return JSON.stringify({px,line:per[per.length>>1]})})()"));
  ok('post text is 18px or more, 60 to 75 characters a line', type.px >= 18 && type.line >= 60 && type.line <= 75, JSON.stringify(type));
  const h = await p.eval("(()=>{const h=[...document.querySelectorAll('.post__body h2[id]')][1];h.scrollIntoView({behavior:'instant'});return h.id})()"); await sleep(400);
  ok('the ruler and the contents follow the reader', await p.eval(`(()=>{const h=document.getElementById('${h}');return document.querySelector('.ruler__at').textContent===h.textContent&&document.querySelector('.post__toc [aria-current]').hash==='#${h}'&&document.querySelectorAll('.ruler__track a.is-past').length===2&&h.getBoundingClientRect().top>document.querySelector('.ruler').getBoundingClientRect().bottom-2})()`));
  await p.eval("scrollTo({top:1e6,behavior:'instant'})"); await sleep(300); ok('and reach the end with them', await p.eval("document.querySelector('.ruler__head').style.left==='100%'")); await p.close();
  // the strings: nothing made until touched, then a drag plays every one it crosses
  p = await b.page({ dpr: 1 }); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__made=0;window.__played=0;const A=window.AudioContext;window.AudioContext=class extends A{constructor(){super();__made++}createBufferSource(){__played++;return super.createBufferSource()}}" });
  await p.goto(U, 1000); await p.eval("document.querySelector('.win--strings').scrollIntoView({block:'center',behavior:'instant'})"); await sleep(700); ok('six strings, and silence', await p.eval("document.querySelectorAll('.strings__row').length===6&&__made===0"));
  await p.eval("document.querySelector('.strings__neck').scrollIntoView({block:'center',behavior:'instant'})"); await sleep(300);
  const r = await p.eval("(()=>{const r=document.querySelector('.strings__neck').getBoundingClientRect();return[r.left+r.width/2,r.top+5,r.bottom-5]})()"), m = (type, y) => p.send('Input.dispatchMouseEvent', { type, x: r[0], y, button: 'left', buttons: 1, clickCount: 1 });
  await m('mousePressed', r[1]); await m('mouseMoved', (r[1] + r[2]) / 2); await m('mouseMoved', r[2]); await sleep(120); await p.shot(S + 'strings.jpg'); await m('mouseReleased', r[2]);
  ok('a fast strum plays all six once', await p.eval('__made===1&&__played===6'), await p.eval('__played'));
  await p.eval("document.querySelector('.strings__strum').click()"); await sleep(500); ok('the strum button plays all six', await p.eval('__played===12'), await p.eval('__played'));
  await p.eval("document.querySelectorAll('.strings__tab')[1].click();document.querySelector('.strings__row').focus()"); await p.key('Enter'); await sleep(100); ok('the bass plays from the keyboard', await p.eval("document.querySelectorAll('.strings__row').length===4&&__played===13"), await p.eval('__played')); await p.close();
  // on a phone a swipe over the strings scrolls, and a tap plays
  p = await b.page({ width: 390, height: 844, dpr: 1, mobile: true }); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__played=0;const A=window.AudioContext;window.AudioContext=class extends A{createBufferSource(){__played++;return super.createBufferSource()}}" });
  await p.goto(U + '?view=quick', 700); await p.eval("document.querySelector('.win--strings .win__b').click();document.querySelector('.strings__host').scrollIntoView({block:'center',behavior:'instant'})"); await sleep(900); await p.eval("document.querySelector('.strings__neck').scrollIntoView({block:'center',behavior:'instant'})"); await sleep(300);
  const y0 = await p.eval('scrollY'), at = await p.eval("(()=>{const r=document.querySelector('.strings__neck').getBoundingClientRect();return[r.left+r.width/2,r.bottom-20]})()"), touch = (type, y) => p.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: at[0], y }] });
  await touch('touchStart', at[1]); for (let d = 12; d < 220; d += 12) { await touch('touchMove', at[1] - d); await sleep(16); } await touch('touchEnd'); await sleep(500);
  ok('swiping over the strings scrolls and stays silent', await p.eval(`scrollY-${y0}>100&&__played===0`), await p.eval(`[scrollY-${y0},__played].join()`));
  await p.eval("document.querySelector('.strings__neck').scrollIntoView({block:'center',behavior:'instant'})"); await sleep(300); const q = await p.eval("(()=>{const r=document.querySelectorAll('.strings__row')[2].getBoundingClientRect();return[r.left+120,r.top+20]})()"); await p.tap(...q); await sleep(500);
  ok('a tap plays one string', await p.eval('__played===1'), await p.eval('__played')); await p.shot(S + 'strings-phone.jpg'); await p.close();
});
