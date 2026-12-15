import crypto from 'node:crypto';

const EMAIL_REGEX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const PHONE_REGEX = /^[+\d()\s.-]{7,30}$/;

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

function collapseSpaces(value) {
  return cleanText(value).replace(/\s+/g, ' ');
}

export function validateContactPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      ok: false,
      status: 400,
      error: 'Invalid request payload.',
      fields: {}
    };
  }

  // Honeypot spam trap: legitimate browsers leave this empty
  const honeypot = cleanText(body.website ?? body.companyUrl ?? '');
  if (honeypot.length > 0) {
    return {
      ok: false,
      spam: true,
      status: 400,
      error: 'Submission rejected by spam protection.',
      fields: {}
    };
  }

  const fullName = collapseSpaces(body.fullName ?? body.name ?? '');
  const email = collapseSpaces(body.email ?? '').toLowerCase();
  const subject = collapseSpaces(body.subject ?? '');
  const message = cleanText(body.message ?? '');
  const rawPhone = collapseSpaces(body.phone ?? '');
  const phone = rawPhone.length > 0 ? rawPhone : null;
  const inquiryType = body.inquiryType === 'registration' ? 'registration' : 'contact';

  const fields = {};

  if (fullName.length < 2) {
    fields.fullName = 'Please enter your full name (at least 2 characters).';
  } else if (fullName.length > 120) {
    fields.fullName = 'Full name must be 120 characters or fewer.';
  }

  if (!email) {
    fields.email = 'Please enter your email address.';
  } else if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    fields.email = 'Please enter a valid email address.';
  }

  if (subject.length < 3) {
    fields.subject = 'Please select or enter an inquiry subject (at least 3 characters).';
  } else if (subject.length > 160) {
    fields.subject = 'Subject must be 160 characters or fewer.';
  }

  if (message.length < 10) {
    fields.message = 'Please enter a message of at least 10 characters.';
  } else if (message.length > 3000) {
    fields.message = 'Message must be 3000 characters or fewer.';
  }

  if (phone !== null && !PHONE_REGEX.test(phone)) {
    fields.phone = 'Please enter a valid phone number or leave it blank.';
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      status: 400,
      error: 'Please review the highlighted fields.',
      fields
    };
  }

  const submissionHash = crypto
    .createHash('sha256')
    .update(`${email}|${subject.toLowerCase()}|${message.toLowerCase()}`)
    .digest('hex');

  return {
    ok: true,
    data: {
      fullName,
      email,
      subject,
      message,
      phone,
      inquiryType,
      submissionHash
    }
  };
}
