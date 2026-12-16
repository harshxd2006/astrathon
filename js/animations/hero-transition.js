/* ==========================================================================
   Hero Transition — Black Hole Approach, Wormhole Passage & Predictive Preload
   ========================================================================== */

import { travelShot } from './spacecraft-travel';

export function heroTransitionSequence(gsap, wide, blackHoleScene, perf, assetLoader) {
  const reel = document.querySelector('.flight-reel');
  if (!reel) return null;

  const opening = reel.querySelector('.opening');
  const travel = reel.querySelector('.voyage');
  const wormhole = reel.querySelector('.wormhole-iris');
  const cfg = perf ? perf.getConfig() : { wormholeTransition: wide ? 'rich' : 'balanced' };
  const richWormhole = cfg.wormholeTransition === 'rich';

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
        // Predictive pre-decoding of upcoming cinematic scenes before visibility
        if (assetLoader) {
          if (progress >= 0.42) assetLoader.prewarmSelector('#about');
          if (progress >= 0.78) assetLoader.prewarmSelector('#challenges');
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

  // Stage 01 & 02 (0.04 -> 0.40): Exit hero copy cleanly
  sequence.to(
    '.opening-content, .film-foot',
    { y: wide ? -52 : -20, autoAlpha: 0, duration: 0.22, stagger: 0.02 },
    0.04
  );

  sequence
    .from('.lens-story span', { autoAlpha: 0, duration: .045, stagger: .035 }, .24)
    .to('.lens-story', { autoAlpha: 0, duration: .07 }, .40);

  if (blackHoleScene) {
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
    sequence
      .to(
        '.bh-fallback',
        { scale: wide ? 1.32 : 1.18, xPercent: wide ? -4 : 0, duration: 0.46 },
        0
      )
      .to('.black-hole-stage', { opacity: 0.08, duration: 0.16 }, 0.40);
  }

  // Stage 04 Lightweight Radial Wormhole Iris Transition (GPU transform + opacity only)
  if (wormhole && cfg.wormholeTransition !== 'fade') {
    sequence
      .fromTo(
        wormhole,
        { opacity: 0, scale: 0.42 },
        { opacity: richWormhole ? 0.82 : 0.45, scale: richWormhole ? 1.55 : 1.15, duration: 0.14 },
        0.38
      )
      .to(wormhole, { opacity: 0, scale: richWormhole ? 2.2 : 1.35, duration: 0.12 }, 0.51);
  }

  // Stage 04 -> 05: Seamless blend from Event Horizon passage into Departure
  sequence
    .to('#hero', { autoAlpha: 0, duration: 0.14 }, 0.45)
    .fromTo('.voyage', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.20 }, 0.47);

  travelShot(sequence, wide);

  return () => {
    sequence.scrollTrigger?.kill();
    sequence.kill();
    reel.classList.remove('cinematic-flight');
    if (opening) opening.inert = false;
    if (travel) travel.inert = false;
  };
}
