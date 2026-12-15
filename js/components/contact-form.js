/* ==========================================================================
   Contact & Registration Form Controller — Real Backend Persistence via /api/contact
   ========================================================================== */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export class ContactFormController {
  constructor() {
    this.contactForm = document.getElementById('contact-form');
    this.registerForm = document.getElementById('register-form');
  }

  init() {
    if (this.contactForm) {
      this.bindForm(this.contactForm, 'contact');
      this.bindCharacterCounter();
    }
    if (this.registerForm) {
      this.bindForm(this.registerForm, 'registration');
    }
  }

  bindCharacterCounter() {
    const messageEl = document.getElementById('contact-message');
    const counterEl = document.getElementById('contact-message-count');
    if (!messageEl || !counterEl) return;

    const update = () => {
      counterEl.textContent = `${messageEl.value.length} / 3000`;
    };
    update();
    messageEl.addEventListener('input', update);
  }

  setFieldError(form, fieldName, message) {
    const input = form.querySelector(`[name="${fieldName}"]`);
    const errEl = form.querySelector(`[data-error-for="${fieldName}"]`);
    if (input) {
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    if (errEl) {
      errEl.textContent = message || '';
    }
  }

  clearAllErrors(form) {
    form.querySelectorAll('[data-error-for]').forEach((el) => {
      el.textContent = '';
    });
    form.querySelectorAll('[aria-invalid]').forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
    });
  }

  validateClient(form, inquiryType) {
    this.clearAllErrors(form);
    let firstInvalid = null;

    const getVal = (name) => {
      const el = form.querySelector(`[name="${name}"]`);
      return el ? el.value.trim() : '';
    };

    const fullName = getVal('fullName');
    const email = getVal('email');
    const subject =
      inquiryType === 'registration'
        ? `Registration Interest — ${getVal('track') || 'General'}`
        : getVal('subject');
    const message =
      inquiryType === 'registration'
        ? getVal('message') ||
          `Builder registration interest submitted for ${getVal('track') || 'ASTRATHON'}.`
        : getVal('message');
    const phone = getVal('phone');
    const website = getVal('website');

    if (fullName.length < 2 || fullName.length > 120) {
      this.setFieldError(form, 'fullName', 'Please enter your full name (2–120 characters).');
      firstInvalid = firstInvalid || form.querySelector('[name="fullName"]');
    }

    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
      this.setFieldError(form, 'email', 'Please enter a valid email address.');
      firstInvalid = firstInvalid || form.querySelector('[name="email"]');
    }

    if (inquiryType === 'contact' && (subject.length < 3 || subject.length > 160)) {
      this.setFieldError(form, 'subject', 'Please select or enter a subject.');
      firstInvalid = firstInvalid || form.querySelector('[name="subject"]');
    }

    if (inquiryType === 'contact' && (message.length < 10 || message.length > 3000)) {
      this.setFieldError(form, 'message', 'Please enter a message (10–3000 characters).');
      firstInvalid = firstInvalid || form.querySelector('[name="message"]');
    }

    if (phone && !/^[+\d()\s.-]{7,30}$/.test(phone)) {
      this.setFieldError(form, 'phone', 'Please enter a valid phone number or leave blank.');
      firstInvalid = firstInvalid || form.querySelector('[name="phone"]');
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return null;
    }

    return {
      fullName,
      email,
      subject,
      message,
      phone: phone || null,
      website,
      inquiryType
    };
  }

  bindForm(form, inquiryType) {
    let isSubmitting = false;
    const submitBtn = form.querySelector('button[type="submit"]');
    const btnLabel = submitBtn?.querySelector('.btn-label');
    const defaultLabel = btnLabel ? btnLabel.textContent : submitBtn?.textContent || 'Submit';
    const statusEl = form.querySelector('[role="status"]');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      if (statusEl) {
        statusEl.textContent = '';
        statusEl.className = 'form-status';
      }

      const payload = this.validateClient(form, inquiryType);
      if (!payload) return;

      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
      }
      if (btnLabel) {
        btnLabel.textContent = 'Sending…';
      }

      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }

        if (!response.ok || !data?.ok) {
          if (data?.fields && typeof data.fields === 'object') {
            Object.entries(data.fields).forEach(([field, msg]) => {
              this.setFieldError(form, field, String(msg));
            });
          }
          if (statusEl) {
            statusEl.className = 'form-status is-error';
            statusEl.textContent =
              data?.error || 'Unable to deliver your message right now. Please try again shortly.';
          }
          return;
        }

        form.reset();
        this.clearAllErrors(form);
        const counterEl = document.getElementById('contact-message-count');
        if (counterEl && inquiryType === 'contact') counterEl.textContent = '0 / 3000';

        if (statusEl) {
          statusEl.className = 'form-status is-success';
          statusEl.textContent =
            data.message || 'Message received. Our Astrathon team will get back to you.';
        }
      } catch {
        if (statusEl) {
          statusEl.className = 'form-status is-error';
          statusEl.textContent =
            'Network error while reaching the server. Please check your connection and try again.';
        }
      } finally {
        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
        }
        if (btnLabel) {
          btnLabel.textContent = defaultLabel;
        }
      }
    });
  }
}
