/* ==========================================================================
   Track & Award Animations — Editorial Reveals
   ========================================================================== */

export function trackAnimations(gsap) {
  const indexEl = document.querySelector('.track-editorial-list');
  if (!indexEl) return null;

  const rowTweens = gsap.from('.track-item', {
    opacity: 0.25,
    duration: 0.45,
    ease: 'power2.out',
    scrollTrigger: {
      trigger: indexEl,
      start: 'top 90%',
      once: true
    }
  });

  // Choreographed award top-rule hairline draw without bouncy vertical offsets
  const awardsGrid = document.querySelector('.awards-grid');
  const awardTweens = awardsGrid
    ? gsap.from('.award-item', {
        opacity: 0.3,
        duration: 0.48,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: awardsGrid,
          start: 'top 90%',
          once: true,
          onEnter: () => awardsGrid.classList.add('is-illuminated')
        }
      })
    : null;

  return () => {
    rowTweens.scrollTrigger?.kill();
    rowTweens.kill();
    awardTweens?.scrollTrigger?.kill();
    awardTweens?.kill();
  };
}

export function animateTrackDescription(gsap, descEl) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (descEl) {
    gsap.fromTo(
      descEl,
      { opacity: 0.35, y: 6 },
      { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out', overwrite: 'auto' }
    );
  }
}
