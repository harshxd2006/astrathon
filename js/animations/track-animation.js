/* ==========================================================================
   Track & Award Animations — Pre-Decoded Image Crossfades & Editorial Reveals
   ========================================================================== */

export function trackAnimations(gsap, wide) {
  const indexEl = document.querySelector('.track-editorial-list');
  if (!indexEl) return null;

  const rowTweens = gsap.from('.track-item', {
    x: wide ? 22 : 10,
    opacity: 0,
    stagger: 0.08,
    duration: 0.62,
    ease: 'power2.out',
    scrollTrigger: {
      trigger: indexEl,
      start: 'top 86%',
      toggleActions: 'play none none reverse'
    }
  });

  const previewEl = document.querySelector('.track-preview-frame');
  const previewTween = previewEl
    ? gsap.from(previewEl, {
        y: 22,
        opacity: 0,
        duration: 0.72,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: previewEl,
          start: 'top 86%',
          toggleActions: 'play none none reverse'
        }
      })
    : null;

  // Choreographed award top-rule hairline draw + typographic entrance
  const awardsGrid = document.querySelector('.awards-grid');
  const awardTweens = awardsGrid
    ? gsap.from('.award-item', {
        y: 18,
        opacity: 0,
        stagger: 0.12,
        duration: 0.68,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: awardsGrid,
          start: 'top 88%',
          toggleActions: 'play none none reverse',
          onEnter: () => awardsGrid.classList.add('is-illuminated'),
          onLeaveBack: () => awardsGrid.classList.remove('is-illuminated')
        }
      })
    : null;

  return () => {
    rowTweens.scrollTrigger?.kill();
    rowTweens.kill();
    previewTween?.scrollTrigger?.kill();
    previewTween?.kill();
    awardTweens?.scrollTrigger?.kill();
    awardTweens?.kill();
  };
}

export function animateTrackPreviewSwap(gsap, imgEl, captionEl, descEl) {
  if (!gsap || !imgEl) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.fromTo(
    imgEl,
    { opacity: 0.18, scale: 1.045 },
    { opacity: 1, scale: 1, duration: 0.52, ease: 'power2.out', overwrite: 'auto' }
  );

  if (captionEl) {
    gsap.fromTo(
      captionEl,
      { opacity: 0, y: 6 },
      { opacity: 1, y: 0, duration: 0.38, ease: 'power2.out', overwrite: 'auto' }
    );
  }

  if (descEl) {
    gsap.fromTo(
      descEl,
      { opacity: 0.35, y: 6 },
      { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out', overwrite: 'auto' }
    );
  }
}
