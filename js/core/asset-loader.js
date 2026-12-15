/* ==========================================================================
   Asset Loader — Progressive Decode & Pre-Warming for Upcoming Scenes
   ========================================================================== */

export class AssetLoader {
  constructor() {
    this.observers = [];
  }

  init() {
    const stages = document.querySelectorAll('[data-lazy-stage]');
    if (!stages.length || typeof IntersectionObserver !== 'function') return;

    stages.forEach((stage) => {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          stage.querySelectorAll('img[loading="lazy"]').forEach((img) => {
            img.loading = 'eager';
            if (typeof img.decode === 'function') {
              img.decode().catch(() => {});
            }
          });
        },
        { rootMargin: '600px 0px' }
      );
      observer.observe(stage);
      this.observers.push(observer);
    });
  }

  destroy() {
    this.observers.forEach((obs) => obs.disconnect());
    this.observers = [];
  }
}
