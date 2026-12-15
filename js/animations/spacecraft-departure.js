/* ==========================================================================
   Scroll-Controlled Spacecraft Departure — 5-Stage Scrubbed Expedition
   ========================================================================== */

import { travelShot } from './spacecraft-travel';

export function departureSequence(gsap, wide) {
  const reel = document.querySelector('.flight-reel');
  if (!reel) return null;

  const opening = reel.querySelector('.opening');
  const travel = reel.querySelector('.voyage');
  reel.classList.add('cinematic-flight');
  travel.inert = true;

  const sequence = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: reel,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: ({ progress }) => {
        opening.inert = progress > 0.36;
        travel.inert = progress < 0.56;
      }
    }
  });

  // Stage 01 & 02 (0.04 -> 0.48): Hero typography exits while spacecraft departs diagonally
  sequence
    .to(
      '.opening-content, .film-foot',
      { y: wide ? -72 : -26, autoAlpha: 0, duration: 0.22, stagger: 0.02 },
      0.045
    )
    .to(
      '.hero-stage .field',
      { scale: 1.095, xPercent: -1.4, yPercent: -0.9, duration: 0.58 },
      0
    )
    .to(
      '.hero-stage .subject-track',
      {
        xPercent: wide ? 21 : 11,
        yPercent: 9,
        scale: wide ? 0.45 : 0.6,
        rotation: 3.6,
        duration: 0.50,
        ease: 'power1.inOut'
      },
      0.025
    )
    // Stage 03 (0.34 -> 0.56): Engine illumination surge & atmospheric light flare transition
    .fromTo(
      '.hero-thruster-glow',
      { opacity: 0 },
      { opacity: 0.85, duration: 0.16 },
      0.28
    )
    .to('.hero-stage .subject-track', { opacity: 0, duration: 0.14 }, 0.42)
    .to('.hero-thruster-glow', { opacity: 0, duration: 0.12 }, 0.44)
    .to('.flight-flare', { opacity: 0.72, duration: 0.11 }, 0.43)
    .fromTo('.voyage', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.18 }, 0.49)
    .to('.flight-flare', { opacity: 0, duration: 0.16 }, 0.54);

  // Stage 04 & 05: Second spacecraft travel + transition into orbital exploration
  travelShot(sequence, wide);

  return () => {
    sequence.scrollTrigger?.kill();
    sequence.kill();
    reel.classList.remove('cinematic-flight');
    opening.inert = false;
    travel.inert = false;
  };
}
