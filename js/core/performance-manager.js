/* ==========================================================================
   Performance Manager — Device Tiering, Reduced Motion & Offscreen Suspension
   ========================================================================== */

export class PerformanceManager {
  constructor() {
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  }

  get prefersReducedMotion() {
    return this.reducedMotionQuery.matches;
  }

  get saveData() {
    return Boolean(navigator.connection && navigator.connection.saveData);
  }

  get isRichDesktop() {
    const wide = window.matchMedia('(min-width: 901px)').matches;
    const cores = navigator.hardwareConcurrency || 4;
    return wide && cores >= 4 && !this.saveData && !this.prefersReducedMotion;
  }

  /**
   * Suspends an ambient GSAP timeline whenever its host element leaves the
   * viewport or the browser tab is backgrounded.
   */
  bindAmbientLifecycle(element, timeline) {
    if (!element || !timeline) return () => {};
    let inViewport = false;

    const syncState = () => {
      timeline.paused(!inViewport || document.hidden || this.prefersReducedMotion);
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

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncState);
      timeline.kill();
    };
  }
}
