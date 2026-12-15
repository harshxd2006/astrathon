import { maskedLines } from './typography-animation';

export function timelineAnimations(gsap, ScrollTrigger, controller, wide) {
  const axis = document.querySelector('#timeline .timeline-axis');
  if (!axis || !controller?.phases.length) return;
  const path = axis.querySelector('.trajectory-progress');
  const craft = axis.querySelector('.trajectory-craft');
  const cursor = { progress: 0 };
  let samples = [];
  let height = 0;
  let selected = -1;

  // Cache the flight path in screen coordinates only when its geometry changes.
  // Interpolate by height so each stop coincides with its actual schedule row.
  function draw() {
    if (!samples.length) return;
    const y = cursor.progress * height;
    let lo = 0, hi = samples.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].y < y) lo = mid;
      else hi = mid;
    }
    const a = samples[lo], b = samples[hi];
    const t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y || 1)));
    const x = a.x + (b.x - a.x) * t;
    const angle = Math.atan2(b.y-a.y, b.x-a.x) * 180 / Math.PI;
    craft.setAttribute('transform', `translate(${x} ${y}) rotate(${angle}) scale(${wide ? 1 : .78})`);
    path.style.strokeDashoffset = 1 - (lo + t) / (samples.length - 1);
    const next = controller.nodeHeights.reduce((closest, v, i, heights) =>
      Math.abs(y-v) < Math.abs(y-heights[closest]) ? i : closest, 0);
    if (controller.userSelected) selected = -1;
    else if (next !== selected) {
      controller.setActivePhase(next);
      selected = next;
    }
  }
  function samplePath() {
    const length = path.getTotalLength();
    height = axis.clientHeight;
    const count = Math.max(64, Math.ceil(length / 5));
    samples = Array.from({length:count+1}, (_,i)=>path.getPointAtLength(length*i/count));
    draw();
  }
  samplePath();
  const remeasure = () => {
    samplePath();
    flight.scrollTrigger.refresh();
  };
  axis.addEventListener('trajectorylayout', remeasure);
  axis.classList.add('has-flight');
  const flight = gsap.to(cursor, {
    progress:1, ease:'none', onUpdate:draw,
    scrollTrigger:{trigger:axis,start:'top 55%',end:'bottom 55%',scrub:.22,invalidateOnRefresh:true}
  });
  const title = maskedLines(gsap, document.querySelector('#timeline h2'));
  const orbit = wide && gsap.fromTo('.schedule-planet',{yPercent:-4},{yPercent:8,ease:'none',
    scrollTrigger:{trigger:'#timeline .timeline-header',start:'top bottom',end:'bottom top',scrub:true}});
  return () => {
    axis.removeEventListener('trajectorylayout', remeasure);
    axis.classList.remove('has-flight');
    for(const tween of [flight,title,orbit]) if(tween){tween.scrollTrigger?.kill();tween.kill();}
    path.style.removeProperty('stroke-dashoffset');
  };
}
