/* ==========================================================================
   Spacecraft Departure Scene — Continuous Forward Flight & Seamless Transition
   ========================================================================== */

export function travelShot(timeline, wide) {
  // 0.50 -> 1.00 within .flight-reel:
  // Beat 1 (0.50 -> 0.62): Establish spacecraft flight & background counter-parallax
  timeline
    .fromTo(
      '.travel-stage .field',
      { scale: 1.10, xPercent: 1.8, yPercent: 0.8, opacity: 1 },
      { scale: 1.02, xPercent: -1.6, yPercent: -0.8, duration: 0.42 },
      0.50
    )
    .fromTo(
      '.travel-stage .subject-track',
      {
        scale: wide ? 1.12 : 1.06,
        xPercent: wide ? 6 : 3,
        yPercent: 4,
        rotation: 1.4,
        opacity: 1
      },
      {
        scale: wide ? 0.58 : 0.68,
        xPercent: wide ? -18 : -13,
        yPercent: -10,
        rotation: -1.8,
        duration: 0.28,
        ease: 'power1.out'
      },
      0.50
    )
    // Beat 2 (0.54 -> 0.78): Thruster bloom + chapter typography
    .fromTo(
      '.travel-thruster-glow',
      { opacity: 0.38, scale: 0.94 },
      { opacity: 0.94, scale: 1.08, duration: 0.22 },
      0.54
    )
    .from('.voyage-title .chapter', { opacity: 0, y: 8, duration: .08 }, .52)
    .from('.voyage-title h2 .line-mask > span', { yPercent: 108, duration: .10 }, .53)
    .from('.thrust-copy', { opacity: 0, duration: .08 }, .58)
    // Hold the explanation through peak thrust.
    .to('.voyage-title', { autoAlpha: 0, y: -16, duration: .10 }, .82)
    // Beat 4 (0.78 -> 0.97): Spacecraft continues flying out upper-left while environment blends to #080b10
    .to(
      '.travel-stage .subject-track',
      {
        scale: wide ? 0.34 : 0.44,
        xPercent: wide ? -34 : -24,
        yPercent: wide ? -22 : -15,
        rotation: -3.2,
        duration: 0.20,
        ease: 'power1.in'
      },
      0.78
    )
    .to('.travel-thruster-glow', { opacity: 0.25, duration: 0.16 }, 0.78)
    .to('.travel-stage .subject-track', { opacity: 0, duration: 0.12 }, 0.85)
    .to('.travel-stage .field', { opacity: 0.16, duration: 0.18, ease: 'sine.inOut' }, 0.80);
}
