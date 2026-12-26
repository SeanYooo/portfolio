// Minimal driver for real, headed Google Chrome (no dependencies).
// import { launch } from './chrome.mjs'
// const b = await launch(); const p = await b.page({ width, height, dpr, mobile, reducedMotion, noWebGL });
// await p.goto(url); await p.eval('js'); await p.click(x,y); await p.key('Escape'); await p.shot('file.png'); await b.close();
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
const BIN = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ args = [], size = '1440,900' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'audit-chrome-'));
  const proc = spawn(BIN, [`--user-data-dir=${dir}`, '--remote-debugging-port=0', '--no-first-run',
    '--no-default-browser-check', `--window-size=${size}`,
    // keep rendering at full speed even if another window covers this one
    '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling',
    ...args, 'about:blank'], { stdio: 'ignore' });
  const pf = join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(pf); i++) await sleep(100);
  await sleep(150);
  const [port] = readFileSync(pf, 'utf8').split('\n');
  const base = `http://127.0.0.1:${port}`;

  async function page(o = {}) {
    const t = await (await fetch(`${base}/json/new?about:blank`, { method: 'PUT' })).json();
    const ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const wait = new Map(); const on = [];
    ws.onmessage = (m) => { const d = JSON.parse(m.data);
      if (d.id) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w.j(new Error(d.error.message)) : w.r(d.result); }
      else on.forEach((f) => f(d.method, d.params)); };
    const send = (method, params = {}) => new Promise((r, j) => { wait.set(++id, { r, j }); ws.send(JSON.stringify({ id, method, params })); });
    const log = [], net = new Map();
    on.push((m, p) => {
      if (m === 'Runtime.consoleAPICalled') log.push(`${p.type}: ${p.args.map((a) => a.value ?? a.description).join(' ')}`);
      if (m === 'Runtime.exceptionThrown') log.push('EXCEPTION: ' + (p.exceptionDetails.exception?.description || p.exceptionDetails.text));
      if (m === 'Log.entryAdded') log.push(`${p.entry.level}: ${p.entry.text} ${p.entry.url || ''}`);
      if (m === 'Network.responseReceived') net.set(p.requestId, { url: p.response.url, status: p.response.status, bytes: 0 });
      if (m === 'Network.loadingFinished' && net.has(p.requestId)) net.get(p.requestId).bytes = p.encodedDataLength;
    });
    for (const d of ['Page', 'Runtime', 'Network', 'Log']) await send(d + '.enable');
    const { width = 1440, height = 900, dpr = 2, mobile = false } = o;
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
    if (mobile) { await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36' }); }
    if (o.noCache) await send('Network.setCacheDisabled', { cacheDisabled: true });
    if (o.reducedMotion) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    if (o.noWebGL) await send('Page.addScriptToEvaluateOnNewDocument', { source:
      "const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)};" });
    if (o.cpu) await send('Emulation.setCPUThrottlingRate', { rate: o.cpu });          // e.g. 4 = 4x slower
    if (o.net) await send('Network.emulateNetworkConditions', { offline: false, ...o.net }); // {latency, downloadThroughput, uploadThroughput} bytes/s
    const p = {
      send, log, net,
      async goto(url, settle = 1500) { await send('Page.navigate', { url });
        for (let i = 0; i < 150; i++) { await sleep(100); if (await p.eval('document.readyState==="complete" && location.href!=="about:blank"').catch(() => 0)) break; }
        await sleep(settle); },
      async eval(expression) { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, replMode: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
      async move(x, y) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); },
      async click(x, y) { await p.move(x, y); await sleep(80);
        for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
      async tap(x, y) { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(50);
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
      async clickSel(sel) { const r = await p.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
        if (!r) throw new Error('no element ' + sel); await sleep(100); await p.click(...r); },
      async key(k, mods = 0) { const codes = { Escape: 27, Tab: 9, Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ' ': 32 };
        const e = { key: k, code: k === ' ' ? 'Space' : k.length === 1 ? (/\d/.test(k) ? 'Digit' + k : 'Key' + k.toUpperCase()) : k, windowsVirtualKeyCode: codes[k] || k.toUpperCase().charCodeAt(0), modifiers: mods };
        const text = k === 'Enter' ? '\r' : k.length === 1 ? k : undefined;
        await send('Input.dispatchKeyEvent', { type: 'keyDown', ...e, text }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...e }); },
      async wheel(x, y, deltaY) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY }); },
      async shot(file, { full = false } = {}) { mkdirSync(dirname(file), { recursive: true }); let extra = {};
        if (full) { const m = await send('Page.getLayoutMetrics'); const s = m.cssContentSize; extra = { captureBeyondViewport: true, clip: { x: 0, y: 0, width: s.width, height: s.height, scale: 1 / dpr } }; }
        const r = await send('Page.captureScreenshot', { format: file.endsWith('.jpg') ? 'jpeg' : 'png', ...(file.endsWith('.jpg') && { quality: 82 }), ...extra }); writeFileSync(file, Buffer.from(r.data, 'base64')); return file; },
      // frame times over `ms`: fps, median, p95, worst, share of frames over 25 ms
      async fps(ms = 4000) { return p.eval(`await new Promise(r=>{const t=[];let a=performance.now(),s=a;requestAnimationFrame(function f(n){t.push(n-a);a=n;n-s<${ms}?requestAnimationFrame(f):(t.shift(),t.sort((x,y)=>x-y),r({frames:t.length,fps:+(1000*t.length/t.reduce((x,y)=>x+y,0)).toFixed(1),median:+t[t.length>>1].toFixed(1),p95:+t[Math.floor(t.length*.95)].toFixed(1),worst:+t.at(-1).toFixed(1),over25:+(t.filter(x=>x>25).length/t.length).toFixed(3)}))})})`); },
      async bytes() { await sleep(200); const a = [...net.values()]; return { requests: a.length, kb: Math.round(a.reduce((s, x) => s + x.bytes, 0) / 1024) }; },
      async close() { await fetch(`${base}/json/close/${t.id}`); ws.close(); },
    };
    await fetch(`${base}/json/activate/${t.id}`);
    return p;
  }
  return { page, base, async close() { proc.kill(); await sleep(300); } };
}
/** Text that doesn't stand out enough from what's behind it, as "name ratio", or nothing. */
export const low = (within = 'body *') => `(()=>{const L=c=>{const v=c.map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},P=s=>{const m=s.match(/[\\d.]+/g).map(Number);return m.length>3&&m[3]===0?null:m},out=new Set();
 for(const e of document.querySelectorAll('${within}')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())||!e.getClientRects().length||e.closest('.sr-only,.skip-link,svg,script,:disabled'))continue;
 let q=e,bg=null;while(q&&!bg){bg=P(getComputedStyle(q).backgroundColor);q=q.parentElement}const c=getComputedStyle(e),a=L(P(c.color)),d=L(bg||[255,255,255]),r=(Math.max(a,d)+.05)/(Math.min(a,d)+.05);if(r<(parseFloat(c.fontSize)>=24?3:4.5))out.add((e.className||e.tagName)+' '+r.toFixed(2))}return[...out].join(', ')})()`;
