/* ==========================================================================
   Black Hole WebGL Scene — Adaptive Quality, Deferred Compile & Cursor Lens
   ========================================================================== */

import vertexSource from '../../shaders/black-hole/vertex.glsl?raw';
import fragmentSource from '../../shaders/black-hole/fragment.glsl?raw';

export class BlackHoleScene {
  constructor(stageEl, canvasEl, perf, ticker) {
    this.stageEl = stageEl;
    this.canvas = canvasEl;
    this.perf = perf;
    this.gl = null;
    this.program = null;
    this.buffer = null;
    this.uniforms = {};
    this.ticker = ticker;
    this.visible = false;
    this.budget = 2;
    this.samples = [];
    this.lastDraw = 0;
    this.destroyed = false;
    this.active = true;
    this.hidden = document.hidden;
    this.lastFrameTs = 0;
    this.lastScaleSwitch = 0;
    this.lastCssW = 0;
    this.lastCssH = 0;
    this.lastDpr = 0;
    this.elapsed = 0;
    this.unsubPerf = null;

    this.state = {
      approach: 0,
      smoothApproach: 0,
      intensity: 1,
      smoothIntensity: 1,
      pageScroll: 0,
      smoothPageScroll: 0,
      parallaxX: 0,
      parallaxY: 0,
      targetParallaxX: 0,
      targetParallaxY: 0,
      lensStrength: 0,
      lastPointer: -Infinity
    };

    this.onResize = this.handleResize.bind(this);
    this.onPointerMove = this.handlePointerMove.bind(this);
    this.onContextLost = this.handleContextLost.bind(this);
    this.onContextRestored = this.handleContextRestored.bind(this);
    this.tick = this.tick.bind(this);
  }

