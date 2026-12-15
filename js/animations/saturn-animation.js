/* ==========================================================================
   Saturn Orbital Flyby — 5-Stage Cassini-Inspired 2.5D Scroll Choreography
   ========================================================================== */

import { maskedLines } from './typography-animation';

export function saturnFlyby(gsap, wide, perf) {
  const stage = document.querySelector('#saturn-stage');
  if (!stage) return null;

  const subject = stage.querySelector('.planet-subject');
  const stars = stage.querySelector('.planet-stars');
  const rim = stage.querySelector('.planet-rim');
  const dust = stage.querySelector('.saturn-orbital-dust');
  const heading = stage.querySelector('.planet-copy h2');

  const flyby = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: stage,
      start: 'top bottom',
      end: 'bottom top',
      scrub: true
    }
  });

  // Stage 01 (0.00 -> 0.20): Distant observation & atmospheric reveal
  flyby
    .fromTo(
      subject,
      {
        scale: wide ? 0.8 : 0.88,
        xPercent: wide ? 8 : 3,
        yPercent: 7,
        rotateX: wide ? 5 : 2,
        rotateY: wide ? -6 : -2
      },
      {
        scale: wide ? 0.92 : 0.95,
        xPercent: wide ? 3 : 1,
        yPercent: 2,
        rotateX: wide ? 2 : 1,
        rotateY: wide ? -2 : 0,
        duration: 0.22
      },
      0
    )
    .fromTo(
      rim,
      { opacity: 0.08, scale: 0.88 },
      { opacity: 0.42, scale: 0.98, duration: 0.24 },
      0
    )
    // Stage 02 (0.20 -> 0.48): Orbital approach (scale climbs, sunlit crescent enters)
    .to(
      subject,
      {
        scale: wide ? 1.04 : 1.01,
        xPercent: wide ? -1 : 0,
        yPercent: -1,
        rotateX: 0,
        rotateY: wide ? 2 : 1,
        duration: 0.28
      },
      0.22
    )
    .to(
      rim,
      { opacity: 0.68, scale: 1.04, duration: 0.28 },
      0.22
    )
    // Stage 03 (0.48 -> 0.72): Ring exploration (depth separation with foreground dust & starfield)
    .to(
      subject,
      {
        scale: wide ? 1.12 : 1.05,
        xPercent: wide ? -4.5 : -2,
        yPercent: -3.5,
        rotateX: wide ? -2.5 : -1,
        rotateY: wide ? 4.5 : 2,
        duration: 0.24
      },
      0.50
    )
    // Stage 04 (0.72 -> 0.90): Orbital passage alongside ring plane
    .to(
      subject,
      {
        scale: wide ? 1.16 : 1.07,
        xPercent: wide ? -8 : -3.5,
        yPercent: -6,
        rotateX: wide ? -3.5 : -1,
        rotateY: wide ? 6 : 2,
        duration: 0.26
      },
      0.74
    )
    // Stage 05 (0.86 -> 1.00): Atmospheric fade into Challenge Tracks index
    .to(
      rim,
      { opacity: 0.2, duration: 0.14 },
      0.86
    );

  // Independent deep-space starfield counter-parallax
  if (stars) {
    flyby.fromTo(
      stars,
      { xPercent: -2.2, yPercent: 2.5, opacity: 0.16 },
      { xPercent: 3.0, yPercent: -2.5, opacity: 0.46, duration: 1 },
      0
    );
  }

  // Independent foreground orbital ice-dust / ring-plane gleams
  if (dust) {
    flyby.fromTo(
      dust,
      { xPercent: wide ? 10 : 4, yPercent: 5, opacity: 0.12 },
      { xPercent: wide ? -12 : -5, yPercent: -5, opacity: 0.58, duration: 1 },
      0
    );
  }

  // Subtle ambient rim breathing suspended outside viewport
  let ambientCleanup = () => {};
  if (rim && perf) {
    const pulse = gsap.timeline({
      paused: true,
      repeat: -1,
      yoyo: true,
      defaults: { ease: 'sine.inOut' }
    });
    pulse.to(rim, { filter: 'brightness(1.16)', duration: 6.5 });
    ambientCleanup = perf.bindAmbientLifecycle(stage, pulse);
  }

  const headingTween = maskedLines(gsap, heading);

  return () => {
    flyby.scrollTrigger?.kill();
    flyby.kill();
    ambientCleanup();
    headingTween?.scrollTrigger?.kill();
    headingTween?.kill();
  };
}
