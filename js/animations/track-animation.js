/* ==========================================================================
   Track Animations — Editorial Entrances & Smooth Masked Preview Transitions
   ========================================================================== */

export function trackAnimations(gsap, wide) {
  const indexEl = document.querySelector('.track-editorial-list');
  if (!indexEl) return null;

  const rowTweens = gsap.from('.track-item', {
    x: wide ? 24 : 10,
    opacity: 0,
    stagger: 0.09,
    duration: 0.65,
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
        y: 26,
        opacity: 0,
        duration: 0.8,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: previewEl,
          start: 'top 86%',
          toggleActions: 'play none none reverse'
        }
      })
    : null;

  const awardTweens = gsap.from('.award-item', {
    y: 20,
    opacity: 0,
    stagger: 0.1,
    duration: 0.65,
    ease: 'power2.out',
    scrollTrigger: {
      trigger: '.awards-grid',
      start: 'top 88%',
      toggleActions: 'play none none reverse'
    }
  });

  return () => {
    rowTweens.scrollTrigger?.kill();
    rowTweens.kill();
    previewTween?.scrollTrigger?.kill();
    previewTween?.kill();
    awardTweens.scrollTrigger?.kill();
    awardTweens.kill();
  };
}

export function animateTrackPreviewSwap(gsap, imgEl, captionEl) {
  if (!gsap || !imgEl) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.fromTo(
    imgEl,
    { opacity: 0.2, scale: 1.06 },
    { opacity: 1, scale: 1, duration: 0.55, ease: 'power2.out', overwrite: 'auto' }
  );

  if (captionEl) {
    gsap.fromTo(
      captionEl,
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out', overwrite: 'auto' }
    );
  }
}
