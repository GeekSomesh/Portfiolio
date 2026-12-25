// Photographs any page of the dev server. Usage: node tools/page.mjs path out.png [width] [height] [wait]
import { chromium } from 'playwright-core';
const [path, out, w = 1560, h = 1400, wait = 800] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', headless: true }), p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('PAGE', String(e.stack).slice(0, 600))); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)));
await p.goto('http://localhost:5180/' + path); await p.waitForTimeout(+wait); console.log('title', await p.title()); await p.screenshot({ path: out }); await b.close();
