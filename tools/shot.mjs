// Photographs a tool page. Usage: node tools/shot.mjs path out.png [width height]
import { chromium } from 'playwright-core';
const [path, out, w = 1536, h = 1000] = process.argv.slice(2), b = await chromium.launch({ channel: 'msedge', headless: true }), p = await b.newPage({ viewport: { width: +w, height: +h } }), bad = [];
p.on('pageerror', (e) => bad.push(e.stack.slice(0, 500))); await p.goto('http://localhost:5180/tools/' + path); await p.waitForFunction(() => window.__stage, null, { timeout: 30000 }).catch((e) => bad.push(e.message)); await p.screenshot({ path: out, fullPage: true }); console.log(out, bad.join('\n') || 'clean', await p.evaluate(() => window.__ms | 0), 'ms'); await b.close();
