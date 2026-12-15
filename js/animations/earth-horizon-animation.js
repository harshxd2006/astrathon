/* ==========================================================================
   Final Earth Horizon — Rising Planet, Solar Bloom & Masked Arrival Headline
   ========================================================================== */

import { maskedLines, editorialFade } from './typography-animation';

export function earthArrival(gsap, wide) {
  const section = document.querySelector('#register');
  if (!section) return null;

  const timeline = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      start: 'top bottom',
      end: 'bottom center',
      scrub: true
    }
  });

  timeline
    .fromTo(
      '.earth-sky',
      { scale: 1.08, yPercent: -2 },
      { scale: 1.01, yPercent: 2, duration: 1 },
      0
    )
    .fromTo(
      '.earth-horizon',
      { yPercent: wide ? 10 : 6, scale: wide ? 1.08 : 1.05 },
      { yPercent: 0, scale: 1.01, duration: 1 },
      0
    )
    .fromTo(
      '.sunlight',
      { opacity: 0.06, yPercent: 8, scale: 0.94 },
      { opacity: 0.92, yPercent: -1, scale: 1.04, duration: 0.88 },
      0.12
    );

  const headingTween = maskedLines(gsap, document.querySelector('.destination-copy h2'));
  const copyTween = editorialFade(
    gsap,
    '.destination-copy > p:not(.chapter), .destination-copy .boarding',
    '.destination-copy',
    { y: 14, stagger: 0.14, start: 'top 82%' }
  );

  return () => {
    timeline.scrollTrigger?.kill();
    timeline.kill();
    headingTween?.scrollTrigger?.kill();
    headingTween?.kill();
    copyTween?.scrollTrigger?.kill();
    copyTween?.kill();
  };
}
