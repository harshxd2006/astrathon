/** Project a softened radial well onto an oblique plane. The depth and radius
 * are illustrative, dimensionless quantities chosen for this exhibit. */
function paintGrid(ctx, mass, compact) {
  const { width, height } = ctx.canvas;
  const center = width / 2;
  const horizon = height * .34;
  const strength = mass / 10;
  const depth = height * .42 * strength;
  const spread = .12 + .12 * strength;
  const divisions = compact ? 18 : 30;
  const steps = compact ? 54 : 90;

  ctx.clearRect(0, 0, width, height);
  const light = ctx.createRadialGradient(center, horizon, 0, center, horizon, width * .55);
  light.addColorStop(0, '#ffcc8f');
  light.addColorStop(.26, '#c49c78');
  light.addColorStop(.63, '#647482');
  light.addColorStop(1, 'rgba(92,109,122,0)');
  ctx.strokeStyle = light;
  ctx.lineWidth = Math.max(1, width / 1200);

  // Both families of lines share the same projection and depth function.
  for (let i = 0; i <= divisions; i++) {
    const fixed = 2 * i / divisions - 1;
    ctx.globalAlpha = (.95 - .85 * fixed ** 4) * (i % 3 ? .55 : .88);
    ctx.beginPath();
    for (let axis = 0; axis < 2; axis++) {
      for (let j = 0; j <= steps; j++) {
        const moving = 2 * j / steps - 1;
        const x = axis ? fixed : moving;
        const z = axis ? moving : fixed;
        const perspective = 1 / (1 - z * .29);
        const curve = depth / (1 + (x * x + z * z) / (spread * spread));
        const px = center + x * width * .52 * perspective;
        const py = horizon + (z * height * .38 + curve) * perspective;
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (!mass) return;
  const radius = height * (.036 + Math.sqrt(strength) * .086);
  const cy = horizon + depth * .27 - radius;
  const glow = ctx.createRadialGradient(center, cy, radius, center, cy, radius * 2.6);
  glow.addColorStop(0, 'rgba(255,186,105,.22)');
  glow.addColorStop(1, 'rgba(255,186,105,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(center - 3 * radius, cy - 3 * radius, radius * 6, radius * 6);
  const sphere = ctx.createRadialGradient(center - radius * .48, cy - radius * .56, 0, center, cy, radius);
  sphere.addColorStop(0, '#fff8dc');
  sphere.addColorStop(.29, '#ffdd9e');
  sphere.addColorStop(.62, '#bd7741');
  sphere.addColorStop(.94, '#482218');
  sphere.addColorStop(1, '#f3ad70');
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(center, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function initSpacetime(gsap, perf) {
  const figure = document.getElementById('gravity-lab');
  const canvas = figure.querySelector('canvas');
  const slider = figure.querySelector('input');
  const output = figure.querySelector('output');
  const state = { mass: slider.valueAsNumber };
  const context = canvas.getContext('2d');
  let tween;
  let visible = false;
  let compact = false;

  function draw() {
    if (visible && !document.hidden) paintGrid(context, state.mass, compact);
  }

  function settle() {
    tween?.kill();
    tween = null;
    state.mass = slider.valueAsNumber;
    draw();
  }

  const size = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    compact = width < 400 || !perf.isRichDesktop;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    draw();
  });
  size.observe(canvas);

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    settle();
  });
  visibility.observe(figure);
  document.addEventListener('visibilitychange', settle);
  perf.reducedMotionQuery.addEventListener('change', settle);

  slider.addEventListener('input', () => {
    output.value = slider.valueAsNumber.toFixed(1) + ' ×';
    if (!visible || !perf.getConfig().ambientMotion || perf.prefersReducedMotion) return settle();
    tween?.kill();
    tween = gsap.to(state, {
      mass: slider.valueAsNumber, duration: .28, ease: 'power2.out', onUpdate: draw
    });
  });
}
