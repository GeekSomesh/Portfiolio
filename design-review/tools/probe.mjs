// Contact sheet of camera positions for direction C. Usage: node tools/probe.mjs out "x;y;z;tx;ty;tz;fov;sunHeight;sunBearing" ...
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [out, ...cams] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const shots = await Promise.all(cams.map(async (c) => { const p = await (await b.newContext({ viewport: { width: 720, height: 450 } })).newPage(); await p.goto(`http://127.0.0.1:5190/?capture&cam=${encodeURIComponent(c)}#c`); await p.waitForTimeout(3500); await p.addStyleTag({ content: '.c section,.c nav,.c .tags{display:none!important}' }); await p.waitForTimeout(400); const s = await p.screenshot({ type: 'jpeg', quality: 88 }); await p.close(); return s.toString('base64'); }));
const p = await (await b.newContext({ viewport: { width: 1448, height: Math.ceil(cams.length / 2) * 474 } })).newPage();
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:4px;font:14px sans-serif">${shots.map((s, i) => `<div><img src="data:image/jpeg;base64,${s}" style="width:720px;display:block">${i + 1}: ${cams[i]}</div>`).join('')}</body>`);
await p.waitForTimeout(300); await p.screenshot({ path: `shots/${out}.png` }); await b.close();
