/* ==========================================================================
   UI Interactions — FAQ Accordion & Accessible Registration Modal
   ========================================================================== */

export class InteractionsController {
  constructor() {
    this.faqTriggers = Array.from(document.querySelectorAll('.faq-trigger'));
    this.modal = document.getElementById('register-modal');
    this.openModalBtns = Array.from(document.querySelectorAll('[data-open-register]'));
    this.closeModalBtn = document.querySelector('[data-close-register]');
    this.lastFocusedEl = null;
  }

  init() {
    this.bindFaqAccordion();
    this.bindRegistrationModal();
  }

  bindFaqAccordion() {
    this.faqTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const item = trigger.closest('.faq-item');
        const expanded = trigger.getAttribute('aria-expanded') === 'true';

        this.faqTriggers.forEach((other) => {
          if (other !== trigger) {
            other.setAttribute('aria-expanded', 'false');
            const otherItem = other.closest('.faq-item');
            if (otherItem) otherItem.classList.remove('is-open');
          }
        });

        trigger.setAttribute('aria-expanded', String(!expanded));
        if (item) item.classList.toggle('is-open', !expanded);
      });
    });
  }

  openModal(triggerEl) {
    if (!this.modal) return;
    this.lastFocusedEl = triggerEl || document.activeElement;
    for (const el of document.querySelectorAll('main, header, footer, .mobile-drawer')) {
      el.inert = true;
    }
    this.modal.classList.add('is-open');
    this.modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const firstInput = this.modal.querySelector('input:not([tabindex="-1"])');
    if (firstInput) firstInput.focus();
  }

  closeModal() {
    if (!this.modal) return;
    for (const el of document.querySelectorAll('main, header, footer, .mobile-drawer')) {
      el.inert = false;
    }
    this.modal.classList.remove('is-open');
    this.modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (this.lastFocusedEl && typeof this.lastFocusedEl.focus === 'function') {
      this.lastFocusedEl.focus();
    }
  }

  bindRegistrationModal() {
    if (!this.modal) return;

    this.openModalBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const drawer = document.querySelector('.mobile-drawer');
        if (drawer && drawer.classList.contains('is-open')) {
          document.querySelector('.nav-toggle')?.click();
        }
        this.openModal(
          btn.closest('.mobile-drawer') ? document.querySelector('.nav-toggle') : btn
        );
      });
    });

    if (this.closeModalBtn) {
      this.closeModalBtn.addEventListener('click', () => this.closeModal());
    }

    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modal.classList.contains('is-open')) {
        this.closeModal();
      }
    });
  }
}