  init() {
    this.canvas.addEventListener('webglcontextlost', this.onContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestored);
    this.observer = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.sync();
    });
    this.observer.observe(this.stageEl);
    this.resize = new ResizeObserver(this.onResize);
    this.resize.observe(this.stageEl);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.unsubPerf = this.perf.onChange(() => this.sync());
    this.motion = this.perf.reducedMotionQuery;
    this.onMotion = () => this.sync();
    this.motion.addEventListener('change', this.onMotion);
  }

  // Procedural SVG gradient fallback only when the WebGL context is unavailable.
  showSketch() {
    this.canvas.style.display = 'none';
    if (this.sketch) return;
    const stars = Array.from({ length: 120 }, (_, i) =>
      'M' + ((i * 257) % 991 - 495) + ' ' + ((i * i * 37) % 997 - 498) + 'h1').join('');
    this.stageEl.insertAdjacentHTML('beforeend', `
      <svg class="gravity-sketch" viewBox="-500 -500 1000 1000">
        <defs>
          <radialGradient id="bhDiskLight">
            <stop offset=".32" stop-color="#fff4db"/>
            <stop offset=".50" stop-color="#f28c38"/>
            <stop offset=".74" stop-color="#9e360c" stop-opacity=".42"/>
            <stop offset="1" stop-color="#360d02" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <path d="${stars}" stroke="#9a8d82" opacity=".45"/>
        <g transform="rotate(-18)">
          <ellipse rx="145" ry="132" cy="-22" fill="url(#bhDiskLight)" opacity=".72"/>
          <ellipse rx="420" ry="42" fill="url(#bhDiskLight)"/>
          <circle r="108" fill="#000000"/>
          <ellipse rx="360" ry="20" cy="14" fill="url(#bhDiskLight)" opacity=".55"/>
        </g>
      </svg>`);
    this.sketch = this.stageEl.lastElementChild;
    this.setApproach(this.state.approach);
  }

  setupWebGL() {
    const gl = this.canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'default',
      preserveDrawingBuffer: false
    });

    if (!gl) return false;
    this.gl = gl;

    const vs = this.compileShader(gl.VERTEX_SHADER, vertexSource);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return false;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }

    gl.useProgram(program);
    this.program = program;

    const triangle = new Float32Array([-1, -1, 3, -1, -1, 3]);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, triangle, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    this.uniforms = {
      uAxis: gl.getUniformLocation(program, 'uAxis'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uApproach: gl.getUniformLocation(program, 'uApproach'),
      uIntensity: gl.getUniformLocation(program, 'uIntensity'),
      uQuality: gl.getUniformLocation(program, 'uQuality'),
      uPageScroll: gl.getUniformLocation(program, 'uPageScroll'),
      uResolution: gl.getUniformLocation(program, 'uResolution'),
      uCursorLens: gl.getUniformLocation(program, 'uCursorLens')
    };

    return true;
  }

  compileShader(type, src) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  handleResize() {
    if (!this.program || !this.visible || !this.active || this.hidden) return;
    const { width, height } = this.stageEl.getBoundingClientRect();
    if (!width || !height) return;

    const profile = this.profile;
    const scaleFactor = [0.65, 0.8, 1.0][profile] ?? 0.8;
    const cfg = this.perf.getConfig();
    const baseDpr = Math.min(window.devicePixelRatio || 1, cfg.dprCap || 1.5);
    // Keep internal render scale relative to capped DPR while bounding max fill-rate at 60 FPS
    const maxPixels = 1650000;
    const dpr = Math.min(baseDpr * scaleFactor, Math.sqrt(maxPixels / (width * height)));

    if (
      Math.abs(width - this.lastCssW) < 1 &&
      Math.abs(height - this.lastCssH) < 1 &&
      Math.abs(dpr - this.lastDpr) < 0.02
    ) {
      return;
    }

    this.lastCssW = width;
    this.lastCssH = height;
    this.lastDpr = dpr;
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.renderFrame(0);
  }

  get profile() {
    return Math.min(this.budget, Math.round(this.perf.getConfig().shaderQuality*2));
  }

  handlePointerMove(e) {
    if (e.pointerType !== 'mouse' || !this.visible || !this.active || this.profile !== 2 || !this.perf?.isRichDesktop || window.innerWidth < 901) return;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1 - (e.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    const state = this.state;
    if (state.lensStrength < .01) {
      state.parallaxX = x;
      state.parallaxY = y;
    }
    state.targetParallaxX = x;
    state.targetParallaxY = y;
    state.lastPointer = performance.now();
  }

  handleContextLost(e) {
    e.preventDefault();
    this.ticker.remove(this.tick);
    this.program = this.buffer = null;
    this.lastCssW = this.lastCssH = this.lastDpr = 0;
    this.showSketch();
  }

  handleContextRestored() {
    if (this.destroyed) return;
    this.sketch?.remove();
    this.sketch = null;
    this.canvas.style.display = '';
    this.sync();
  }

  resetView() {
    this.setApproach(0);
    this.setIntensity(1);
    this.setPageScroll(0);
    this.state.smoothApproach = 0;
    this.state.smoothIntensity = 1;
    this.state.smoothPageScroll = 0;
    this.setActive(true);
  }

  setApproach(val) {
    this.state.approach = Math.max(0, Math.min(1, Number(val) || 0));
    this.sketch?.style.setProperty('--zoom', 1 + 0.62 * this.state.approach ** 2);
  }

  setIntensity(val) {
    this.state.intensity = Math.max(0, Math.min(1.3, Number(val) || 0));
  }

  setPageScroll(val) {
    this.state.pageScroll = Math.max(0, Math.min(1, Number(val) || 0));
  }

  setActive(flag) {
    const next = Boolean(flag);
    if (this.active === next) return;
    this.active = next;
    this.sync();
  }

  setHidden(flag) {
    this.hidden = flag;
    this.sync();
  }

  sync() {
    this.ticker.remove(this.tick);
    if (this.destroyed || !this.active || !this.visible || this.hidden || this.sketch) return;
    if (!this.program && !this.setupWebGL()) {
      this.showSketch();
      return;
    }
    this.lastFrameTs = this.lastDraw = 0;
    this.handleResize();
    if (!this.perf.prefersReducedMotion && !this.perf.saveData) this.ticker.add(this.tick);
  }

  renderFrame(dtSeconds) {
    const gl = this.gl;
    if (!gl || !this.program || gl.isContextLost()) return;

    this.elapsed += dtSeconds;
    const state = this.state;
    const follow = dtSeconds > 0 ? 1 - Math.exp(-dtSeconds * 12) : 1;
    const scrollFollow = dtSeconds > 0 ? 1 - Math.exp(-dtSeconds * 14) : 1;

    state.smoothApproach += (state.approach - state.smoothApproach) * scrollFollow;
    state.smoothIntensity += (state.intensity - state.smoothIntensity) * scrollFollow;
    state.smoothPageScroll += (state.pageScroll - state.smoothPageScroll) * scrollFollow;
    state.parallaxX += (state.targetParallaxX - state.parallaxX) * follow;
    state.parallaxY += (state.targetParallaxY - state.parallaxY) * follow;
    const engaged = this.perf.isRichDesktop && performance.now() - state.lastPointer < 240;
    state.lensStrength += ((engaged ? 1 : 0) - state.lensStrength) *
      (dtSeconds > 0 ? 1 - Math.exp(-dtSeconds * (engaged ? 10 : 3.8)) : 1);

    const quality = this.profile * 0.5;
    const angle = 0.87 + 0.105 * state.smoothApproach;
    gl.uniform2f(this.uniforms.uAxis, Math.cos(angle), Math.sin(angle));

    gl.uniform1f(this.uniforms.uTime, this.elapsed);
    gl.uniform1f(this.uniforms.uApproach, state.smoothApproach);
    gl.uniform1f(this.uniforms.uIntensity, state.smoothIntensity);
    gl.uniform1f(this.uniforms.uQuality, quality);
    gl.uniform1f(this.uniforms.uPageScroll, state.smoothPageScroll);
    gl.uniform2f(this.uniforms.uResolution, this.canvas.width, this.canvas.height);
    gl.uniform3f(this.uniforms.uCursorLens, state.parallaxX, state.parallaxY, state.lensStrength);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  tick() {
    if (this.motion.matches || document.hidden) {
      this.ticker.remove(this.tick);
      return;
    }
    const now = performance.now();
    const delta = this.lastFrameTs ? now - this.lastFrameTs : 16.67;
    this.lastFrameTs = now;

    this.perf.recordFrameDelta(delta);

    // Sustained performance window + 6s cooldown prevents resolution oscillation on transient GC spikes
    if (this.profile > 0 && delta > 0 && delta < 250) {
      this.samples.push(delta);
      if (this.samples.length >= 45) {
        const mean = this.samples.reduce((sum, ms) => sum + ms, 0) / this.samples.length;
        this.samples.length = 0;
        if (mean > 22 && now - this.lastScaleSwitch > 6000) {
          this.budget = Math.max(0, this.profile - 1);
          this.lastScaleSwitch = now;
          this.handleResize();
          return;
        }
      }
    }

    const dtSeconds = this.lastDraw ? Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000)) : 0;
    this.lastDraw = now;
    this.renderFrame(dtSeconds);
  }

  destroy() {
    this.destroyed = true;
    this.ticker.remove(this.tick);
    this.observer?.disconnect();
    this.resize?.disconnect();
    this.sketch?.remove();
    this.motion?.removeEventListener('change', this.onMotion);
    if (this.unsubPerf) this.unsubPerf();
    window.removeEventListener('pointermove', this.onPointerMove);
    this.canvas?.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas?.removeEventListener('webglcontextrestored', this.onContextRestored);
    if (this.gl && this.buffer) this.gl.deleteBuffer(this.buffer);
    if (this.gl && this.program) {
      this.gl.deleteProgram(this.program);
    }
  }
}
