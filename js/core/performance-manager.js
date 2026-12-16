/* ==========================================================================
   Adaptive Performance Manager — High / Balanced / Lite Profiles & Hysteresis
   ========================================================================== */

export const QUALITY_PROFILES = {
  high: {
    tier: 'high',
    keepFullStaticImages: true,
    dprCap: 1.5,
    renderScale: 1.0,
    shaderQuality: 1.0,
    parallaxScale: 1.0,
    cursorGravity: true,
    wormholeTransition: 'rich',
    smoothScroll: true,
    ambientMotion: true
  },
  balanced: {
    tier: 'balanced',
    keepFullStaticImages: true,
    dprCap: 1.5,
    renderScale: 0.8,
    shaderQuality: 0.5,
    parallaxScale: 0.55,
    cursorGravity: false,
    wormholeTransition: 'balanced',
    smoothScroll: false,
    ambientMotion: true
  },
  lite: {
    tier: 'lite',
    keepFullStaticImages: true,
    dprCap: 1.25,
    renderScale: 0.65,
    shaderQuality: 0,
    parallaxScale: 0,
    cursorGravity: false,
    wormholeTransition: 'fade',
    smoothScroll: false,
    ambientMotion: false
  }
};

export class PerformanceManager {
  constructor() {
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.listeners = new Set();
    this.samples = [];
    this.lastSwitchAt = 0;
    this.cooldownMs = 8000;
    this.lockedByPreference = this.prefersReducedMotion || this.saveData;
    this.tier = this.computeInitialTier();

    this.onMotionPrefChange = () => {
      this.lockedByPreference = this.prefersReducedMotion || this.saveData;
      const next = this.lockedByPreference ? 'lite' : this.computeInitialTier();
      this.setTier(next, true);
    };
    if (typeof this.reducedMotionQuery.addEventListener === 'function') {
      this.reducedMotionQuery.addEventListener('change', this.onMotionPrefChange);
    }
  }

  get prefersReducedMotion() {
    return this.reducedMotionQuery.matches;
  }

  get saveData() {
    return Boolean(navigator.connection && navigator.connection.saveData);
  }

  get isRichDesktop() {
    return this.tier === 'high' && !this.prefersReducedMotion && !this.saveData;
  }

  computeInitialTier() {
    if (this.prefersReducedMotion || this.saveData) return 'lite';

    const wide = window.matchMedia('(min-width: 901px)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 4;

    if (wide && finePointer && cores >= 4 && mem >= 4) {
      return 'high';
    }
    if (cores <= 2 || mem <= 2) {
      return 'lite';
    }
    return 'balanced';
  }

  getConfig() {
    return QUALITY_PROFILES[this.tier] || QUALITY_PROFILES.balanced;
  }

  onChange(fn) {
    if (typeof fn !== 'function') return () => {};
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  setTier(nextTier, force = false) {
    if (!QUALITY_PROFILES[nextTier] || nextTier === this.tier) return false;
    const now = performance.now();
    if (!force && now - this.lastSwitchAt < this.cooldownMs) return false;

    this.tier = nextTier;
    this.lastSwitchAt = now;
    this.samples.length = 0;
    const cfg = this.getConfig();
    this.listeners.forEach((cb) => {
      try {
        cb(cfg, nextTier);
      } catch {
        // Ignore subscriber error
      }
    });
    return true;
  }

  /**
   * Feeds real frame deltas (ms) from active rendering or GSAP ticker.
   * Uses rolling averages + hysteresis cooldown to prevent rapid oscillation.
   */
  recordFrameDelta(deltaMs) {
    if (this.lockedByPreference) return;
    if (!Number.isFinite(deltaMs) || deltaMs <= 0 || deltaMs > 250) return;

    this.samples.push(deltaMs);
    if (this.samples.length < 30) return;

    const avg = this.samples.reduce((sum, v) => sum + v, 0) / this.samples.length;
    const slowCount = this.samples.filter((v) => v > 28).length;
    this.samples.length = 0;

    if (this.tier === 'high' && (avg > 26 || slowCount >= 10)) {
      this.setTier('balanced');
    } else if (this.tier === 'balanced' && (avg > 34 || slowCount >= 14)) {
      this.setTier('lite');
    }
  }

  bindAmbientLifecycle(element, timeline) {
    if (!element || !timeline) return () => {};
    let inViewport = false;

    const syncState = () => {
      const pause = !inViewport || document.hidden || this.prefersReducedMotion || !this.getConfig().ambientMotion;
      timeline.paused(pause);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((entry) => entry.isIntersecting);
        syncState();
      },
      { rootMargin: '120px 0px' }
    );

    observer.observe(element);
    document.addEventListener('visibilitychange', syncState);
    const unsub = this.onChange(syncState);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncState);
      unsub();
      timeline.kill();
    };
  }

  destroy() {
    this.listeners.clear();
    if (typeof this.reducedMotionQuery.removeEventListener === 'function') {
      this.reducedMotionQuery.removeEventListener('change', this.onMotionPrefChange);
    }
  }
}
