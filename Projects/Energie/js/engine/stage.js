/* Interactive canvas (orbit, zoom, animation) and high quality still renders */
(function (EN) {
  const { V, clamp } = EN;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  class Stage {
    constructor(canvas, { scene, style = 'daylight', hour = 10.5, spin = true, view = {} }) {
      this.canvas = canvas;
      this.renderer = new EN.Renderer(canvas, { shadowSize: Math.min(window.innerWidth, 900) < 700 ? 1024 : 2048 });
      this.camera = { az: 0.65, el: 0.5, zoom: 1, fov: 0.42 };
      this.spin = spin && !reduced(); this.motion = !reduced();
      this.state = { solar: 1, wind: 1, charge: 0.72 };
      this.time = 2.2; this.last = 0; this.dirty = true; this.onScreen = true;
      this.setStyle(style); this.setHour(hour); this.setScene(scene, view);
      this.controls();
      new ResizeObserver(() => { this.dirty = true; }).observe(canvas);
      new IntersectionObserver(([e]) => { this.onScreen = e.isIntersecting; this.dirty = true; }).observe(canvas);
      requestAnimationFrame((t) => this.loop(t));
    }
    setScene(key, view = {}) {
      this.key = key; this.scene = EN.scenes[key].build();
      Object.assign(this.camera, { az: 0.65, el: 0.5, zoom: 1 }, this.scene.view, view);
      this.dirty = true;
    }
    setStyle(key) { this.palette = EN.palette(key); this.dirty = true; }
    setHour(h) { this.hour = h; this.light = EN.daylight(h); this.dirty = true; }
    orbit(daz, del) { this.camera.az += daz; this.camera.el = clamp(this.camera.el + del, 0.08, 1.25); this.dirty = true; }
    zoom(f) { this.camera.zoom = clamp(this.camera.zoom * f, 0.6, 1.6); this.dirty = true; }
    controls() {
      const c = this.canvas; let drag = null;
      c.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); this.spin = false; c.dispatchEvent(new Event('en:grab')); });
      c.addEventListener('pointermove', (e) => {
        if (!drag) return;
        this.orbit(-(e.clientX - drag[0]) * 0.008, (e.clientY - drag[1]) * 0.005);
        drag = [e.clientX, e.clientY];
      });
      ['pointerup', 'pointercancel'].forEach((n) => c.addEventListener(n, () => { drag = null; }));
      c.addEventListener('keydown', (e) => {
        const move = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
        if (move) { this.spin = false; this.orbit(...move); }
        else if (e.key === '+' || e.key === '=') this.zoom(0.9);
        else if (e.key === '-') this.zoom(1.1);
        else return;
        e.preventDefault();
      });
    }
    loop(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000 || 0); this.last = now;
      if (this.onScreen && (this.motion || this.dirty)) {
        if (this.motion) this.time += dt;
        if (this.spin) this.camera.az += dt * 0.12;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(this.canvas.clientWidth * dpr), h = Math.round(this.canvas.clientHeight * dpr);
        if (w && h) {
          if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
          this.renderer.render({ scene: this.scene, camera: this.camera, palette: this.palette, time: this.time,
            env: Object.assign({}, this.light, this.state) });
          this.dirty = false;
        }
      }
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  /* Stills average many slightly different lights, which gives soft shadows and real occlusion. */
  let studio = null;
  function still(target, { scene: key, style = 'daylight', hour = 10.5, samples = 24, view = {}, time = 2.2 }) {
    if (!studio) studio = new EN.Renderer(document.createElement('canvas'), { shadowSize: 1024, preserve: true });
    const w = target.width, h = target.height, gl = studio.gl;
    studio.canvas.width = w; studio.canvas.height = h;
    const scene = EN.scenes[key].build(), light = EN.daylight(hour), palette = EN.palette(style);
    const camera = Object.assign({ az: 0.65, el: 0.5, zoom: 1, fov: 0.42 }, scene.view, view);
    const sum = new Float32Array(w * h * 4), px = new Uint8Array(w * h * 4), rnd = EN.random(41);
    for (let i = 0; i < samples; i++) {
      const r = Math.sqrt((i + 0.5) / samples) * 0.85, a = i * 2.39996;
      const env = Object.assign({}, light, { solar: 1, wind: 1, charge: 0.72, occSoft: 0.006, occ: 0.62, soft: 0.003,
        topDir: V.norm([Math.cos(a) * r, Math.sqrt(1 - r * r), Math.sin(a) * r]),
        sunDir: V.norm(V.add(light.sunDir, [(rnd() - 0.5) * 0.09, (rnd() - 0.5) * 0.09, (rnd() - 0.5) * 0.09])) });
      studio.render({ scene, camera, palette, env, time, jitter: [rnd() - 0.5, rnd() - 0.5] });
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let k = 0; k < px.length; k++) sum[k] += px[k];
    }
    const ctx = target.getContext('2d'), img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4, alpha = sum[s + 3] / samples;
        for (let c = 0; c < 3; c++) img.data[d + c] = alpha ? (sum[s + c] / samples) * 255 / alpha : 0;
        img.data[d + 3] = alpha;
      }
    ctx.putImageData(img, 0, 0);
  }

  /* render a queue of stills one per frame, only when they scroll near the view */
  const queue = []; let busy = false;
  function pump() {
    const job = queue.shift();
    if (!job) { busy = false; return; }
    try { still(job.el, job.opts); job.el.dataset.ready = 'true'; } catch (err) { console.error(err); EN.fallback(job.el); }
    requestAnimationFrame(() => setTimeout(pump, 0));
  }
  function lazyStill(el, opts) {
    el._opts = opts;
    if (!el._watch) {
      el._watch = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        el._watch.unobserve(el);
        queue.push({ el, opts: el._opts });
        if (!busy) { busy = true; requestAnimationFrame(pump); }
      }, { rootMargin: '300px' });
    }
    el._watch.unobserve(el); el._watch.observe(el);
  }

  function fallback(el) {
    const note = document.createElement('p');
    note.className = 'no-gl';
    note.textContent = 'This 3D illustration needs WebGL2. Try a current version of Chrome, Edge, Firefox or Safari.';
    el.replaceWith(note);
  }

  Object.assign(EN, { Stage, still, lazyStill, fallback });
})(window.EN);
