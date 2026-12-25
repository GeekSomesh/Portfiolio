// Behaviour checks: switching between previews, reduced motion, keyboard order, links, and a browser without WebGL.
import { chromium } from 'playwright-core';
import { createHash } from 'node:crypto';
const base = process.env.BASE || 'http://127.0.0.1:5190/', b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const open = async (hash, opt = {}, query = '') => { const c = await b.newContext({ viewport: { width: 1280, height: 800 }, ...opt }), p = await c.newPage(), log = []; await p.routeWebSocket(/.*/, () => {}); p.on('pageerror', (e) => log.push('PAGE ' + String(e).slice(0, 300))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.text().slice(0, 300)); }); if (opt.init) await p.addInitScript(opt.init); await p.goto(base + query + '#' + hash); return { p, log, c }; };
const jobs = {
  async switching() {
    const { p, log } = await open('compare'), heap = []; await p.waitForSelector('#bar a');
    for (const name of ['A', 'B', 'C', 'Compare', 'A', 'B', 'C', 'Compare', 'A', 'B', 'C', 'Compare']) {
      await p.click(`#bar a:text-is("${name}")`); await p.waitForTimeout(1300);
      const s = await p.evaluate(() => { globalThis.gc?.(); return { canvases: document.querySelectorAll('canvas').length, cls: document.getElementById('app').className, y: scrollY, mb: Math.round(performance.memory.usedJSHeapSize / 1e6), now: document.querySelector('#bar [aria-current]').textContent }; });
      if (s.now !== name || s.canvases !== (name === 'Compare' ? 0 : 1) || s.y) log.push(`WRONG after ${name}: ${JSON.stringify(s)}`); heap.push(name[0] + s.mb);
    }
    return { heapMB: heap.join(' '), log };
  },
  // Clicking on before a preview has finished loading must not leave anything behind.
  async hasty() {
    const { p, log } = await open('compare'); await p.waitForSelector('#bar a'); let n = 0;
    for (const gap of [15, 60, 140, 320, 600]) for (const name of ['A', 'B', 'C', 'B', 'A', 'C']) { await p.evaluate((h) => { location.hash = h; }, name.toLowerCase()); n++; await p.waitForTimeout(gap); }
    for (const last of ['b', 'compare', 'c']) { await p.evaluate((h) => { location.hash = h; }, last); await p.waitForTimeout(2600); const s = await p.evaluate(() => ({ all: document.querySelectorAll('canvas').length, on: document.querySelectorAll('canvas.on').length, cls: document.getElementById('app').className, h1: document.querySelectorAll('h1').length, notes: document.querySelectorAll('.note').length })); const want = last === 'compare' ? 0 : 1; if (s.all !== want || s.on !== want || s.h1 !== 1 || s.notes || !s.cls.endsWith(last)) log.push('WRONG on ' + last + ' ' + JSON.stringify(s)); }
    return { switches: n + 3, log };
  },
  async calm() {
    const out = {};
    await Promise.all(['a', 'b', 'c'].map(async (h) => { const { p, log } = await open(h, { reducedMotion: 'reduce' }, '?capture'); await p.waitForFunction(() => window.__stage); await p.waitForTimeout(2500); const shot = async () => createHash('md5').update(await p.screenshot()).digest('hex'); const x = await shot(); await p.waitForTimeout(1200); out[h] = (x === (await shot()) ? 'still' : 'MOVES') + (log.length ? ' ' + log : ''); }));
    return out;
  },
  async keys() {
    const out = {};
    for (const h of ['compare', 'a', 'b', 'c']) { const { p, c } = await open(h); await p.waitForSelector('#app a'); await p.waitForTimeout(900); const seq = []; for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); const t = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return (e.getAttribute('aria-label') || e.textContent || e.placeholder || e.tagName).trim().slice(0, 26) + (s.outlineStyle === 'none' && s.boxShadow === 'none' && !e.closest(':focus-within')?.matches('.field') ? ' (NO RING)' : '') + (r.bottom < 0 || r.top > innerHeight || r.width < 2 ? ' (OFFSCREEN)' : ''); }); if (!t || (seq.length && t === seq[0])) break; seq.push(t); } out[h] = seq.join(' > '); await c.close(); }
    return out;
  },
  async links() { const out = {}; for (const h of ['compare', 'a', 'b', 'c']) { const { p, c } = await open(h); await p.waitForSelector('#app a'); await p.waitForTimeout(600); out[h] = await p.evaluate(() => [...new Set([...document.querySelectorAll('#app a')].map((a) => a.href.replace(location.origin, '')))]); await c.close(); } return out; },
  async noWebGL() { const out = {}; await Promise.all(['a', 'b', 'c'].map(async (h) => { const { p } = await open(h, { init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : g.call(this, t, ...r); }; } }); await p.waitForTimeout(1500); out[h] = (await p.evaluate(() => document.getElementById('app').innerText)).slice(0, 120).replace(/\n+/g, ' / '); })); return out; }
};
const pick = process.argv.slice(2); await Promise.all(Object.entries(jobs).filter(([k]) => !pick.length || pick.includes(k)).map(async ([k, f]) => console.log(k, JSON.stringify(await f().catch((e) => 'FAILED ' + String(e).slice(0, 300)), null, 1))));
await b.close();
