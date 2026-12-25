// Does any line of text lie on something? Measures how bright and how uneven the picture is behind every line, at every stop.
// Usage: node tools/under.mjs 1536x730 1366x650 ...      prints the lines that do not lie on calm sky, water or shade
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--mute-audio'] });
for (const arg of process.argv.slice(2)) {
  const touch = arg.endsWith('t'), [width, height] = arg.replace('t', '').split('x').map(Number), p = await (await b.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' })).newPage(); await p.routeWebSocket(/.*/, () => {}); p.on('pageerror', (e) => console.log('PAGE', String(e).slice(0, 300)));
  await p.goto((process.env.BASE || 'http://localhost:5180/') + '?capture'); await p.waitForFunction(() => window.__stage, null, { timeout: 30000 }); await p.waitForTimeout(500); const n = await p.evaluate(() => document.querySelectorAll('.stop:not(.again)').length); let bad = 0;
  for (let i = 0; i < n; i++) {
    await p.evaluate((i) => { const s = document.querySelectorAll('.stop:not(.again)')[i]; scrollTo({ top: s.offsetTop + (i === 11 ? Math.max(0, s.offsetHeight - innerHeight) * 0.5 : 0), behavior: 'instant' }); }, i); await p.waitForTimeout(900);
    const r = await p.evaluate((i) => {
      const s = document.querySelectorAll('.stop:not(.again)')[i], c = window.__stage.canvas, q = document.createElement('canvas'); q.width = innerWidth; q.height = c.clientHeight; const g = q.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, q.width, q.height);
      const out = [], walk = document.createTreeWalker(s.querySelector('.words'), NodeFilter.SHOW_TEXT); let t; while ((t = walk.nextNode())) { if (!t.data.trim() || getComputedStyle(t.parentElement).visibility !== 'visible') continue; const a = document.createRange(); a.selectNodeContents(t);
        for (const l of a.getClientRects()) { const x = Math.max(0, Math.floor(l.left)), y = Math.max(0, Math.floor(l.top)), w = Math.min(innerWidth - x, Math.ceil(l.width)), h = Math.min(innerHeight - y, Math.ceil(l.height)); if (w < 6 || h < 6 || y < 60) continue; const d = g.getImageData(x, y, w, h).data, L = []; for (let k = 0; k < d.length; k += 16) L.push(0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]); L.sort((m, o) => m - o); const at = (f) => Math.round(L[Math.floor((L.length - 1) * f)]); out.push({ text: t.data.trim().slice(0, 34), y, hi: at(0.95), spread: at(0.95) - at(0.1) }); } }
      return { id: s.id, out }; }, i);
    for (const l of r.out) if (l.hi > 62 || l.spread > 34) { bad++; console.log(`${arg}  ${r.id.padEnd(9)} y ${String(l.y).padStart(4)}  bright ${String(l.hi).padStart(3)}  uneven ${String(l.spread).padStart(3)}  "${l.text}"`); }
  }
  console.log(arg, bad ? `${bad} lines` : 'all lines lie on calm ground'); await p.close();
}
await b.close();
