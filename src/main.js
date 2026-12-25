import './style.css';
import { calm, painted } from './calm.js';
import { clamp, smooth } from './world/math.js';
import { closeup, REACH } from './world/opening.js';
import { sound } from './sound.js';
import gate from './gate.webp';

// #app carries `live` while the page expects the 3D world, `up` once it is there, and `flat` when it cannot be had
const app = document.getElementById('app'), root = document.documentElement, $ = (s) => app.querySelector(s), $$ = (s) => [...app.querySelectorAll(s)], stops = $$('.stop'), LAST = stops.length - 1, ticks = $$('.hours a');
// The site goes round: after the last stop comes the first view once more, with a copy of its words for the eye only
const echo = stops[0].cloneNode(true); echo.removeAttribute('id'); echo.classList.add('again'); echo.setAttribute('aria-hidden', 'true'); echo.inert = true; $('main').append(echo);
const all = [...stops, echo], panes = all.map((s) => s.querySelector('.pane'));
if (new URLSearchParams(location.search).has('capture')) window.__capture = true;
let view = null, now = 0, on = 0;
const shut = () => /gate|called/.test(root.className), phase = (to) => { root.classList.remove('gate', 'called', 'entering', 'landed'); if (to) root.classList.add(to); };      // shut: the visitor has not come in yet

// Which stop is on screen; the copy at the end counts as the first
const spot = () => { const y = scrollY + innerHeight * 0.45; let i = 0; all.forEach((s, k) => { if (s.offsetHeight && s.offsetTop <= y) i = k; }); return i; }, here = () => spot() % stops.length;
function mark() { on = spot(); const i = on % stops.length; if (i !== now || !ticks[i].hasAttribute('aria-current')) { ticks[now]?.removeAttribute('aria-current'); ticks[i].setAttribute('aria-current', 'true'); now = i; } }

// The top bar turns solid while words pass under it
const over = () => { const w = panes[on].firstElementChild.getBoundingClientRect(); app.classList.toggle('over', w.top < 60 && w.bottom > 0); };
// How much of a stop shows: words fade in as their view settles and out as the boat moves on. Where the name stands below them they come late, so they never lie on it
const shown = (i) => { const h = innerHeight, s = all[i], from = s.offsetTop, to = from + s.offsetHeight - h, y = Math.max(0, scrollY); return y < from ? smooth(i < LAST ? 0.36 : 0.11, i < LAST ? 0.05 : 0.01, (from - y) / h) : y > to && i < all.length - 1 ? smooth(0.36, 0.05, (y - to) / h) : 1; };
function fade() {
  mark(); over(); if (!dusk.hidden) dusk.style.opacity = shown(0); if (!view) return;
  panes.forEach((p, i) => { const a = shown(i); if (p._a !== a) { p._a = a; p.style.opacity = a; p.classList.toggle('off', a < 0.4); } });
}
// Until the world is built, a still of the close-up stands exactly where the world will be
const dusk = document.createElement('div'), pic = new Image(); dusk.className = 'dusk'; dusk.hidden = true; pic.alt = ''; dusk.append(pic); app.before(dusk);
function still0() {
  if (dusk.hidden) return; const { d, x, y } = closeup(app.clientWidth, dusk.clientHeight), [side, up, down] = REACH;
  Object.assign(pic.style, { left: x - side * d + 'px', top: y - up * d + 'px', width: 2 * side * d + 'px', height: (up + down) * d + 'px' }); if (!pic.src) { pic.src = gate; pic.decode().then(() => pic.classList.add('on'), () => {}); }
}
// Words taller than the window scroll until their last line shows, then hold
const fit = () => { panes.forEach((p) => p.style.setProperty('--top', Math.min(0, innerHeight - p.offsetHeight) + 'px')); still0(); fade(); };
addEventListener('scroll', fade, { passive: true }); addEventListener('resize', fit); document.fonts.ready.then(fit); fit();

// Going round. The copy at the end and the start are the same picture, so while the page rests there it is set back by one round and nobody sees it.
// Up from the very top leads back to the last stop, on a new push only, so the tail of a long scroll up still ends at the top
let sail = 0, fingers = 0, rest = 0, pushed = -1e4;
const name = (id) => { try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch { /* a page opened from disk may not change its address */ } };
const loops = () => view && !shut() && echo.offsetHeight > 0, lap = () => echo.offsetTop - stops[0].offsetTop, jump = (y) => scrollTo({ top: Math.max(0, y), behavior: 'instant' });
const round = () => { if (!loops() || sail || fingers || scrollY < echo.offsetTop - 1) return; jump(scrollY - lap()); if (location.hash) name(''); }, back = () => { if (loops() && !sail && !fingers && scrollY <= 0) jump(lap()); };
addEventListener('scroll', () => { clearTimeout(rest); if (scrollY > echo.offsetTop - 1 && scrollY + innerHeight > root.scrollHeight - 2 && performance.now() - pushed < 600) round(); else rest = setTimeout(round, 160); }, { passive: true });
['touchstart', 'touchend', 'touchcancel'].forEach((n) => addEventListener(n, (e) => { fingers = e.touches.length; clearTimeout(rest); rest = setTimeout(round, 160); }, { passive: true }));
addEventListener('wheel', (e) => { const t = performance.now(), fresh = t - pushed > 220; pushed = t; if (fresh && e.deltaY < 0 && !e.ctrlKey) back(); }, { passive: true });
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return; pushed = performance.now(); if (/^(Home|End)$/.test(e.key) && loops()) { e.preventDefault(); go(stops[e.key === 'End' ? LAST : 0].id); }
  if (!e.repeat && (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && !e.target.closest?.('a, button')))) back();
});

