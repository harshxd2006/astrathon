/* ==========================================================================
   Timeline Animation — Scroll Rail Progression & Milestone Focus
   ========================================================================== */

export function timelineAnimations(gsap, ScrollTrigger, timelineController, wide) {
  const section = document.querySelector('#timeline');
  if (!section) return null;

  const cleanups = [];
  const milestones = Array.from(document.querySelectorAll('.timeline-phase'));

  milestones.forEach((phaseEl, idx) => {
    const activate = () => {
      if (timelineController && !timelineController.userSelected) {
        timelineController.setActivePhase(idx);
      }
    };
    const st = ScrollTrigger.create({
      trigger: phaseEl,
      start: 'top 62%',
      onEnter: activate,
      onEnterBack: activate
    });
    cleanups.push(() => st.kill());

    const revealTween = gsap.from(phaseEl, {
      y: 16,
      opacity: 0.25,
      duration: 0.55,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: phaseEl,
        start: 'top 90%',
        toggleActions: 'play none none reverse'
      }
    });
    cleanups.push(() => {
      revealTween.scrollTrigger?.kill();
      revealTween.kill();
    });
  });

  const railTween = gsap.to('.timeline-rail-progress', {
    scaleY: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: '.timeline-list',
      start: 'top center',
      end: 'bottom center',
      scrub: true
    }
  });
  cleanups.push(() => {
    railTween.scrollTrigger?.kill();
    railTween.kill();
  });

  if (wide) {
    const orbitTween = gsap.to('.schedule-orbit-preview', {
      scale: 1.12,
      rotation: 3.5,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true
      }
    });
    cleanups.push(() => {
      orbitTween.scrollTrigger?.kill();
      orbitTween.kill();
    });
  }

  return () => cleanups.forEach((fn) => fn());
}
