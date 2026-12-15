/* ==========================================================================
   Black Hole Opening Choreography — 1.6s Non-Blocking Scientific Film Intro
   ========================================================================== */

export function blackHoleOpeningSequence(gsap, blackHoleScene) {
  const entrance = gsap.timeline({ defaults: { ease: 'power3.out' } });

  if (blackHoleScene) {
    const proxy = { intensity: 0.14 };
    blackHoleScene.setIntensity(0.14);
    entrance.to(
      proxy,
      {
        intensity: 1.0,
        duration: 1.35,
        ease: 'power2.out',
        onUpdate: () => blackHoleScene.setIntensity(proxy.intensity)
      },
      0.05
    );
  } else {
    entrance.from(
      '.bh-fallback',
      {
        opacity: 0.25,
        scale: 1.05,
        duration: 1.1
      },
      0
    );
  }

  // Masked ASTRATHON wordmark reveal (fast initial paint for strong LCP)
  entrance
    .from(
      '#film-title span',
      {
        yPercent: 42,
        opacity: 0.72,
        duration: 0.65
      },
      0.08
    )
    // Supporting eyebrow & logline
    .from(
      '.opening .chapter, .logline',
      {
        y: 8,
        opacity: 0,
        duration: 0.56,
        stagger: 0.09
      },
      0.32
    )
    // Controls & scroll metadata bar (non-blocking)
    .from(
      '.opening .hero-actions, .film-foot',
      {
        y: 8,
        opacity: 0,
        duration: 0.52,
        stagger: 0.09
      },
      0.48
    );

  return entrance;
}
