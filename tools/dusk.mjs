// Does the still line up with the 3D world? Photographs the close-up of the Moon before and after the world is there, and measures how far the
// Moon's edges and his outline are apart. Usage: node tools/dusk.mjs 1536x730 390x844 ...   -> shots/dusk-<size>.png (left still, right world)
import { chromium } from 'playwright-core'; import { execFileSync } from 'node:child_process';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--mute-audio'] }), sizes = process.argv.slice(2);
const one = async (size) => {
  const [width, height] = size.split('x').map(Number), p = await b.newPage({ viewport: { width, height } }), log = []; await p.routeWebSocket(/.*/, () => {}); p.on('pageerror', (e) => log.push(String(e).slice(0, 200)));
  let free; const wait = new Promise((r) => (free = r)); await p.route(/src\/world\/index\.js/, async (r) => { await wait; r.continue(); });
  await p.goto('http://localhost:5180/'); await p.waitForFunction(() => { const i = document.querySelector('.dusk img'); return i && getComputedStyle(i).opacity === '1'; }, null, { timeout: 30000 }); await p.addStyleTag({ content: '.enter, header { visibility: hidden !important }' }); await p.waitForTimeout(900); await p.screenshot({ path: `shots/dusk-a-${size}.png` });
  free(); await p.waitForFunction(() => document.querySelector('.dusk').hidden, null, { timeout: 40000 }); await p.waitForTimeout(500); await p.screenshot({ path: `shots/dusk-b-${size}.png` });
  console.log(size, execFileSync('python', ['tools/dusk.py', size]).toString().trim(), log.join(' ')); await p.close();
};
while (sizes.length) await Promise.all(sizes.splice(0, 2).map(one));
await b.close();
