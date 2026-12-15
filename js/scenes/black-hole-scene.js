/* ==========================================================================
   Black Hole WebGL Scene — Lightweight Analytic Relativistic Shader Stage
   ========================================================================== */

import vertexSource from '../../shaders/black-hole/vertex.glsl?raw';
import fragmentSource from '../../shaders/black-hole/fragment.glsl?raw';

export class BlackHoleScene {
  constructor(stageEl, canvasEl, perf) {
    this.stageEl = stageEl;
    this.canvas = canvasEl;
    this.perf = perf;
    this.gl = null;
    this.program = null;
    this.buffer = null;
    this.uniforms = {};
    this.rafId = 0;
    this.destroyed = false;
    this.active = true;
    this.hidden = document.hidden;
    this.lastFrameTs = 0;
    this.elapsed = 0;
    this.slowFrames = 0;
    this.resolutionScale = 1.0;

    this.state = {
      approach: 0,
      intensity: 1,
      parallaxX: 0,
      parallaxY: 0,
      targetParallaxX: 0,
      targetParallaxY: 0
    };

    this.onResize = this.handleResize.bind(this);
    this.onPointerMove = this.handlePointerMove.bind(this);
    this.onContextLost = this.handleContextLost.bind(this);
    this.onContextRestored = this.handleContextRestored.bind(this);
    this.tick = this.tick.bind(this);
  }

  init() {
    if (!this.canvas || this.perf?.prefersReducedMotion || this.perf?.saveData) {
      return false;
    }

    const ok = this.setupWebGL();
    if (!ok) {
      this.stageEl?.classList.add('is-fallback');
      return false;
    }

    this.handleResize();
    window.addEventListener('resize', this.onResize, { passive: true });
    if (window.matchMedia('(hover: hover)').matches && this.perf?.isRichDesktop) {
      window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    }
    this.canvas.addEventListener('webglcontextlost', this.onContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestored);

    this.stageEl?.classList.add('is-webgl-ready');
    this.renderFrame(0);
    this.startLoop();
    return true;
  }

  setupWebGL() {
    const gl = this.canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    });

    if (!gl) return false;
    this.gl = gl;

    const vs = this.compileShader(gl.VERTEX_SHADER, vertexSource);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vs || !fs) return false;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }

    gl.useProgram(program);
    this.program = program;

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    this.uniforms = {
      uTime: gl.getUniformLocation(program, 'uTime'),
      uApproach: gl.getUniformLocation(program, 'uApproach'),
      uIntensity: gl.getUniformLocation(program, 'uIntensity'),
      uQuality: gl.getUniformLocation(program, 'uQuality'),
      uResolution: gl.getUniformLocation(program, 'uResolution'),
      uParallax: gl.getUniformLocation(program, 'uParallax')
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
    if (!this.gl || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const isCompactOrLowPower = !this.perf?.isRichDesktop || window.innerWidth <= 900;
    const baseDpr = isCompactOrLowPower ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.5);
    const dpr = Math.max(0.7, baseDpr * this.resolutionScale);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.gl.viewport(0, 0, width, height);
    }
  }

  handlePointerMove(e) {
    const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * -2;
    this.state.targetParallaxX = nx;
    this.state.targetParallaxY = ny;
  }

  handleContextLost(e) {
    e.preventDefault();
    this.stopLoop();
    this.stageEl?.classList.remove('is-webgl-ready');
    this.stageEl?.classList.add('is-fallback');
  }

  handleContextRestored() {
    if (this.destroyed) return;
    if (this.setupWebGL()) {
      this.stageEl?.classList.remove('is-fallback');
      this.stageEl?.classList.add('is-webgl-ready');
      this.handleResize();
      this.startLoop();
    }
  }

  setApproach(val) {
    this.state.approach = Math.max(0, Math.min(1, Number(val) || 0));
  }

  setIntensity(val) {
    this.state.intensity = Math.max(0, Math.min(1.3, Number(val) || 0));
  }

  setActive(flag) {
    const next = Boolean(flag);
    if (this.active === next) return;
    this.active = next;
    if (this.active && !this.hidden) {
      this.lastFrameTs = 0;
      this.startLoop();
    } else {
      this.stopLoop();
    }
  }

  setHidden(flag) {
    this.hidden = Boolean(flag);
    if (!this.hidden && this.active) {
      this.lastFrameTs = 0;
      this.startLoop();
    } else {
      this.stopLoop();
    }
  }

  renderFrame(dtSeconds) {
    const gl = this.gl;
    if (!gl || !this.program || gl.isContextLost()) return;

    this.elapsed += dtSeconds;
    this.state.parallaxX += (this.state.targetParallaxX - this.state.parallaxX) * 0.06;
    this.state.parallaxY += (this.state.targetParallaxY - this.state.parallaxY) * 0.06;

    const quality = !this.perf?.isRichDesktop || window.innerWidth <= 900 ? 0.55 : 1.0;

    gl.uniform1f(this.uniforms.uTime, this.elapsed);
    gl.uniform1f(this.uniforms.uApproach, this.state.approach);
    gl.uniform1f(this.uniforms.uIntensity, this.state.intensity);
    gl.uniform1f(this.uniforms.uQuality, quality);
    gl.uniform2f(this.uniforms.uResolution, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.uniforms.uParallax, this.state.parallaxX, this.state.parallaxY);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  tick(now) {
    if (this.destroyed || !this.active || this.hidden) {
      this.rafId = 0;
      return;
    }

    const dt = this.lastFrameTs ? Math.min(0.05, (now - this.lastFrameTs) / 1000) : 0.016;
    const frameMs = this.lastFrameTs ? now - this.lastFrameTs : 16.6;
    this.lastFrameTs = now;

    // Adaptive resolution safeguard on low-FPS devices
    if (frameMs > 30 && this.resolutionScale > 0.72) {
      this.slowFrames += 1;
      if (this.slowFrames > 14) {
        this.resolutionScale = 0.72;
        this.slowFrames = 0;
        this.handleResize();
      }
    } else if (frameMs < 20 && this.slowFrames > 0) {
      this.slowFrames -= 1;
    }

    this.renderFrame(dt);
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  startLoop() {
    if (this.rafId || this.destroyed || !this.active || this.hidden) return;
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  stopLoop() {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  destroy() {
    this.destroyed = true;
    this.stopLoop();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    this.canvas?.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas?.removeEventListener('webglcontextrestored', this.onContextRestored);
    if (this.gl && this.program) {
      this.gl.deleteProgram(this.program);
    }
  }
}
