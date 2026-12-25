// Background music, in a loop. Browsers let a page make sound only after a first click, tap or key press, unless the visitor
// already uses the site a lot. It tries at once; where that is refused, the first touch anywhere starts it: in the opening that is
// the click that lets the visitor in (see index.html).
import track from './audio/music.mp3';

const LEVEL = 0.8;                                                       // how loud, from 0 to 1
const FIRST = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
// Muting lasts as long as this tab, also when the page is loaded again
const kept = (v) => { try { return v ? sessionStorage.setItem('music', v) : sessionStorage.getItem('music'); } catch { return null; } };

export function sound(button) {
  const song = new Audio(); song.loop = true; song.preload = 'metadata'; song.volume = 0; let on = kept() !== 'off', ours = false, run = 0, begun = -1e9, spare = true;
  // The one-file version carries the music inside itself
  const ready = (async () => { song.src = track.startsWith('data:') ? URL.createObjectURL(await (await fetch(track)).blob()) : track; })();
  // The button follows what is really heard
  const show = () => { const plays = on && !song.paused; button.classList.toggle('off', !plays); button.title = plays ? 'Mute music' : 'Play music'; button.setAttribute('aria-label', button.title); };
  const glide = (to, ms, then) => { cancelAnimationFrame(run); const from = song.volume, t0 = performance.now(), step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); song.volume = from + (to - from) * k; if (k < 1) run = requestAnimationFrame(step); else then?.(); }; step(t0); };
  const rest = () => { cancelAnimationFrame(run); if (!song.paused) { ours = true; song.pause(); } };
  const start = async () => {
    if (!on || document.hidden || !song.paused) return; try { await ready; await song.play(); } catch { return; } begun = performance.now();
    if (!on || document.hidden) return rest(); FIRST.forEach((e) => removeEventListener(e, first, true)); glide(LEVEL, 1400); show();
  };
  const first = (e) => { if (!e.target.closest?.('.sound')) start(); };
  button.onclick = () => { if (on && !song.paused) { on = false; glide(0, 240, rest); } else { on = true; start(); } kept(on ? 'on' : 'off'); show(); };
  // Headphones pulled out or a media key: whoever stops the music from outside means it. Only not in the first moment, while it still fades in:
  // that was the system and not the visitor, so it goes on, once
  song.onpause = () => { const soon = performance.now() - begun < 1500; if (!ours && soon && spare) { spare = false; return start(); } if (!ours) on = false; ours = false; show(); };
  song.onplay = () => { if (!on) { on = true; glide(LEVEL, 400); } show(); };
  song.onerror = () => { button.hidden = true; };

  button.hidden = false; show(); FIRST.forEach((e) => addEventListener(e, first, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => (document.hidden ? rest() : start())); addEventListener('enter', start); start();
}
