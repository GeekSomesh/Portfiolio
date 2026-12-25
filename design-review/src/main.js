import './shared/fonts.css';
import './shell.css';
import { painted } from './shared/stage.js';

const load = {
  a: () => import('./a/index.js'),
  b: () => import('./b/index.js'),
  c: () => import('./c/index.js'),
  compare: () => import('./compare/index.js')
};
const names = { compare: 'Compare', a: 'A', b: 'B', c: 'C' };
const app = document.getElementById('app'), bar = document.getElementById('bar');
if (new URLSearchParams(location.search).has('capture')) window.__capture = true;

let leave = null, turn = 0;
async function show() {
  const key = load[location.hash.slice(1)] ? location.hash.slice(1) : 'compare', mine = ++turn;
  leave?.(); leave = null;
  app.replaceChildren(); app.className = ''; scrollTo(0, 0);
  bar.replaceChildren(...Object.entries(names).map(([k, n]) => { const a = document.createElement('a'); a.href = '#' + k; a.textContent = n; if (k === key) a.setAttribute('aria-current', 'page'); return a; }));
  bar.hidden = !!window.__capture;
  try {
    const m = await load[key](); if (mine !== turn) return;
    if (m.page) { m.page(app); await painted(); if (mine !== turn) return; }   // text first, then the heavy part
    leave = m.mount(app);
  } catch (e) {
    console.error(e);
    if (mine === turn) app.append(Object.assign(document.createElement('p'), { className: 'note', textContent: 'The 3D part needs WebGL 2, which is switched off in this browser' }));
  }
}
addEventListener('hashchange', show);
show();
