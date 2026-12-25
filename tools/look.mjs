// Photographs tools/look.html. Usage: node tools/look.mjs out.png "name,x,y,scale,turn;..." [extra query]
import { chromium } from 'playwright-core';
const [out, s, extra = ''] = process.argv.slice(2), b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1560, height: 1000 } }), bad = [];
p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
await p.goto('http://localhost:5180/tools/look.html?s=' + encodeURIComponent(s) + extra); await p.waitForFunction(() => window.__stage, null, { timeout: 30000 }).catch(() => {}); await p.locator('canvas').screenshot({ path: out }).catch((e) => bad.push(e.message)); await b.close(); console.log(out, bad.join('\n') || 'clean');
