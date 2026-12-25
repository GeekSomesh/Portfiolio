// Takes the stills: still.webp is the lit opening for browsers without WebGL, gate.webp is the close-up of the Moon, shown while the
// 3D world is being built. Usage: node tools/still.mjs [name ...]
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process'; import { writeFileSync } from 'node:fs';
import { REACH } from '../src/world/opening.js';
const want = { still: ['', 1920, 980, 1920, 76], gate: ['&still=gate', 1980, Math.round((1980 * (REACH[1] + REACH[2])) / (2 * REACH[0])), 1760, 66] }, names = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
await Promise.all(Object.entries(want).filter(([k]) => !names.length || names.includes(k)).map(async ([name, [ask, width, height, out, q]]) => {
  const p = await b.newPage({ viewport: { width, height } }); await p.routeWebSocket(/.*/, () => {}); p.on('pageerror', (e) => console.log('PAGE', String(e).slice(0, 300)));
  await p.goto('http://localhost:5180/?capture' + ask); await p.waitForFunction(() => window.__stage, null, { timeout: 30000 }); await p.waitForTimeout(ask ? 1500 : 6000);
  const url = await p.evaluate(() => __stage.canvas.toDataURL('image/png')), png = `shots/${name}.png`; writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
  console.log(execFileSync('python', ['-c', `import sys,os\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert('RGB');s=i.size;w=int(sys.argv[3]);i=i.resize((w,round(s[1]*w/s[0])),Image.LANCZOS) if s[0]!=w else i\ni.save(sys.argv[2],quality=int(sys.argv[4]),method=6);print(sys.argv[2],s,'->',i.size,os.path.getsize(sys.argv[2])//1024,'KB')`, png, `src/${name}.webp`, String(out), String(q)]).toString().trim());
}));
await b.close();
