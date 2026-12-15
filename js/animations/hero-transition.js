/* ==========================================================================
   Hero Transition — 5-Stage Scrubbed Black Hole Approach into Space Continuation
   ========================================================================== */

import { travelShot } from './spacecraft-travel';

export function heroTransitionSequence(gsap, wide, blackHoleScene) {
  const reel = document.querySelector('.flight-reel');
  if (!reel) return null;

  const opening = reel.querySelector('.opening');
  const travel = reel.querySelector('.voyage');
  reel.classList.add('cinematic-flight');
  if (travel) travel.inert = true;

  const bhProxy = { approach: 0, intensity: 1 };

  const sequence = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: reel,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: ({ progress }) => {
        if (opening) opening.inert = progress > 0.36;
        if (travel) travel.inert = progress < 0.56;
        if (blackHoleScene) {
          blackHoleScene.setActive(progress < 0.58);
        }
      },
      onLeave: () => {
        if (blackHoleScene) blackHoleScene.setActive(false);
      },
      onEnterBack: () => {
        if (blackHoleScene) blackHoleScene.setActive(true);
      }
    }
  });

  // Stage 01 & 02 (0.02 -> 0.42): Exit hero copy cleanly while black hole grows & warps space
  sequence.to(
    '.opening-content, .film-foot',
    { y: wide ? -56 : -22, autoAlpha: 0, duration: 0.22, stagger: 0.02 },
    0.04
  );

  if (blackHoleScene) {
    // Stage 02 -> 04: Continuous gravitational approach & passage into event horizon
    sequence
      .to(
        bhProxy,
        {
          approach: 0.56,
          intensity: 1.14,
          duration: 0.32,
          onUpdate: () => {
            blackHoleScene.setApproach(bhProxy.approach);
            blackHoleScene.setIntensity(bhProxy.intensity);
          }
        },
        0.02
      )
      .to(
        bhProxy,
        {
          approach: 1.0,
          intensity: 0.88,
          duration: 0.22,
          onUpdate: () => {
            blackHoleScene.setApproach(bhProxy.approach);
            blackHoleScene.setIntensity(bhProxy.intensity);
          }
        },
        0.34
      );
  } else {
    // Static / Low-power fallback camera scale & dark horizon fade
    sequence
      .to(
        '.bh-fallback',
        { scale: wide ? 1.38 : 1.24, xPercent: wide ? -5 : 0, duration: 0.48 },
        0
      )
      .to('.black-hole-stage', { opacity: 0.08, duration: 0.16 }, 0.40);
  }

  // Stage 04 -> 05 (0.48 -> 0.58): Blend dark singularity passage seamlessly into Departure
  sequence
    .to('#hero', { autoAlpha: 0, duration: 0.14 }, 0.45)
    .fromTo('.voyage', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.20 }, 0.47);

  // Stage 05 Continuation: Second scene into Exploration (Astronaut)
  travelShot(sequence, wide);

  return () => {
    sequence.scrollTrigger?.kill();
    sequence.kill();
    reel.classList.remove('cinematic-flight');
    if (opening) opening.inert = false;
    if (travel) travel.inert = false;
  };
}
