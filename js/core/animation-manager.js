/* ==========================================================================
   Animation Manager — Single-Clock Coordination & Deferred WebGL Initialization
   ========================================================================== */

import { BlackHoleScene } from '../scenes/black-hole-scene';
import { blackHoleOpeningSequence } from '../animations/black-hole-animation';
import { heroTransitionSequence } from '../animations/hero-transition';
import { trackAnimations } from '../animations/track-animation';
import { timelineAnimations } from '../animations/timeline-animation';

export class AnimationManager {
  constructor(gsap, ScrollTrigger, perf, smoothScroll, timelineCtrl) {
    this.gsap = gsap;
    this.ScrollTrigger = ScrollTrigger;
    this.perf = perf;
    this.smoothScroll = smoothScroll;
    this.timelineCtrl = timelineCtrl;
    this.mm = null;
    this.onVisibility = null;
    this.onOrientation = null;
    this.blackHoleScene = null;
    this.bootTimer = 0;
  }

  init() {
    const { gsap, ScrollTrigger, perf, timelineCtrl } = this;

    const bhStage = document.getElementById('black-hole-stage');
    const bhCanvas = document.getElementById('black-hole-canvas');
    const hasCanvas = Boolean(bhStage && bhCanvas);

    if (hasCanvas) {
      this.blackHoleScene = new BlackHoleScene(bhStage, bhCanvas, perf, gsap.ticker);
    }

    this.mm = gsap.matchMedia();

    this.mm.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        wide: '(min-width: 901px)',
        compact: '(max-width: 900px)',
        tall: '(min-height: 531px)'
      },
      (context) => {
        this.blackHoleScene?.resetView();
        if (!context.conditions.motion || perf.saveData) return;

        const wide = context.conditions.wide && perf.isRichDesktop;
        const cleanups = [];
        const sceneRef = this.blackHoleScene;

        if (context.conditions.tall) {
          const releaseFlight = heroTransitionSequence(gsap, wide, sceneRef);
          if (releaseFlight) cleanups.push(releaseFlight);
        }

        if (sceneRef) {
          const finaleTrigger = ScrollTrigger.create({
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
            onUpdate: ({ progress }) => {
              sceneRef.setPageScroll(progress);
              // Keep balanced readability intensity across content sections, then swell smoothly at Register/Footer
              if (progress > 0.78) {
                const finaleRamp = (progress - 0.78) / 0.22;
                sceneRef.setIntensity(0.72 + finaleRamp * 0.22);
              } else if (!context.conditions.tall || window.scrollY > window.innerHeight * 1.9) {
                sceneRef.setIntensity(0.72);
              }
            }
          });
          cleanups.push(() => finaleTrigger.kill());
        }

        const heroTl = blackHoleOpeningSequence(gsap, sceneRef);
        if (heroTl) cleanups.push(() => heroTl.kill());

        const releaseTracks = trackAnimations(gsap, wide);
        if (releaseTracks) cleanups.push(releaseTracks);

        const releaseTimeline = timelineAnimations(gsap, ScrollTrigger, timelineCtrl, wide);
        if (releaseTimeline) cleanups.push(releaseTimeline);

        const revealEls = gsap.utils.toArray('[data-reveal]');
        revealEls.forEach((el) => {
          const tween = gsap.from(el, {
            opacity: 0.25,
            duration: 0.42,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true
            }
          });
          cleanups.push(() => {
            tween.scrollTrigger?.kill();
            tween.kill();
          });
        });

        return () => {
          cleanups.forEach((fn) => fn());
        };
      }
    );

    // Defer WebGL compilation until after first paint so LCP & main-thread paint stay fast
    if (this.blackHoleScene) {
      window.requestAnimationFrame(() => {
        this.bootTimer = window.setTimeout(() => {
          this.blackHoleScene?.init();
        }, 40);
      });
    }

    this.onVisibility = () => {
      if (document.hidden) {
        this.smoothScroll.setActive(false);
        this.blackHoleScene?.setHidden(true);
        if (typeof gsap.ticker.sleep === 'function') gsap.ticker.sleep();
      } else {
        this.smoothScroll.setActive(true);
        this.blackHoleScene?.setHidden(false);
        if (typeof gsap.ticker.wake === 'function') gsap.ticker.wake();
        ScrollTrigger.update();
      }
    };
    document.addEventListener('visibilitychange', this.onVisibility);

    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
    }
    this.onOrientation = () => {
      window.setTimeout(() => ScrollTrigger.refresh(), 220);
    };
    window.addEventListener('orientationchange', this.onOrientation, { passive: true });
  }

  destroy() {
    if (this.bootTimer) window.clearTimeout(this.bootTimer);
    if (this.mm) this.mm.revert();
    if (this.blackHoleScene) {
      this.blackHoleScene.destroy();
      this.blackHoleScene = null;
    }
    if (this.onVisibility) {
      document.removeEventListener('visibilitychange', this.onVisibility);
    }
    if (this.onOrientation) {
      window.removeEventListener('orientationchange', this.onOrientation);
    }
  }
}
