// Shared helper: opens the game in headless Chrome with Three.js served from node_modules.
import { chromium } from 'playwright'; import { serve } from './serve.mjs'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
export async function open({ port = 8123, w = 1280, h = 720, mobile = false, query = 'still', init } = {}) {
  const s = serve(port), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1 }), p = await c.newPage(), errors = [];
  p.on('pageerror', e => errors.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/**', r => { const f = path.join(root, 'node_modules/three', r.request().url().split('three@0.180.0/')[1]); r.fulfill({ body: fs.readFileSync(f), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }); }); await p.route('https://fonts.g*/**', r => r.abort());
  if (init) await p.addInitScript(init); await p.goto(`http://127.0.0.1:${port}/?${query}`); await p.waitForFunction(() => window.game?.ready, null, { timeout: 120000 }).catch(e => { console.log(errors); throw e; });
  return { p, errors, close: async () => { await b.close(); s.close(); } };
}
