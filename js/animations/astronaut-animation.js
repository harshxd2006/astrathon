/* ==========================================================================
   Floating Astronaut — Scroll Trajectory + Isolated Zero-Gravity Drift Wrapper
   ========================================================================== */

import { maskedLines, editorialFade } from './typography-animation';

export function astronautScene(gsap, wide, perf) {
  const plate = document.querySelector('.astronaut-plate');
  if (!plate) return null;

  const track = plate.querySelector('.subject-track');
  const driftEl = plate.querySelector('.subject-drift');
  const field = plate.querySelector('.field');

  // Scroll-controlled primary position: arrives from off-canvas & exits upward-left
  const path = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#about',
      start: 'top bottom',
      end: 'bottom top',
      scrub: true
    }
  });

  path
    .fromTo(
      plate,
      { opacity: 0.25 },
      { opacity: 1, duration: 0.28, ease: 'sine.out' },
      0
    )
    .fromTo(
      track,
      {
        xPercent: wide ? 14 : 6,
        yPercent: wide ? 14 : 10,
        scale: 0.86,
        rotation: 3.4
      },
      {
        xPercent: 0,
        yPercent: 0,
        scale: 0.99,
        rotation: 0,
        duration: 0.52
      },
      0
    )
    .to(track, {
      xPercent: wide ? -8 : -4,
      yPercent: -10,
      scale: 1.06,
      rotation: -2.4,
      duration: 0.48
    }, 0.52)
    .fromTo(
      field,
      { scale: 1.06, yPercent: 1.6 },
      { scale: 1.11, yPercent: -1.8, duration: 1 },
      0
    );

  // Separate ambient zero-gravity drift wrapper (11.8s smooth sine float)
  const drift = gsap.timeline({
    paused: true,
    repeat: -1,
    yoyo: true,
    defaults: { ease: 'sine.inOut' }
  });
  drift.to(driftEl, {
    x: wide ? 14 : 6,
    y: wide ? -18 : -9,
    rotation: 2.8,
    duration: 11.8
  });

  const releaseLifecycle = perf.bindAmbientLifecycle(plate, drift);
  const headingTween = maskedLines(gsap, document.querySelector('.mission-copy h2'));
  const copyTween = editorialFade(
    gsap,
    '.mission-copy p:not(.chapter)',
    '.mission-copy h2',
    { y: 12, stagger: 0.16 }
  );

  return () => {
    path.scrollTrigger?.kill();
    path.kill();
    releaseLifecycle();
    headingTween?.scrollTrigger?.kill();
    headingTween?.kill();
    copyTween?.scrollTrigger?.kill();
    copyTween?.kill();
  };
}
