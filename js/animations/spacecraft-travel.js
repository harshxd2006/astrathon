/* ==========================================================================
   Second Spacecraft Travelling Scene — Forward Flight & Nebula Parallax
   ========================================================================== */

export function travelShot(timeline, wide) {
  // Stage 04 (0.50 -> 0.90): Background starfield & ringed world parallax
  timeline
    .fromTo(
      '.travel-stage .field',
      { scale: 1.11, xPercent: 1.6, yPercent: 0.6 },
      { scale: 1.035, xPercent: -1.6, yPercent: -0.6, duration: 0.42 },
      0.50
    )
    // Independent 2nd spacecraft motion: forward diagonal travel + subtle scale reduction
    .fromTo(
      '.travel-stage .subject-track',
      {
        scale: wide ? 1.14 : 1.08,
        xPercent: wide ? 8 : 3,
        yPercent: 6,
        rotation: 1.6
      },
      {
        scale: wide ? 0.58 : 0.72,
        xPercent: wide ? -22 : -15,
        yPercent: -12,
        rotation: -2.4,
        duration: 0.42,
        ease: 'power1.out'
      },
      0.50
    )
    // Subtle blue engine plume intensification during forward burn
    .fromTo(
      '.travel-thruster-glow',
      { opacity: 0.35, scale: 0.92 },
      { opacity: 0.95, scale: 1.08, duration: 0.24 },
      0.54
    )
    .to(
      '.travel-thruster-glow',
      { opacity: 0.45, duration: 0.18 },
      0.78
    )
    // Masked departure chapter title
    .from('.voyage-title .chapter', { opacity: 0, y: 8, duration: 0.14 }, 0.64)
    .from('.voyage-title h2 .line-mask > span', { yPercent: 108, duration: 0.22 }, 0.66)
    // Stage 05 (0.86 -> 1.00): Soften travel scene smoothly into #080b10 exploration void
    .to('.voyage-title', { autoAlpha: 0, y: -18, duration: 0.12 }, 0.88)
    .to('.voyage', { opacity: 0.22, duration: 0.14 }, 0.86);
}
