/* ==========================================================================
   Animation Manager — Coordinates WebGL Black Hole, Motion Modules & Lifecycle
   ========================================================================== */

import { BlackHoleScene } from '../scenes/black-hole-scene';
import { blackHoleOpeningSequence } from '../animations/black-hole-animation';
import { heroTransitionSequence } from '../animations/hero-transition';
import { astronautScene } from '../animations/astronaut-animation';
import { saturnFlyby } from '../animations/saturn-animation';
import { trackAnimations } from '../animations/track-animation';
import { timelineAnimations } from '../animations/timeline-animation';
import { earthArrival } from '../animations/earth-horizon-animation';

export class AnimationManager {
  constructor(gsap, ScrollTrigger, perf, smoothScroll, timelineCtrl) {
    this.gsap = gsap;
    this.ScrollTrigger = ScrollTrigger;
    this.perf = perf;
    this.smoothScroll = smoothScroll;
    this.timelineCtrl = timelineCtrl;
    this.mm = null;
    this.onVisibility = null;
    this.blackHoleScene = null;
  }

  init() {
    const { gsap, ScrollTrigger, perf, timelineCtrl } = this;

    const bhStage = document.getElementById('black-hole-stage');
    const bhCanvas = document.getElementById('black-hole-canvas');
    let hasWebGL = false;

    if (bhStage && bhCanvas) {
      this.blackHoleScene = new BlackHoleScene(bhStage, bhCanvas, perf);
      hasWebGL = this.blackHoleScene.init();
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
        if (!context.conditions.motion || perf.saveData) return;

        const wide = context.conditions.wide && (navigator.hardwareConcurrency || 4) >= 4;
        const cleanups = [];
        const activeScene = hasWebGL ? this.blackHoleScene : null;

        if (context.conditions.tall) {
          const releaseFlight = heroTransitionSequence(gsap, wide, activeScene);
          if (releaseFlight) cleanups.push(releaseFlight);
        }

        const heroTl = blackHoleOpeningSequence(gsap, activeScene);
        if (heroTl) cleanups.push(() => heroTl.kill());

        const releaseAstronaut = astronautScene(gsap, wide, perf);
        if (releaseAstronaut) cleanups.push(releaseAstronaut);

        const releaseSaturn = saturnFlyby(gsap, wide, perf);
        if (releaseSaturn) cleanups.push(releaseSaturn);

        const releaseTracks = trackAnimations(gsap, wide);
        if (releaseTracks) cleanups.push(releaseTracks);

        const releaseTimeline = timelineAnimations(gsap, ScrollTrigger, timelineCtrl, wide);
        if (releaseTimeline) cleanups.push(releaseTimeline);

        const releaseEarth = earthArrival(gsap, wide);
        if (releaseEarth) cleanups.push(releaseEarth);

        const revealEls = gsap.utils.toArray('[data-reveal]');
        revealEls.forEach((el) => {
          const delay = parseFloat(el.getAttribute('data-reveal-delay') || '0');
          const tween = gsap.from(el, {
            y: 18,
            opacity: 0,
            duration: 0.65,
            delay,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              toggleActions: 'play none none reverse'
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
  }

  destroy() {
    if (this.mm) this.mm.revert();
    if (this.blackHoleScene) {
      this.blackHoleScene.destroy();
      this.blackHoleScene = null;
    }
    if (this.onVisibility) {
      document.removeEventListener('visibilitychange', this.onVisibility);
    }
  }
}
