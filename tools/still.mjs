// Takes the pictures the page shows where the 3D world is not there: still.webp is the lit opening, gate.webp the close-up of the Moon shown while
// the world is being built, and src/stills has one for every other stop, for computers without a graphics chip at work.
// Usage: node tools/still.mjs [still] [gate] [stops | id ...]
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process'; import { writeFileSync } from 'node:fs';
import { REACH } from '../src/world/opening.js';
const want = { still: ['', 1920, 980, 1920, 86], gate: ['&still=gate', 1980, Math.round((1980 * (REACH[1] + REACH[2])) / (2 * REACH[0])), 1760, 66] }, names = process.argv.slice(2), others = names.filter((n) => !(n in want)), all = !names.length;
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
await Promise.all(Object.entries(want).filter(([k]) => all || names.includes(k)).map(async ([name, [ask, width, height, out, q]]) => {
  const p = await b.newPage({ viewport: { width, height } }); await p.routeWebSocket(/.*/, () => {}); p.on('pageerror', (e) => console.log('PAGE', String(e).slice(0, 300)));
  await p.goto('http://localhost:5180/?capture' + ask); await p.waitForFunction(() => window.__stage, null, { timeout: 30000 }); await p.waitForTimeout(ask ? 1500 : 6000);
  const url = await p.evaluate(() => __stage.canvas.toDataURL('image/png')), png = `shots/${name}.png`; writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
  console.log(execFileSync('python', ['-c', `import sys,os\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert('RGB');s=i.size;w=int(sys.argv[3]);i=i.resize((w,round(s[1]*w/s[0])),Image.LANCZOS) if s[0]!=w else i\ni.save(sys.argv[2],quality=int(sys.argv[4]),method=6);print(sys.argv[2],s,'->',i.size,os.path.getsize(sys.argv[2])//1024,'KB')`, png, `src/${name}.webp`, String(out), String(q)]).toString().trim());
}));
if (all || others.length) {
  // As a common laptop shows them, 1920 pixels wide, without the film grain (it would double the size) and without the lines between the stars, which need their names
  const p = await (await b.newContext({ viewport: { width: 1536, height: 768 }, deviceScaleFactor: 1.25 })).newPage(); await p.routeWebSocket(/.*/, () => {}); p.on('pageerror', (e) => console.log('PAGE', String(e).slice(0, 300)));
  await p.goto('http://localhost:5180/?capture'); await p.waitForFunction(() => window.__stage, null, { timeout: 30000 });
  await p.evaluate(() => { const { film, scene } = window.__world, m = film.out.material, no = m.fragmentShader.replace('g * .018', '0.'); if (no === m.fragmentShader) throw new Error('grain not found'); m.fragmentShader = no; m.needsUpdate = true; const map = scene.children.find((o) => o.isGroup && o.children.length === 2 && o.children.every((c) => c.renderOrder === -1)); if (!map) throw new Error('star lines not found'); Object.defineProperty(map, 'visible', { get: () => false, set() {} }); });
  const ids = await p.evaluate(() => [...document.querySelectorAll('.stop:not(.again)')].slice(1).map((s) => s.id)), pick = all || others.includes('stops') ? ids : ids.filter((i) => others.includes(i)); let sum = 0;
  for (const id of pick) {
    await p.evaluate((id) => scrollTo({ top: document.getElementById(id).offsetTop, behavior: 'instant' }), id); await p.waitForTimeout(1600); const png = `shots/still-${id}.png`; writeFileSync(png, Buffer.from((await p.evaluate(() => __stage.canvas.toDataURL('image/png'))).split(',')[1], 'base64'));
    const [size, bytes] = execFileSync('python', ['-c', `import sys,os\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert('RGB');i.save(sys.argv[2],quality=86,method=6);print(i.size[0],i.size[1],os.path.getsize(sys.argv[2]),sep='x')`, png, `src/stills/${id}.webp`]).toString().trim().match(/(\d+x\d+)x(\d+)/).slice(1); sum += +bytes; console.log(`src/stills/${id}.webp`, size, Math.round(bytes / 1024), 'KB');
  }
  console.log('together', Math.round(sum / 1024), 'KB');
}
await b.close();
