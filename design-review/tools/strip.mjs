// Puts captures side by side: node tools/strip.mjs out height a b c ...
import { chromium } from 'playwright-core'; import { readFileSync } from 'node:fs';
const [out, h, ...n] = process.argv.slice(2), b = await chromium.launch({ channel: 'msedge', headless: true }), p = await (await b.newContext({ viewport: { width: 1600, height: +h } })).newPage();
await p.setContent(`<body style="margin:0;display:inline-flex;gap:8px;background:#777">${n.map((x) => `<img style="height:${h}px" src="data:image/png;base64,${readFileSync(`shots/${x}.png`).toString('base64')}">`).join('')}</body>`);
await p.waitForTimeout(300); const w = await p.evaluate(() => document.body.offsetWidth); await p.setViewportSize({ width: w, height: +h }); await p.screenshot({ path: `shots/${out}.png` }); await b.close();
