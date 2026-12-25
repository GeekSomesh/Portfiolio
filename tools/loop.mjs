// The endless scroll as a visitor meets it. Usage: node tools/loop.mjs [wheel fast up keys links touch calm ...]      BASE=http://localhost:5180/
import { chromium } from 'playwright-core';
const base = process.env.BASE || 'http://localhost:5180/', b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--mute-audio'] });
const open = async (hash = '', opt = {}) => {
  const c = await b.newContext({ viewport: { width: 1536, height: 730 }, ...opt }), p = await c.newPage(), log = []; await p.routeWebSocket(/.*/, () => {}); p.on('pageerror', (e) => log.push('PAGE ' + String(e).slice(0, 300))); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(m.text().slice(0, 300)));
  await p.goto(base + '?capture' + hash); await p.waitForFunction(() => document.querySelector('#app.up canvas.on') && window.__stage, null, { timeout: 30000 }); await p.waitForTimeout(500);
  // Every set-back is noted with where it went from and to, in windows
  await p.evaluate(() => { window.__jumps = []; let y = scrollY; addEventListener('scroll', () => { if (Math.abs(scrollY - y) > innerHeight * 6) __jumps.push([+(y / innerHeight).toFixed(2), +(scrollY / innerHeight).toFixed(2)]); y = scrollY; }, { passive: true }); });
  return { c, p, log };
};
const see = (p) => p.evaluate(() => { const all = [...document.querySelectorAll('.stop')], y = scrollY + innerHeight * 0.45; let i = 0; all.forEach((s, k) => { if (s.offsetTop <= y) i = k; }); const w = window.__world.who.group; return { stop: all[i].id || 'copy', y: +(scrollY / innerHeight).toFixed(2), tick: document.querySelector('.hours [aria-current]').textContent, words: +all[i].querySelector('.pane').style.opacity, him: w.position.toArray().map((v) => +v.toFixed(1)).join(' '), jumps: __jumps.slice(), hash: location.hash }; });
const row = (o) => `${o.stop} at ${o.y}, tick "${o.tick}", words ${o.words}, he stands at ${o.him}, set back ${JSON.stringify(o.jumps)}${o.hash ? ', ' + o.hash : ''}`;
const jobs = {
  // Notch by notch from Contact into the first view, on to the first project, and up again
  async wheel() {
    const { p, log } = await open('#contact'), out = { start: row(await see(p)) }; await p.mouse.move(700, 600);
    for (let i = 0; i < 13; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(120); } out.after13 = row(await see(p)); await p.waitForTimeout(3600); out.rest = row(await see(p));
    for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(120); } await p.waitForTimeout(900); out.on = row(await see(p)); return { out, log };
  },
  // Without a pause, as with a free-spinning wheel: twice round the whole site
  async fast() { const { p, log } = await open(), out = {}; await p.mouse.move(700, 600); for (let i = 0; i < 260; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(16); } await p.waitForTimeout(900); const s = await see(p); out.end = row(s); out.rounds = s.jumps.length; return { out, log }; },
  // Up from the very top: not on the tail of a long scroll, but on a new push
  async up() {
    const { p, log } = await open('#soren'), out = {}; await p.mouse.move(700, 600); for (let i = 0; i < 25; i++) { await p.mouse.wheel(0, -100); await p.waitForTimeout(60); } await p.waitForTimeout(500); out.tail = row(await see(p));
    for (let i = 0; i < 11; i++) { await p.mouse.wheel(0, -100); await p.waitForTimeout(110); } await p.waitForTimeout(3700); out.push = row(await see(p)); return { out, log };
  },
  async keys() {
    const { p, log } = await open(), out = {}, key = async (k, n, ms, name) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k); await p.waitForTimeout(160); } await p.waitForTimeout(ms); out[name] = row(await see(p)); };
    await key('End', 1, 1500, 'End'); await key('PageDown', 2, 3700, 'PageDown twice'); await key('ArrowUp', 1, 500, 'ArrowUp'); await key('PageUp', 2, 3700, 'PageUp twice'); await key('Home', 1, 1500, 'Home'); return { out, log };
  },
  // The name in the top bar, pressed at Contact, goes on round; from elsewhere it cuts
  async links() {
    const { p, log } = await open('#contact'), out = {}; await p.click('.me'); await p.waitForTimeout(600); out.onTheWay = row(await see(p)); await p.waitForTimeout(3800); out.name = row(await see(p)); await p.locator('.hours a').nth(1).click(); await p.waitForTimeout(2600); out.next = row(await see(p));
    await p.locator('.hours a').nth(11).click(); await p.waitForTimeout(1200); out.last = row(await see(p)); await p.keyboard.press('Tab'); await p.waitForTimeout(300); out.tab = await p.evaluate(() => document.activeElement.textContent.slice(0, 30)); return { out, log };
  },
  // A finger: swipes with their momentum, set back only once the finger is off
  async touch() {
    const { p, c, log } = await open('#contact', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), out = { start: row(await see(p)) }, s = await c.newCDPSession(p);
    const drag = async (from, to, hold = 0) => { const pt = (y) => [{ x: 195, y }]; await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(from) }); for (let i = 1; i <= 12; i++) { await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(from + ((to - from) * i) / 12) }); await p.waitForTimeout(16); } if (hold) { await p.waitForTimeout(hold); out['finger still down'] = row(await see(p)); } await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    for (let i = 0; i < 3; i++) { await drag(760, 120, i === 2 ? 500 : 0); await p.waitForTimeout(200); } await p.waitForTimeout(3500); out.rest = row(await see(p)); return { out, log };
  },
  // The two sides of the seam, compared pixel by pixel with the motion paused: a finger keeps the page in the copy, then lets go
  async seam() {
    const out = {}, log = []; for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 730 }, hasTouch: true }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
      const o = await open('#contact', opt), { p } = o, s = await o.c.newCDPSession(p); await p.click('.still'); await p.mouse.move(5, 400); await p.waitForTimeout(300); const pt = [{ x: 200, y: 600 }]; await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
      await p.evaluate(() => { const e = document.querySelector('.again'); scrollTo({ top: e.offsetTop + innerHeight * 0.2, behavior: 'instant' }); }); await p.waitForTimeout(900); const y0 = await p.evaluate(() => scrollY), a = await p.screenshot({ path: `shots/seam-${name}-a.png` });
      await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(900); const y1 = await p.evaluate(() => scrollY), z = await p.screenshot({ path: `shots/seam-${name}-b.png` });
      const d = await p.evaluate(async ([a, z]) => { const get = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; }, [p, q] = [await get(a), await get(z)]; let most = 0, n = 0; for (let i = 0; i < p.length; i++) { const v = Math.abs(p[i] - q[i]); if (v > most) most = v; if (v > 2) n++; } return { largest: most, differing: n, of: p.length }; }, [a.toString('base64'), z.toString('base64')]);
      out[name] = { from: y0, to: y1, ...d }; log.push(...o.log); await o.c.close(); } return { out, log };
  },
  // Reduced motion: no leap, a fade
  async calm() { const { p, log } = await open('#contact', { reducedMotion: 'reduce' }), out = { start: row(await see(p)) }; await p.mouse.move(700, 600); for (let i = 0; i < 13; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(60); } await p.waitForTimeout(700); out.rest = row(await see(p)); return { out, log }; }
};
const pick = process.argv.slice(2); for (const [k, f] of Object.entries(jobs).filter(([k]) => !pick.length || pick.includes(k))) { const t = Date.now(); console.log(k, JSON.stringify(await f().catch((e) => 'FAILED ' + String(e).slice(0, 400)), null, 1), ((Date.now() - t) / 1000).toFixed(0) + ' s'); }
await b.close();