// Moving between stops: the next one is a short sail, anything further is a cut
const halt = () => { cancelAnimationFrame(sail); sail = 0; };
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((e) => addEventListener(e, halt, { passive: true, capture: true }));
function go(id, focus) {
  halt(); round(); const s = document.getElementById(id), i = stops.indexOf(s), on_ = i === 0 && here() === LAST && loops(), y = (on_ ? echo : s).offsetTop, land = () => { sail = 0; round(); if (focus) s.querySelector('h1, h2')?.focus({ preventScroll: true }); };
  name(i ? id : '');
  if (!view || calm.matches) { jump(s.offsetTop); return land(); }
  if (on_ || Math.abs(i - here()) < 2) {
    const a = scrollY, t0 = performance.now(), ms = clamp(Math.abs(y - a) * 1.7, 300, 2400), step = (t) => { const k = clamp((t - t0) / ms); jump(a + (y - a) * smooth(0, 1, k)); if (k < 1) sail = requestAnimationFrame(step); else land(); }; sail = requestAnimationFrame(step); return;
  }
  app.classList.add('cut'); setTimeout(() => { jump(y); requestAnimationFrame(() => requestAnimationFrame(() => { app.classList.remove('cut'); land(); })); }, 260);
}
app.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(a.hash.slice(1), e.detail === 0 || a.classList.contains('skip')); });

// Tabbing into words that are not on screen yet goes to their stop
$('main').addEventListener('focusin', (e) => { const s = e.target.closest('.stop'), from = s.offsetTop, to = from + s.offsetHeight - innerHeight; if (view && !sail && !app.classList.contains('cut') && (scrollY < from - 2 || scrollY > to + 2)) jump(from); });

const still = $('.still'), press = (on) => { still.setAttribute('aria-pressed', String(on)); still.title = on ? 'Play motion' : 'Pause motion'; still.setAttribute('aria-label', still.title); view?.still(on); };
still.onclick = () => press(still.getAttribute('aria-pressed') !== 'true'); calm.addEventListener('change', () => press(calm.matches));

// Builds the world. Without WebGL, or with nothing but the processor to draw it, every stop shows a finished picture instead; when a phone takes the graphics
// memory away, the world is built again.
let turn = 0, again = 2;
// The two layouts differ in height, so the page is put back on the stop it was at
const dress = (name) => { const i = here(), same = app.classList.contains(name); app.classList.remove('live', 'up', 'cut', 'flat'); app.classList.add(name); dusk.hidden = !shut(); fit(); if (!same && i) jump(stops[i].offsetTop); };
const paint = async () => { const { default: files } = await import('./pictures.js'); stops.forEach((s) => { if (!files[s.id] || s.querySelector('.scene')) return; const m = new Image(); m.className = 'scene'; m.alt = ''; m.loading = 'lazy'; m.decoding = 'async'; m.src = files[s.id]; s.prepend(m); }); };
function flat(why, soon) { console.warn('Shown without 3D:', String(why)); if (!soon) paint(); view = null; still.hidden = true; panes.forEach((p) => { p.style.opacity = ''; p.classList.remove('off'); p._a = null; }); dress('flat'); begin(); }
async function raise() {
  const mine = ++turn;
  try {
    const { mount } = await import('./world/index.js'); if (mine !== turn) return;
    dress('live');
    const v = await mount(app, { go, lost, shut, landed }); if (mine !== turn) return v.dispose();
    view = v; app.classList.add('up'); setTimeout(() => { if (view) dusk.hidden = true; begin(); }, 900); still.hidden = false; press(calm.matches || still.getAttribute('aria-pressed') === 'true'); fit();
  } catch (e) { if (mine === turn) flat(e); }
}
function lost(why) {
  if (why) again = 0; turn++; view?.dispose(); flat(why || 'the graphics context was lost', again > 0); if (again-- < 1) return;
  const back = () => { if (document.visibilityState !== 'visible') return; document.removeEventListener('visibilitychange', back); setTimeout(raise, 600); };
  document.addEventListener('visibilitychange', back); back();
}

// Coming in: the click starts the music (sound.js). As soon as the world stands, the Night Traveler leaps into the O, the fires are lit one after
// the other, and the words follow
let keys = false;
function begin() {
  if (!root.classList.contains('called')) return; phase('entering'); if (view) view.still(still.getAttribute('aria-pressed') === 'true'); else { dusk.hidden = true; landed(); } fit();
}
function landed() { if (!root.classList.contains('entering')) return; phase('landed'); fit(); if (keys) panes[0].querySelector('h1').focus({ preventScroll: true }); setTimeout(() => root.classList.contains('landed') && phase(), 1300); }
addEventListener('enter', (e) => { keys = e.detail.keys; if ((view && dusk.hidden) || app.classList.contains('flat')) begin(); });

// Coming back with the browser's back button finds the place it was left at
addEventListener('pagehide', () => { try { history.replaceState({ y: scrollY }, ''); } catch { /* opened from disk */ } });
dress('live'); if (history.scrollRestoration === 'manual' && !shut() && !location.hash && history.state?.y) jump(history.state.y);
await painted(); sound($('.sound')); raise();
