/* ==========================================================================
   Challenge Tracks & Special Awards Component — Accessible Interactive Preview
   ========================================================================== */

import { CHALLENGE_TRACKS } from '../config/tracks';
import { SPECIAL_AWARDS, PRIZE_TIERS } from '../config/awards';
import { animateTrackPreviewSwap } from '../animations/track-animation';

export class TracksController {
  constructor(gsap) {
    this.gsap = gsap;
    this.activeIndex = 0;
    this.listEl = document.getElementById('tracks-list');
    this.previewImg = document.getElementById('track-preview-img');
    this.previewSource = document.getElementById('track-preview-source');
    this.previewNumber = document.getElementById('track-preview-number');
    this.previewTitle = document.getElementById('track-preview-title');
    this.previewCaption = document.getElementById('track-preview-caption');
    this.awardsGrid = document.getElementById('awards-grid');
    this.prizeTiersEl = document.getElementById('prize-tiers-list');
  }

  init() {
    this.renderTracks();
    this.renderAwards();
    this.bindInteractions();
    this.selectTrack(0, false);
  }

  renderTracks() {
    if (!this.listEl) return;
    this.listEl.innerHTML = '';

    CHALLENGE_TRACKS.forEach((track, idx) => {
      const item = document.createElement('article');
      item.className = `track-item${idx === 0 ? ' is-active' : ''}`;
      item.dataset.trackIndex = String(idx);

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'track-trigger';
      trigger.id = `track-btn-${track.id}`;
      trigger.setAttribute('aria-expanded', String(idx === 0));
      trigger.setAttribute('aria-controls', `track-panel-${track.id}`);

      const numSpan = document.createElement('span');
      numSpan.className = 'track-num';
      numSpan.textContent = track.number;

      const titleSpan = document.createElement('span');
      titleSpan.className = 'track-name';
      titleSpan.textContent = track.title;

      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'track-arrow';
      arrowSpan.setAttribute('aria-hidden', 'true');
      arrowSpan.textContent = '↗';

      trigger.append(numSpan, titleSpan, arrowSpan);

      const panel = document.createElement('div');
      panel.className = 'track-panel';
      panel.id = `track-panel-${track.id}`;
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', trigger.id);

      const panelInner = document.createElement('div');
      panelInner.className = 'track-panel-inner';

      const mobileVisual = document.createElement('div');
      mobileVisual.className = 'track-mobile-visual';
      const mobileImg = document.createElement('img');
      mobileImg.src = track.previewMobile;
      mobileImg.alt = track.previewCaption;
      mobileImg.loading = 'lazy';
      mobileImg.decoding = 'async';
      mobileImg.width = 640;
      mobileImg.height = 420;
      mobileVisual.appendChild(mobileImg);

      const desc = document.createElement('p');
      desc.className = 'track-desc';
      desc.textContent = track.summary;

      const tagsWrap = document.createElement('div');
      tagsWrap.className = 'track-tags';
      track.keywords.forEach((kw) => {
        const tag = document.createElement('span');
        tag.className = 'track-tag';
        tag.textContent = kw;
        tagsWrap.appendChild(tag);
      });

      panelInner.append(mobileVisual, desc, tagsWrap);
      panel.appendChild(panelInner);
      item.append(trigger, panel);
      this.listEl.appendChild(item);
    });
  }

  renderAwards() {
    if (this.awardsGrid) {
      this.awardsGrid.innerHTML = '';
      SPECIAL_AWARDS.forEach((award) => {
        const card = document.createElement('article');
        card.className = 'award-item';

        const code = document.createElement('span');
        code.className = 'award-code';
        code.textContent = award.code;

        const title = document.createElement('h3');
        title.className = 'award-title';
        title.textContent = award.title;

        const summary = document.createElement('p');
        summary.className = 'award-summary';
        summary.textContent = award.summary;

        const status = document.createElement('span');
        status.className = 'award-status';
        status.textContent = award.status;

        card.append(code, title, summary, status);
        this.awardsGrid.appendChild(card);
      });
    }

    if (this.prizeTiersEl) {
      this.prizeTiersEl.innerHTML = '';
      PRIZE_TIERS.forEach((tier) => {
        const row = document.createElement('div');
        row.className = 'prize-tier';

        const name = document.createElement('span');
        name.className = 'prize-tier-name';
        name.textContent = tier.name;

        const val = document.createElement('span');
        val.className = 'prize-tier-val';
        val.textContent = tier.value;

        row.append(name, val);
        this.prizeTiersEl.appendChild(row);
      });
    }
  }

  bindInteractions() {
    if (!this.listEl) return;
    const triggers = Array.from(this.listEl.querySelectorAll('.track-trigger'));

    triggers.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        this.selectTrack(idx, true);
      });

      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          const next = (idx + 1) % triggers.length;
          triggers[next].focus();
          this.selectTrack(next, true);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = (idx - 1 + triggers.length) % triggers.length;
          triggers[prev].focus();
          this.selectTrack(prev, true);
        }
      });
    });
  }

  selectTrack(index, animate) {
    const track = CHALLENGE_TRACKS[index];
    if (!track || !this.listEl) return;

    this.activeIndex = index;
    const items = Array.from(this.listEl.querySelectorAll('.track-item'));
    items.forEach((item, i) => {
      const isActive = i === index;
      item.classList.toggle('is-active', isActive);
      const btn = item.querySelector('.track-trigger');
      if (btn) btn.setAttribute('aria-expanded', String(isActive));
    });

    if (this.previewImg) {
      if (this.previewSource) {
        this.previewSource.srcset = track.previewMobile;
      }
      this.previewImg.src = track.previewDesktop;
      this.previewImg.alt = track.previewCaption;
    }
    if (this.previewNumber) this.previewNumber.textContent = track.number;
    if (this.previewTitle) this.previewTitle.textContent = track.title;
    if (this.previewCaption) this.previewCaption.textContent = track.previewCaption;

    if (animate) {
      animateTrackPreviewSwap(this.gsap, this.previewImg, this.previewCaption);
    }
  }
}
