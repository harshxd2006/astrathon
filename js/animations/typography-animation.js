/* ==========================================================================
   Typography Animation — Masked Line Reveals & Restrained Editorial Staggers
   ========================================================================== */

export function maskedLines(gsap, heading, options = {}) {
  if (!heading) return null;
  const spans = heading.querySelectorAll('.line-mask > span');
  if (!spans.length) return null;

  return gsap.from(spans, {
    yPercent: 108,
    duration: options.duration || 1.02,
    stagger: options.stagger || 0.11,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: heading,
      start: options.start || 'top 90%',
      toggleActions: 'play none none reverse'
    }
  });
}

export function editorialFade(gsap, elements, triggerEl, options = {}) {
  if (!elements || (elements.length !== undefined && !elements.length)) return null;
  return gsap.from(elements, {
    y: options.y ?? 16,
    opacity: 0,
    duration: options.duration || 0.72,
    stagger: options.stagger || 0.12,
    ease: 'power2.out',
    scrollTrigger: {
      trigger: triggerEl,
      start: options.start || 'top 86%',
      toggleActions: 'play none none reverse'
    }
  });
}
