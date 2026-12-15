/* ==========================================================================
   Mission Timeline Component â€” Centralized Config, IST Formatting & Live Status
   ========================================================================== */

import {
  EVENT_TIMELINE,
  EVENT_TIMEZONE,
  EVENT_TIMEZONE_LABEL,
  computeMilestoneStatus,
  formatEventWindow
} from '../config/event-timeline';

export class TimelineController {
  constructor() {
    this.listEl = document.getElementById('timeline-list');
    this.tzBadgeEl = document.getElementById('timeline-timezone');
    this.userSelected = false;
    this.phases = [];
  }

  init() {
    this.render();
    this.bindInteractions();
    this.layoutTrajectory();
  }

  render() {
    if (this.tzBadgeEl) {
      this.tzBadgeEl.textContent = `Schedule Timezone: ${EVENT_TIMEZONE_LABEL}`;
    }

    if (!this.listEl) return;
    this.listEl.innerHTML = '';

    const now = new Date();
    let initialActiveIndex = 0;

    EVENT_TIMELINE.forEach((item, idx) => {
      const status = computeMilestoneStatus(item, now);
      if (status.key === 'ongoing') {
        initialActiveIndex = idx;
      }

      const li = document.createElement('li');
      li.className = `timeline-phase${idx === initialActiveIndex ? ' is-active' : ''}`;
      li.dataset.phase = String(idx);
      li.dataset.milestoneId = item.id;

      const badgeBtn = document.createElement('button');
      badgeBtn.type = 'button';
      badgeBtn.className = 'phase-badge-btn';
      badgeBtn.setAttribute('aria-pressed', String(idx === initialActiveIndex));
      badgeBtn.setAttribute('aria-label', `Select phase ${item.phaseNumber}: ${item.title}`);

      const node = document.createElement('span');
      node.className = 'phase-node';
      node.setAttribute('aria-hidden', 'true');

      const content = document.createElement('div');
      content.className = 'phase-content';

      const metaRow = document.createElement('div');
      metaRow.className = 'phase-meta-row';

      const timeEl = document.createElement('span');
      timeEl.className = 'phase-time';
      timeEl.textContent = formatEventWindow(item, EVENT_TIMEZONE);

      const statusBadge = document.createElement('span');
      statusBadge.className = `phase-status phase-status--${status.key}`;
      statusBadge.textContent = status.label;

      metaRow.append(timeEl, statusBadge);

      const phaseSub = document.createElement('span');
      phaseSub.className = 'phase-label-kicker';
      phaseSub.textContent = `${item.phaseNumber} / ${item.phaseTitle}`;

      const title = document.createElement('h3');
      title.className = 'phase-title';
      const titleLine = document.createElement('span');
      titleLine.textContent = item.title;
      title.appendChild(titleLine);

      const desc = document.createElement('p');
      desc.className = 'phase-desc';
      desc.textContent = item.description;

      const venue = document.createElement('p');
      venue.className = 'phase-venue';
      venue.textContent = `Location: ${item.venue} Â· ${item.notes}`;

      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = 'Schedule details';
      details.append(summary, venue);
      if (status.key === 'tba' && statusBadge.textContent === timeEl.textContent) statusBadge.remove();
      content.append(phaseSub, title, metaRow, desc, details);
      li.append(badgeBtn, node, content);
      this.listEl.appendChild(li);
    });

    this.phases = Array.from(this.listEl.querySelectorAll('.timeline-phase'));
    this.setActivePhase(initialActiveIndex);
  }

  layoutTrajectory() {
    const axis = this.listEl?.closest('.timeline-axis');
    if (!axis || !this.phases.length) return;
    const svg = axis.querySelector('.trajectory');
    const paths = svg.querySelectorAll('path[fill="none"]');
    const measure = () => {
      const rect = axis.getBoundingClientRect();
      const nodes = this.phases.map(phase => {
        const button = phase.querySelector('button').getBoundingClientRect();
        return { x: button.left - rect.left + button.width / 2, y: button.top - rect.top + button.height / 2, clearY: phase.querySelector(".phase-content").getBoundingClientRect().bottom - rect.top + 6 };
      });
      const points = [
        { x: nodes[0].x * .55, y: 0 }, ...nodes,
        { x: nodes.at(-1).x * .72, y: rect.height }
      ];
      let d = `M${points[0].x},0`;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        // Make outward turns below each description, keeping text clear of the path.
        if (a.clearY && b.x > a.x) {
          const bendY = Math.min(a.clearY, b.y - 30);
          const span = b.y - a.y;
          const shoulder = Math.min(56, a.x * .55);
          const exitX = a.x + Math.min(12, (b.x - a.x) * .12);
          d += ` C${a.x},${a.y + span * .24} ${a.x - shoulder},${bendY - span * .18} ${exitX},${bendY}`;
          d += ` S${b.x},${b.y - span * .2} ${b.x},${b.y}`;
        } else {
          const handle = (b.y - a.y) * .48;
          d += ` C${a.x},${a.y + handle} ${b.x},${b.y - handle} ${b.x},${b.y}`;
        }
      }
      svg.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
      paths.forEach(path => path.setAttribute('d', d));
      this.nodeHeights = nodes.map(point => point.y);
      axis.dispatchEvent(new Event('trajectorylayout'));
    };
    measure();
    this.trajectoryObserver = new ResizeObserver(measure);
    this.trajectoryObserver.observe(axis);
    this.phases.forEach(phase => this.trajectoryObserver.observe(phase));
  }

  setActivePhase(index) {
    this.phases.forEach((phaseEl, i) => {
      const active = i === index;
      phaseEl.classList.toggle('is-active', active);
      const btn = phaseEl.querySelector('.phase-badge-btn');
      if (btn) btn.setAttribute('aria-pressed', String(active));
    });
  }

  bindInteractions() {
    const timelineSection = document.getElementById('timeline');
    if (timelineSection && typeof IntersectionObserver === 'function') {
      new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) this.userSelected = false;
      }).observe(timelineSection);
    }

    this.phases.forEach((phaseEl, idx) => {
      phaseEl.addEventListener('click', () => {
        this.userSelected = true;
        this.setActivePhase(idx);
      });
    });
  }
}
