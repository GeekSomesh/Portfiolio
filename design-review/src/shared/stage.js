import * as THREE from 'three';
import { damp } from './math.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export * from './math.js';
// Resolves once the browser has had a chance to put the page's text on screen.
export const painted = () => new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); setTimeout(done, 250); });

function tierOf(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 0;
  if (matchMedia('(pointer: coarse)').matches || /intel|uhd graphics|iris|mali|adreno/i.test(name)) return 1;
  return 2;
}

// Owns the canvas, sizing, pointer, scroll and the frame loop for one direction.
export class Stage {
  constructor(host, { tone = THREE.NoToneMapping, exposure = 1, shadows = null, antialias = true, dpr = [1, 1.5, 2] } = {}) {
    this.host = host;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'gl';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.prepend(this.canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__capture });
    this.renderer.toneMapping = tone;
    this.renderer.toneMappingExposure = exposure;
    if (shadows !== null) { this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = shadows; }
    this.tier = tierOf(this.renderer.getContext());
    this.maxDpr = dpr[this.tier];
    this.scale = 1;
    this.pointer = new THREE.Vector2();
    this.aim = new THREE.Vector2();
    this.listeners = [];
    this.resizers = [];
    this.time = 0;
    this.live = true;
    this.on(window, 'pointermove', (e) => { if (e.pointerType !== 'touch') this.aim.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); });
    this.on(window, 'resize', () => this.resize());
  }
  on(target, type, fn, opts) { target.addEventListener(type, fn, opts); this.listeners.push(() => target.removeEventListener(type, fn, opts)); }
  onResize(fn) { this.resizers.push(fn); }
  resize() {
    this.w = this.host.clientWidth || innerWidth;
    this.h = innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.maxDpr) * this.scale);
    this.renderer.setSize(this.w, this.h, false);
    for (const fn of this.resizers) fn(this.w, this.h);
  }
  // Drops resolution one step at a time when frames run long, like a game would.
  watch(ms) {
    this.slow = (this.slow || 0) * 0.94 + ms * 0.06;
    this.seen = (this.seen || 0) + 1;
    if (this.seen > 50 && this.slow > 24 && this.scale > 0.6) { this.scale *= 0.85; this.seen = 0; this.slow = 0; this.resize(); }
  }
  // Builds shaders on the driver's own threads, so the page keeps responding meanwhile. Each job: [object, camera, render target].
  async warm(jobs) {
    const r = this.renderer, all = jobs.map(([what, camera, target = null]) => { r.setRenderTarget(target); return r.compileAsync(what, camera); });
    r.setRenderTarget(null); await Promise.all(all);
  }
  async start(frame, { warm, ready } = {}) {
    this.resize();
    if (warm) { await this.warm(warm()); if (!this.live) return; }
    ready?.();
    let last = performance.now(), shown = false;
    const loop = (now) => {
      if (!this.live) return;
      this.raf = requestAnimationFrame(loop);
      const raw = Math.max(0, now - last); last = now;
      if (raw < 250 && document.visibilityState === 'visible') this.watch(raw);
      const dt = Math.min(raw / 1000, 1 / 20);
      this.time += dt;
      this.pointer.x = damp(this.pointer.x, calm.matches ? 0 : this.aim.x, 3.2, dt);
      this.pointer.y = damp(this.pointer.y, calm.matches ? 0 : this.aim.y, 3.2, dt);
      frame(dt, this.time);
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
