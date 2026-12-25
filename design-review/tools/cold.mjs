// What a first visit costs. Graphics drivers cache compiled shaders, so every shader gets a unique constant to force a fresh compile.
// Usage: node tools/cold.mjs a b c   (one at a time on purpose, so they do not compete)
import { chromium } from 'playwright-core';
const base = process.env.BASE || 'http://127.0.0.1:5190/';
for (const hash of process.argv.slice(2)) {
  const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), log = [];
  page.on('pageerror', (e) => log.push(String(e).slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error') log.push(m.text().slice(0, 300)); });
  await page.addInitScript((salt) => {
    let n = 0; const put = WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource = function (s, src) { n++; put.call(this, s, src.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (m) => /gl_FragCoord|out highp vec4|gl_FragColor|pc_fragColor/.test(src) && !/gl_Position/.test(src) ? `${m} if ( gl_FragCoord.x < -${salt + n}.5 ) discard;` : `${m} if ( gl_VertexID == -${salt + n} ) { gl_Position = vec4( 2.0 ); return; }`)); };
    const f = (window.__f = []); let text = 0; const tick = (t) => { f.push(performance.now()); if (!text && document.querySelector('#app h1')) window.__text = text = performance.now(); if (!window.__lit && document.querySelector('#app canvas.on')) window.__lit = performance.now(); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  }, 1e5 + Math.floor(Math.random() * 8e5));
  // A visitor's browser is already running: wake its graphics process first, so only the page itself is measured.
  await page.goto('about:blank'); await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }); g.clear(16384); g.finish(); }); await page.waitForTimeout(400);
  await page.goto(`${base}?capture#${hash}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => { const f = window.__f || []; if (!window.__stage || f.length < 40) return false; const l = f.slice(-30); return l.every((t, i) => !i || t - l[i - 1] < 60); }, null, { timeout: 12000, polling: 100 }).catch(() => log.push('never settled'));
  const r = await page.evaluate(() => { const f = window.__f, g = f.map((t, i) => (i ? t - f[i - 1] : t)); let last = 0; g.forEach((d, i) => { if (d > 100) last = f[i]; }); return { firstPaint: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime), sceneAt: Math.round(window.__lit), smoothFrom: Math.round(last), freezes: g.filter((d) => d > 100).map(Math.round), programs: window.__stage?.renderer.info.programs.length }; });
  console.log(hash, JSON.stringify(r), log.join(' | ')); await browser.close();
}
