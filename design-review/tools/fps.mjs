// Frame rate on the laptop's built-in graphics (default) or the NVIDIA card (GPU=fast), one preview at a time.
// Usage: node tools/fps.mjs a b c      SIZE=1440x900@1.25
import { chromium } from 'playwright-core';
const fast = process.env.GPU === 'fast', [, w, h, d] = (process.env.SIZE || '884x1014@1.25').match(/(\d+)x(\d+)@([\d.]+)/).map(Number);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', fast ? '--force_high_performance_gpu' : '--force_low_power_gpu'] });
for (const k of process.argv.slice(2)) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d })).newPage();
  await p.routeWebSocket(/.*/, () => {});
  const t0 = Date.now(); await p.goto(`http://127.0.0.1:5190/?capture#${k}`);
  await p.waitForFunction(() => window.__stage, null, { timeout: 15000 }); const on = Date.now() - t0;
  const run = (at, ms) => p.evaluate(async ([at, ms]) => {
    scrollTo(0, at * (document.documentElement.scrollHeight - innerHeight)); const t = []; let last = 0;
    const end = performance.now() + ms; await new Promise((done) => { const f = (now) => { if (last) t.push(now - last); last = now; performance.now() < end ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
    t.sort((x, y) => x - y); return { mid: +t[t.length >> 1].toFixed(1), worst5: +t[Math.floor(t.length * 0.95)].toFixed(1), scale: +__stage.scale.toFixed(2), px: `${__stage.canvas.width}x${__stage.canvas.height}` };
  }, [at, ms]);
  const first = await run(0, 2500), top = await run(0, 2500), half = await run(0.5, 2000), end = await run(1, 2000);
  console.log(k, JSON.stringify({ gpu: await p.evaluate(() => { const g = __stage.renderer.getContext(); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL).slice(7, 40); }), tier: await p.evaluate(() => __stage.tier), on, first, top, half, end }));
  if (process.env.SHOT) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(900); await p.screenshot({ path: `shots/igpu-${k}.png` }); }
  await p.close();
}
await b.close();
