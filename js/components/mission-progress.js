/* ==========================================================================
   Discreet Mission Progress Indicator — IntersectionObserver + Lightweight SVG
   ========================================================================== */

const EXPEDITION_STAGES = [
  { id: 'hero', code: '01', label: 'Horizon' },
  { id: 'challenges', code: '02', label: 'Tracks' },
  { id: 'participate', code: '03', label: 'Participate' },
  { id: 'timeline', code: '04', label: 'Timeline' },
  { id: 'prizes', code: '05', label: 'Awards' },
  { id: 'register', code: '06', label: 'Destination' }
];

export class MissionProgressController {
  constructor(smoothScroll) {
    this.smoothScroll = smoothScroll;
    this.navEl = null;
    this.observer = null;
    this.mobileBar = null;
    this.onScroll = null;
    this.items = new Map();
  }

  init() {
    this.buildDesktopRail();
    this.buildMobileBar();
    this.observeSections();
  }

  buildDesktopRail() {
    const existing = document.getElementById('mission-progress');
    if (existing) existing.remove();

    const nav = document.createElement('nav');
    nav.id = 'mission-progress';
    nav.className = 'mission-progress';
    nav.setAttribute('aria-label', 'Expedition progress');

    const line = document.createElement('span');
    line.className = 'mission-progress-line';
    line.setAttribute('aria-hidden', 'true');
    nav.appendChild(line);

    const list = document.createElement('ul');
    list.className = 'mission-progress-list';

    EXPEDITION_STAGES.forEach((stage, idx) => {
      if (!document.getElementById(stage.id)) return;

      const li = document.createElement('li');
      li.className = 'mission-progress-item';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mission-progress-btn${idx === 0 ? ' is-active' : ''}`;
      btn.setAttribute('aria-label', `Jump to ${stage.code} ${stage.label}`);
      btn.dataset.target = `#${stage.id}`;

      const label = document.createElement('span');
      label.className = 'mission-progress-label';
      label.textContent = `${stage.code} ${stage.label}`;

      // Lightweight SVG orbital ring marker (zero RAF loops)
      const svgNS = 'http://www.w3.org/2000/svg';
      const marker = document.createElementNS(svgNS, 'svg');
      marker.setAttribute('viewBox', '0 0 12 12');
      marker.setAttribute('width', '12');
      marker.setAttribute('height', '12');
      marker.setAttribute('aria-hidden', 'true');
      marker.classList.add('mission-progress-dot');

      const ring = document.createElementNS(svgNS, 'circle');
      ring.setAttribute('cx', '6');
      ring.setAttribute('cy', '6');
      ring.setAttribute('r', '4.2');
      ring.setAttribute('fill', 'none');
      ring.setAttribute('stroke', 'currentColor');
      ring.setAttribute('stroke-width', '1');
      ring.classList.add('mp-ring');

      const core = document.createElementNS(svgNS, 'circle');
      core.setAttribute('cx', '6');
      core.setAttribute('cy', '6');
      core.setAttribute('r', '1.8');
      core.setAttribute('fill', 'currentColor');
      core.classList.add('mp-core');

      marker.append(ring, core);
      btn.append(label, marker);

      btn.addEventListener('click', () => {
        if (this.smoothScroll) {
          this.smoothScroll.scrollToTarget(`#${stage.id}`);
        } else {
          document.getElementById(stage.id)?.scrollIntoView({ behavior: 'smooth' });
        }
      });

      li.appendChild(btn);
      list.appendChild(li);
      this.items.set(stage.id, btn);
    });

    nav.appendChild(list);
    document.body.appendChild(nav);
    this.navEl = nav;
  }

  buildMobileBar() {
    const bar = document.createElement('div');
    bar.className = 'mission-progress-mobile';
    bar.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    fill.className = 'mission-progress-mobile-fill';
    bar.appendChild(fill);
    document.body.appendChild(bar);
    this.mobileBar = fill;

    let ticking = false;
    this.onScroll = () => {
      if (ticking || window.innerWidth >= 1080) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = Math.max(0, Math.min(1, window.scrollY / max));
        if (this.mobileBar) {
          this.mobileBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }
      });
    };
    window.addEventListener('scroll', this.onScroll, { passive: true });
  }

  observeSections() {
    if (typeof IntersectionObserver !== 'function') return;

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          if (!this.items.has(id)) return;
          this.items.forEach((btn, key) => {
            btn.classList.toggle('is-active', key === id);
          });
        });
      },
      { rootMargin: '-38% 0px -48% 0px' }
    );

    this.items.forEach((_, id) => {
      const el = document.getElementById(id);
      if (el) this.observer.observe(el);
    });
  }

  destroy() {
    this.observer?.disconnect();
    if (this.onScroll) window.removeEventListener('scroll', this.onScroll);
    this.navEl?.remove();
    this.mobileBar?.parentElement?.remove();
    this.items.clear();
  }
}
