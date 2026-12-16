export function heroTransitionSequence(gsap, wide, blackHoleScene) {
  const reel = document.querySelector('.flight-reel');
  if (!reel) return null;

  const content = reel.querySelector('.opening-content');
  const footer = reel.querySelector('.film-foot');
  reel.classList.add('cinematic-flight');

  const bhProxy = { approach: 0, intensity: 1 };

  const sequence = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: reel,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: ({ progress }) => {
        content.inert = progress > .46;
        footer.inert = progress > .49;
      }
    }
  });

  // Stage 01 & 02 (0.04 -> 0.65): Exit hero copy cleanly while approaching the event horizon
  sequence.to(
    '.opening-content, .film-foot',
    { y: wide ? -52 : -20, autoAlpha: 0, duration: 0.42, stagger: 0.04 },
    0.04
  );

  if (blackHoleScene) {
    sequence
      .to(
        bhProxy,
        {
          approach: 0.55,
          intensity: 1.08,
          duration: 0.45,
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
          approach: 0.14,
          intensity: 0.72,
          duration: 0.48,
          onUpdate: () => {
            blackHoleScene.setApproach(bhProxy.approach);
            blackHoleScene.setIntensity(bhProxy.intensity);
          }
        },
        0.5
      );
  }

  return () => {
    sequence.scrollTrigger?.kill();
    sequence.kill();
    reel.classList.remove('cinematic-flight');
    content.inert = false;
    footer.inert = false;
  };
}
