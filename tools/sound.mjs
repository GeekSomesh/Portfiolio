// Checks the way in and the background music. The site waits at the Moon. Where the browser allows sound the music is on already, otherwise the
// click that lets the visitor in starts it. Then mute, reload, a fresh visit, the loop, a hidden tab. The test browser is muted.
// Usage: node tools/sound.mjs [allowed|blocked]      BASE=http://localhost:5180/ (or a file:/// address)
import { chromium } from 'playwright-core';
const base = process.env.BASE || 'http://localhost:5180/', all = [], bad = [], part = process.argv[2], disk = base.startsWith('file:');
// The page keeps its own timeline: a question from the test counts as a touch for the browser and would unlock the sound.
// For the same reason the live reload of the development server is switched off inside the page.
const spy = () => {
  window.WebSocket = class { addEventListener() {} send() {} close() {} };
  const A = window.Audio, $ = (q) => document.querySelector(q); window.Audio = function (...a) { const s = new A(...a); s.addEventListener('playing', () => (window.__heard ??= performance.now())); return (window.__song = s); };
  let hid = false, last = ''; Object.defineProperty(document, 'hidden', { get: () => hid }); window.__hide = (v) => { hid = v; document.dispatchEvent(new Event('visibilitychange')); };
  window.__read = () => { const s = window.__song, b = $('.sound'), m = getComputedStyle($('main')), e = getComputedStyle($('.enter')); return { plays: !!s && !s.paused, volume: +(s?.volume ?? 0).toFixed(2), at: +(s?.currentTime ?? 0).toFixed(1), button: b.hidden ? 'hidden' : b.getAttribute('aria-label') + (b.classList.contains('off') ? ', crossed out' : ''), door: e.display === 'none' || e.opacity < 0.5 ? 'open' : 'shut', words: m.visibility === 'visible' && m.opacity > 0.9 ? 'shown' : 'hidden', y: Math.round(scrollY) }; };
  window.__seen = []; new MutationObserver(() => { if (document.documentElement?.classList.contains('gate')) window.__gated = true; }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] });
  setInterval(() => { if (!$('.sound') || !document.styleSheets.length) return; const s = window.__read(), k = [s.plays, s.button, s.door, s.words].join(); if (k !== last) { last = k; window.__seen.push(s); } }, 40); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { window.__touch ??= performance.now(); window.__seen.push(e); }, true);
};
const noGL = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : g.call(this, t, ...r); }; };
const check = (what, ok, got) => { all.push(what); if (!ok) bad.push(what); console.log(ok ? 'right ' : 'WRONG ', what.padEnd(56), JSON.stringify(got)); };
const read = (p) => p.evaluate(() => window.__read()), sounds = (s) => s.plays && s.volume > 0.7 && s.button === 'Mute music', heard = (s) => sounds(s) && s.door === 'open' && s.words === 'shown', silent = (s) => !s.plays && s.button === 'Play music, crossed out', shut = (s) => s.door === 'shut' && s.words === 'hidden' && s.y === 0, waits = (s) => silent(s) && shut(s);
// The leap takes 2.3 seconds, then the words come; on a first start the world may take a few seconds more before it. After the click the page may be asked. The music fades in over two seconds
const inside = async (p) => { await p.waitForFunction(() => { const s = window.__read(); return s.door === 'open' && s.words === 'shown'; }, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(2000); }, enter = async (p, x = 768, y = 461) => { await p.mouse.click(x, y); await inside(p); };
async function visit(b, opt = {}, inits = []) {
  const c = await b.newContext({ viewport: { width: 1536, height: 730 }, ...opt }), log = []; await c.addInitScript(spy); for (const f of inits) await c.addInitScript(f);
  const page = async () => { const p = await c.newPage(); p.on('pageerror', (e) => log.push('PAGE ' + String(e).slice(0, 300))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !(inits.includes(noGL) && /without 3D|WebGL context/.test(m.text()))) log.push(m.text().slice(0, 300)); }); return p; };
  return { c, log, page, open: async () => { const p = await page(); await p.goto(base); await p.waitForFunction(() => document.querySelector('#app.flat') || (document.querySelector('#app.up') && document.querySelector('.dusk').hidden), null, { timeout: 25000 }); await p.waitForTimeout(300); return p; } };
}
const run = async (policy, f) => { const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--autoplay-policy=' + policy, ...(process.env.KEYS ? [] : ['--disable-features=HardwareMediaKeyHandling'])] }); try { await f(b); } catch (e) { bad.push(policy); console.log('WRONG ', policy, String(e).slice(0, 400)); } finally { await b.close(); } };

const allowed = () => run('no-user-gesture-required', async (b) => {
  const v = await visit(b), p = await v.open(); let s = await read(p); check('allowed: music from the first moment, still at the Moon', sounds(s) && shut(s), s);
  await p.click('.sound'); await p.waitForTimeout(500); s = await read(p); check('allowed: the mute button works there and does not enter', silent(s) && shut(s), s); await p.click('.sound'); await p.waitForTimeout(700);
  await enter(p); s = await read(p); check('allowed: one click lets him leap and shows the words', heard(s), s);
  const t = s.at; await p.waitForTimeout(700); s = await read(p); check('allowed: the song moves on', s.at > t, s);
  s = await p.evaluate(async () => { const s = window.__song; s.currentTime = s.duration - 0.6; await new Promise((r) => setTimeout(r, 1700)); return { length: +s.duration.toFixed(1), loop: s.loop, at: +s.currentTime.toFixed(1), plays: !s.paused }; }); check('allowed: starts over at the end', s.loop && s.plays && s.at > 0.3 && s.at < 3, s);
  // A media key or the system stops the music from outside: later on that counts, in the first moment it goes on
  await p.evaluate(() => window.__song.pause()); await p.waitForTimeout(500); s = await read(p); check('outside: a media key stops it, and the button says so', silent(s), s); await p.evaluate(() => window.__song.play()); await p.waitForTimeout(900); s = await read(p); check('outside: and starts it again', heard(s), s);
  { const r = await visit(b), o = await r.page(); await o.addInitScript(() => { const t = setInterval(() => { if (!window.__heard || performance.now() - window.__heard < 300) return; clearInterval(t); window.__song.pause(); window.__cut = true; }, 20); }); await o.goto(base); await o.waitForFunction(() => window.__cut, null, { timeout: 15000 }); await o.waitForTimeout(1900); s = await read(o); check('outside: stopped in the first moment, it goes on', sounds(s), s); await r.c.close(); }
  await p.click('.sound'); await p.waitForTimeout(600); s = await read(p); check('mute: silent after one click', silent(s), s);
  await p.mouse.click(1000, 130); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(500); s = await read(p); check('mute: stays silent on other clicks and keys', silent(s), s);
  await p.reload(); await p.waitForFunction(() => document.querySelector('#app.up') && document.querySelector('.dusk').hidden); await p.waitForTimeout(300); s = await read(p); check('mute: a reload starts at the Moon, still silent', waits(s), s); await enter(p); s = await read(p); check('mute: and stays silent on the way in', silent(s) && s.door === 'open' && s.words === 'shown', s);
  await p.click('.sound'); await p.waitForTimeout(1900); s = await read(p); check('mute: plays again after a second click', heard(s), s);
  await p.focus('.sound'); await p.keyboard.press('Enter'); await p.waitForTimeout(600); s = await read(p); check('mute: works from the keyboard', silent(s), s);
  const q = await v.open(); await enter(q); s = await read(q); check('a new tab plays although the other one is muted', heard(s), s);
  await q.evaluate(() => window.__hide(true)); await q.waitForTimeout(300); s = await read(q); check('hidden tab: silent', !s.plays, s);
  await q.evaluate(() => window.__hide(false)); await q.waitForTimeout(1800); s = await read(q); check('hidden tab: plays on when it is back', heard(s), s);
  await q.click('.sound'); await q.waitForTimeout(500); await q.evaluate(() => window.__hide(true)); await q.evaluate(() => window.__hide(false)); await q.waitForTimeout(500); s = await read(q); check('hidden tab: a muted one stays muted', silent(s), s);
  check('allowed: nothing in the console', !v.log.length, v.log); await v.c.close();
});
// Every case is a new visitor, and the page is asked only at the end
const blocked = (from, to) => run('document-user-activation-required', async (b) => {
  const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, wheel = async (p) => { await p.mouse.move(900, 300); for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 200); await p.waitForTimeout(60); } await p.waitForTimeout(400); };
  const cases = [
    ['a click on the line lets the visitor in, with music', [], {}, async (p) => { await wheel(p); await p.mouse.click(768, 461); }, async (p) => {
      // The browser forgets the click with a reload, so the site is silent again until the next one; a muted visitor hears nothing on the way in
      await p.reload(); await p.waitForTimeout(4200); const again = (await p.evaluate(() => window.__seen)).at(-1); await enter(p); const s = await read(p); check('  after a reload it waits again and works again', waits(again) && heard(s), s);
      await p.mouse.click(1536 - 72, 40); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(4200); await enter(p); const q = await read(p); check('  muted, a reload lets in without music', silent(q) && q.words === 'shown', q); }],
    ['a click anywhere on the picture does too', [noGL], {}, (p) => p.mouse.click(1000, 130)],
    ['the music button plays without letting in', [noGL], {}, (p) => p.mouse.click(1536 - 72, 40), async (p) => { await enter(p, 1000, 130); const s = await read(p); check('  and the next click lets in', heard(s), s); }, 'only'],
    ['the Enter key does too', [noGL], {}, (p) => p.keyboard.press('Enter'), async (p) => { const f = await p.evaluate(() => document.activeElement.tagName); check('  and the headline has the focus', f === 'H1', f); }],
    ['Tab only moves to the line, Space presses it', [noGL], {}, async (p) => { await p.keyboard.press('Tab'); await p.waitForTimeout(500); await p.keyboard.press('Space'); }],
    ['on a phone a tap does too', [], phone, (p) => p.touchscreen.tap(195, 518)],
    ['a click before the site has loaded counts', [noGL], {}, async (p, free) => { await p.mouse.click(768, 461); await p.waitForTimeout(400); free(); }, null, 'late'],
    ['scrolled past the Moon, the next click starts it', [noGL, () => { const t = setInterval(() => { if (!window.__seen?.some((s) => s.door === 'shut' && s.words === 'hidden')) return; clearInterval(t); setTimeout(() => scrollTo(0, 400), 200); }, 40); }], {}, async (p) => { await p.waitForTimeout(1200); await p.mouse.click(1000, 130); }, null, 'past'],
    ['a link into the middle opens there, a click starts it', [noGL], {}, (p) => p.mouse.click(1000, 330), null, 'deep']
  ];
  for (const [what, inits, opt, act, after, kind] of cases.slice(from, to)) {
    const { c, log, page } = await visit(b, opt, inits), p = await page(); let free; const gate = new Promise((r) => (free = r)); if (kind === 'late') await p.route(/main\.js|assets\/index-[^/]*\.js/, async (r) => { await gate; r.continue(); });
    if (kind === 'late' && disk) { await c.close(); continue; }
    await p.goto(base + (kind === 'deep' ? '#contact' : ''), { waitUntil: kind === 'late' ? 'commit' : 'load' }); await p.waitForTimeout(inits.length ? 1000 : 4200); await act(p, free); if (kind === 'only') await p.waitForTimeout(1500); else await inside(p);
    const { seen, ms } = await p.evaluate(() => ({ seen: window.__seen, ms: Math.round(window.__heard - window.__touch) })), touch = seen.findIndex((s) => typeof s === 'string'), before = seen.slice(0, touch).filter((s) => typeof s === 'object'), was = before.at(-1), end = await read(p);
    const ok = kind === 'late' ? true : kind === 'past' ? before.some(waits) && silent(was) && was.door === 'open' : kind === 'deep' ? before.every((s) => !s.plays && s.door === 'open') && silent(was) : before.length > 0 && before.every((s) => !s.plays) && waits(was);
    if (kind !== 'late') check('blocked: ' + ({ past: 'opens silently when scrolled', deep: 'no Moon in the middle of the site' }[kind] || 'waits, silent, words hidden'), ok, was); check('blocked: ' + what, kind === 'only' ? sounds(end) && shut(end) : heard(end), { ...end, ms }); await after?.(p, end);
    if (log.length) check('blocked: nothing in the console', false, log); await c.close();
  }
});
// The first two cases take as long as all the others
if (part !== 'blocked') await allowed(); if (part !== 'allowed') await Promise.all([blocked(0, 2), blocked(2)]);
console.log(bad.length ? `${bad.length} of ${all.length} wrong` : `all ${all.length} right`);
