import * as THREE from 'three';
import { damp } from './math.js';

function tierOf(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 0;
  if (matchMedia('(pointer: coarse)').matches || /intel|uhd graphics|iris|mali|adreno/i.test(name)) return 1;
  return 2;
}

// Owns the canvas, sizing, pointer, scroll and the frame loop for one direction.
export class Stage {
  constructor(host, { tone = THREE.NoToneMapping, exposure = 1, shadows = null, antialias = true, dpr = [1, 1.5, 2], pixels = [0.5e6, 1.15e6, 4.5e6] } = {}) {
    this.host = host;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'gl';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.prepend(this.canvas);
    try { this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__capture }); } catch (e) { this.canvas.remove(); throw e; }
    this.renderer.toneMapping = tone;
    this.renderer.toneMappingExposure = exposure;
    if (shadows !== null) { this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = shadows; }
    this.tier = tierOf(this.renderer.getContext());
    this.maxDpr = dpr[this.tier]; this.pixels = pixels[this.tier];
    this.scale = 1;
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
  }
  on(target, type, fn, opts) { target.addEventListener(type, fn, opts); this.listeners.push(() => target.removeEventListener(type, fn, opts)); }
  onResize(fn) { this.resizers.push(fn); }
  // The canvas is as tall as the window without a phone's address bar, so the bar sliding away changes nothing here.
  resize(force = false) {
    const w = this.host.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, ratio = devicePixelRatio;
    if (!force && w === this.w && h === this.h && ratio === this.ratio) return;
    this.w = w; this.h = h; this.ratio = ratio;
    this.renderer.setDrawingBufferSize(w, h, Math.min(ratio || 1, this.maxDpr, Math.max(0.75, Math.sqrt(this.pixels / (w * h)))) * this.scale);
    for (const fn of this.resizers) fn(this.w, this.h);
  }
  // Drops resolution one step at a time when frames run long, like a game would. After five smooth seconds it tries a step up again,
  // and gives up once two such steps have proved too much. When even the smallest picture is no faster, it is the browser that holds
  // the rate (saving battery, for one), and the full picture comes back for good.
  watch(ms) {
    if (this.fixed) return; this.slow = this.seen ? this.slow * 0.94 + ms * 0.06 : ms; this.seen = (this.seen || 0) + 1;
    const step = (k) => { this.scale = Math.min(1, this.scale * k); this.seen = 0; this.slow = 0; this.resize(true); };
    const limit = this.scale > 0.9 ? 20 : 24;                            // the first step comes early, the next ones only when it really stutters
    if (this.seen > 50 && this.slow > limit && this.scale < 0.62) { if (this.slow > this.first * 0.92) { this.fixed = true; step(9); } }
    else if (this.seen > 50 && this.slow > limit) { this.first ??= this.slow; if (this.rose) this.fails = (this.fails || 0) + 1; this.rose = false; step(0.85); }
    else if (this.seen > 300 && this.slow < 18 && this.scale < 1 && (this.fails || 0) < 2) { this.rose = true; step(1 / 0.85); }
    else if (this.seen > 900) this.rose = false;
  }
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
      if (raw < 250 && document.visibilityState === 'visible') this.watch(raw);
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
