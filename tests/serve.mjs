import { spawn } from 'node:child_process'; import { launch, sleep } from './chrome.mjs';
export async function run(fn) { const port = 9000 + Math.floor(Math.random() * 900);
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '-d', new URL('../', import.meta.url).pathname], { stdio: 'ignore' }); await sleep(600); const b = await launch();
  let bad = 0; const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(pass ? 'PASS' : 'FAIL', name, info); };
  try { await fn(b, `http://127.0.0.1:${port}/`, ok); } catch (e) { bad++; console.log('ERROR', e.message); } finally { await b.close(); srv.kill(); } console.log(bad ? bad + ' failed' : 'all passed'); process.exitCode = bad ? 1 : 0; }
