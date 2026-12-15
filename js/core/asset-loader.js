/* ==========================================================================
   Asset Loader — Predictive Preloading & Non-Blocking Decode Ahead of Scenes
   ========================================================================== */

export class AssetLoader {
  constructor() {
    this.observers = [];
    this.prewarmed = new Set();
  }

  prewarmSelector(selector) {
    if (!selector || this.prewarmed.has(selector)) return;
    const container = document.querySelector(selector);
    if (!container) return;
    this.prewarmed.add(selector);

    container.querySelectorAll('img').forEach((img) => {
      if (img.dataset.src && !img.getAttribute('src')) {
        img.src = img.dataset.src;
      }
      if (img.loading === 'lazy') {
        img.loading = 'eager';
      }
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }

  init() {
    const stages = document.querySelectorAll('[data-lazy-stage]');
    if (!stages.length || typeof IntersectionObserver !== 'function') return;

    stages.forEach((stage) => {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          stage.querySelectorAll('img').forEach((img) => {
            if (img.dataset.src && !img.getAttribute('src')) {
              img.src = img.dataset.src;
            }
            if (img.loading === 'lazy') img.loading = 'eager';
            if (typeof img.decode === 'function') {
              img.decode().catch(() => {});
            }
          });
        },
        { rootMargin: '900px 0px' }
      );
      observer.observe(stage);
      this.observers.push(observer);
    });
  }

  destroy() {
    this.observers.forEach((obs) => obs.disconnect());
    this.observers = [];
    this.prewarmed.clear();
  }
}
