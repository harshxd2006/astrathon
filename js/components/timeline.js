/* ==========================================================================
   Mission Timeline Component — Centralized Config, IST Formatting & Live Status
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
      badgeBtn.textContent = `Phase ${item.phaseNumber}`;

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
      phaseSub.textContent = item.phaseTitle;

      const title = document.createElement('h3');
      title.className = 'phase-title';
      title.textContent = item.title;

      const desc = document.createElement('p');
      desc.className = 'phase-desc';
      desc.textContent = item.description;

      const venue = document.createElement('p');
      venue.className = 'phase-venue';
      venue.textContent = `Location: ${item.venue} · ${item.notes}`;

      content.append(metaRow, phaseSub, title, desc, venue);
      li.append(badgeBtn, node, content);
      this.listEl.appendChild(li);
    });

    this.phases = Array.from(this.listEl.querySelectorAll('.timeline-phase'));
    this.setActivePhase(initialActiveIndex);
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
