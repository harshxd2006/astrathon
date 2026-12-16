import { maskedLines } from './typography-animation';

export function saturnFlyby(gsap, wide) {
  const stage = document.getElementById('saturn-stage');
  if (!stage) return;

  const camera = stage.querySelector('.saturn-camera');
  const rear = stage.querySelector('.saturn-rear');
  const near = stage.querySelector('.saturn-near');
  const stars = stage.querySelector('.planet-stars');
  const flight = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true }
  });

  // Ease through closest approach. All subjects share the same camera.
  flight.fromTo(camera, {
    scale: wide ? .86 : .94, xPercent: 4, yPercent: 4
  }, {
    scale: 1.03, xPercent: 0, yPercent: 0, duration: .48, ease: 'sine.inOut'
  }, 0).to(camera, {
    scale: wide ? 1.34 : 1.15, xPercent: wide ? -9 : -3,
    yPercent: -5, duration: .52, ease: 'sine.inOut'
  }, .48);

  // Each half changes apparent depth around the same projected ring axis.
  // The globe retains its silhouette and the original shadow across its face.
  flight.fromTo(rear, { scaleY: 1.025, skewX: -.4 }, {
    scaleY: wide ? .89 : .96, skewX: wide ? 1.25 : .4, duration: 1
  }, 0).fromTo(near, { scaleY: .99, skewX: -.4 }, {
    scaleY: wide ? .84 : .94, skewX: wide ? 2.5 : .6, duration: 1
  }, 0).fromTo(stars, { xPercent: 1, yPercent: 1, opacity: .13 }, {
    xPercent: wide ? -2 : 0, yPercent: -1, opacity: .22, duration: .66
  }, 0).to(stars, { opacity: .07, duration: .34 }, .66);

  flight.fromTo('.planet-subtitle', { x: wide ? -12 : 0, opacity: .45 },
    { x: 0, opacity: 1, duration: .21 }, .13);
  const heading = maskedLines(gsap, stage.querySelector('h2'));
  return () => {
    flight.scrollTrigger?.kill();
    flight.kill();
    heading?.scrollTrigger?.kill();
    heading?.kill();
  };
}
