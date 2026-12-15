/* ==========================================================================
   Hero Opening Animation — 0–2.0s Non-Blocking Sci-Fi Film Introduction
   ========================================================================== */

export function openingSequence(gsap) {
  const entrance = gsap.timeline({ defaults: { ease: 'power3.out' } });

  // 0.00–0.45s: Establish orbital environment & subtle atmospheric light
  entrance
    .from('.hero-stage .field', {
      opacity: 0.45,
      scale: 1.07,
      duration: 0.85
    }, 0)
    // 0.25–1.35s: Reveal spacecraft with subtle depth settle
    .from('.hero-stage .subject-drift', {
      xPercent: -2.2,
      yPercent: -1.2,
      scale: 1.055,
      rotation: -0.9,
      duration: 1.3
    }, 0.18)
    // 0.48–1.50s: Masked ASTRATHON wordmark reveal
    .from('#film-title span', {
      yPercent: 106,
      duration: 0.95
    }, 0.48)
    // 1.05–1.85s: Supporting eyebrow, logline, controls & scroll indicator
    .from('.opening .chapter, .logline', {
      y: 10,
      opacity: 0,
      duration: 0.72,
      stagger: 0.12
    }, 1.02)
    .from('.opening .hero-actions, .film-foot', {
      y: 10,
      opacity: 0,
      duration: 0.68,
      stagger: 0.12
    }, 1.2);

  return entrance;
}
