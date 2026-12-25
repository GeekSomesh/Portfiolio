import * as THREE from 'three';
import { damp } from './math.js';
import { Pace } from './pace.js';

// 2: a graphics card. 1: graphics built into the processor, a phone, or a browser that keeps the name to itself. Only the first gets the heavier way of drawing;
// what is seen is meant to be the same. 0: no graphics chip at work, the processor would need half a second for every picture. The page then shows finished ones
function tierOf(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 0;
  if (matchMedia('(pointer: coarse)').matches || /vega (3|5|6|7|8|9|10|11)\b/i.test(name)) return 1;
  return /nvidia|geforce|quadro|radeon.*\b(rx|pro|vii)\b|\barc\b.*\b[ab]\d{3}\b|apple/i.test(name) ? 2 : 1;
}

// Owns the canvas, sizing, pointer, scroll and the frame loop for one direction.
export class Stage {
  constructor(host, { tone = THREE.NoToneMapping, exposure = 1, shadows = null, antialias = true, small = false } = {}) {
    this.host = host;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'gl';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.prepend(this.canvas);
    try { this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias, depth: antialias, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__capture }); } catch (e) { this.canvas.remove(); throw e; }
    this.renderer.toneMapping = tone;
    this.renderer.toneMappingExposure = exposure;
    if (shadows !== null) { this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = shadows; }
    this.tier = tierOf(this.renderer.getContext()); if (!this.tier) { this.renderer.dispose(); this.renderer.forceContextLoss(); this.canvas.remove(); throw new Error('no graphics chip at work'); }
    // As many pixels as the screen has, up to twice a Full HD screen. Built-in graphics set out on a sail with a picture they are known to manage, and go up from there
    this.maxDpr = 2; this.pixels = !small ? 4.5e6 : Math.min(screen.width, screen.height) < 600 ? 1.5e6 : 3e6; this.pace = new Pace({ rest: small ? 24 : 36 }); this.k = 1;
    this.pointer = new THREE.Vector2();
    this.aim = new THREE.Vector2();
    this.listeners = [];
    this.resizers = [];
    this.time = 0;
    this.live = true;
    this.on(window, 'pointermove', (e) => { if (e.pointerType !== 'touch') this.aim.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); });
    this.on(window, 'resize', () => this.resize());
    this.on(this.canvas, 'webglcontextlost', (e) => { e.preventDefault(); this.live = false; this.lost?.(); });
    this.resize();                                                       // before any shader is on its way: a new size waits for all work in the queue
    // The browser's own word on how many of the screen's pixels the canvas covers
    try { this.watcher = new ResizeObserver(([e]) => { const d = e.devicePixelContentBoxSize?.[0]; if (d) { this.told = [d.inlineSize, d.blockSize]; this.resize(); } }); this.watcher.observe(this.canvas, { box: 'device-pixel-content-box' }); this.listeners.push(() => this.watcher.disconnect()); } catch { /* Safari does not say, and rounding serves it well */ }
  }
  on(target, type, fn, opts) { target.addEventListener(type, fn, opts); this.listeners.push(() => target.removeEventListener(type, fn, opts)); }
  onResize(fn) { this.resizers.push(fn); }
  // The canvas is as tall as the window without a phone's address bar, so the bar sliding away changes nothing here.
  // The drawing has exactly as many pixels as the screen shows of it. With one too few, on a screen set to 125 %, the browser stretches the picture by that one, and all of it goes soft.
  resize(force = false) {
    const w = this.host.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, ratio = devicePixelRatio || 1, box = this.canvas.getBoundingClientRect();
    let W = Math.max(1, Math.round((box.width || w) * ratio)), H = Math.max(1, Math.round((box.height || h) * ratio)); if (this.told && Math.abs(this.told[0] - W) < 3 && Math.abs(this.told[1] - H) < 3) [W, H] = this.told;
    const fit = Math.min(this.maxDpr / ratio, Math.sqrt(this.pixels / (W * H))); if (fit < 0.97) { W = Math.round(W * fit); H = Math.round(H * fit); }
    if (!force && w === this.w && h === this.h && W === this.W && H === this.H) return;
    Object.assign(this, { w, h, W, H, dpr: W / w }); if (this.canvas.width !== W || this.canvas.height !== H) this.renderer.setDrawingBufferSize(W, H, 1);
    if (this.tier < 2 && !this.pace.born) this.pace.sail.set(Math.sqrt(1.15e6 / (W * H)));
    for (const fn of this.resizers) fn(w, h);
  }
  // Tells how far the scene fills its picture in this frame; `moving` while the camera is on its way
  size(moving, dt) { return (this.k = this.pace.step(this.raw, moving, dt)); }
  // Builds shaders on the driver's own threads, so the page keeps responding meanwhile. Each job: [object, camera, render target].
  async warm(jobs) {
    const r = this.renderer, all = jobs.map(([what, camera, target = null]) => { r.setRenderTarget(target); return r.compileAsync(what, camera); });
    r.setRenderTarget(null); await Promise.all(all);
    let t = performance.now(); for (const p of r.info.programs) { if (!this.live) return; p.getUniforms(); p.getAttributes(); if (performance.now() - t > 24) { await this.settle(); t = performance.now(); } }
  }
  // Gives the page a frame between two steps. (Waiting for the graphics chip itself takes a quarter of a second each time on some.)
  settle() { this.renderer.getContext().flush(); return new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); setTimeout(done, 200); }); }
  async start(frame, { warm, ready } = {}) {
    this.resize(true);
    if (warm) { await this.warm(warm()); if (!this.live) return; }
    for (const job of ready || []) { job(); await this.settle(); if (!this.live) return; }
    let last = performance.now(), shown = false;
    const loop = (now) => {
      if (!this.live) return;
      this.raf = requestAnimationFrame(loop);
      const raw = Math.max(0, now - last); last = now;
      this.raw = document.visibilityState === 'visible' ? Math.min(raw, 900) : 1e3; if (this.pace.stuck) return this.lost?.('too slow for 3D');
      const dt = Math.min(raw / 1000, 1 / 20);
      this.time += dt;
      if (!this.hold) { this.pointer.x = damp(this.pointer.x, this.aim.x, 3.2, dt); this.pointer.y = damp(this.pointer.y, this.aim.y, 3.2, dt); }
      frame(dt, this.time, Math.min(raw / 1000, 0.12));
      if (!shown) { shown = true; this.canvas.classList.add('on'); if (window.__capture) window.__stage = this; }
    };
    this.raf = requestAnimationFrame(loop);
  }
  dispose(scene) {
    this.live = false;
    cancelAnimationFrame(this.raf);
    this.listeners.forEach((off) => off());
    scene?.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) v?.isTexture && v.dispose(); m.dispose(); }
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}

export const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
