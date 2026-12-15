/* ==========================================================================
   Smooth Scroll — Lenis + GSAP ScrollTrigger Single-Ticker Synchronization
   ========================================================================== */

import Lenis from 'lenis';

export class SmoothScroll {
  constructor(gsap, ScrollTrigger, perf = null) {
    this.gsap = gsap;
    this.ScrollTrigger = ScrollTrigger;
    this.perf = perf;
    this.lenis = null;
    this.tickerFn = null;
    this.mm = null;
    this.unsubPerf = null;
  }

  init() {
    this.mm = this.gsap.matchMedia();
    this.mm.add('(prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
      if (this.perf && !this.perf.getConfig().smoothScroll) {
        return;
      }

      this.lenis = new Lenis({
        autoRaf: false,
        duration: 1.12,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        prevent: (el) => Boolean(el.closest('.modal-backdrop, .mobile-drawer'))
      });

      this.lenis.on('scroll', this.ScrollTrigger.update);
      this.tickerFn = (time) => this.lenis && this.lenis.raf(time * 1000);
      this.gsap.ticker.add(this.tickerFn);
      this.gsap.ticker.lagSmoothing(0);

      if (this.perf) {
        this.unsubPerf = this.perf.onChange((cfg) => {
          if (!cfg.smoothScroll && this.lenis) {
            this.disableLenis();
          }
        });
      }

      return () => {
        this.disableLenis();
        if (this.unsubPerf) {
          this.unsubPerf();
          this.unsubPerf = null;
        }
      };
    });
  }

  disableLenis() {
    if (this.tickerFn) {
      this.gsap.ticker.remove(this.tickerFn);
      this.tickerFn = null;
    }
    if (this.lenis) {
      this.lenis.destroy();
      this.lenis = null;
    }
  }

  scrollToTarget(selector) {
    const el = document.querySelector(selector);
    if (!el) return;

    const header = document.querySelector('.site-header');
    const offset = header ? header.offsetHeight : 0;

    if (this.lenis) {
      this.lenis.scrollTo(el, { offset: -offset });
    } else {
      window.scrollTo({
        top: window.scrollY + el.getBoundingClientRect().top - offset,
        behavior: 'smooth'
      });
    }

    if (selector === '#main-content') {
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
    }
  }

  setActive(active) {
    if (!this.lenis) return;
    if (active) this.lenis.start();
    else this.lenis.stop();
  }

  destroy() {
    if (this.mm) this.mm.revert();
  }
}
