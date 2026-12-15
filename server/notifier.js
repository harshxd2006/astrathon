/* ==========================================================================
   Optional Organizer Notification via Resend (Non-Blocking)
   ========================================================================== */

export async function notifyOrganizers(submission, env = process.env) {
  const apiKey = env.RESEND_API_KEY;
  const toEmail = env.NOTIFY_TO_EMAIL;
  const fromEmail = env.NOTIFY_FROM_EMAIL;

  if (!apiKey || !toEmail || !fromEmail) {
    return { sent: false, skipped: true };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: submission.email,
        subject: `[ASTRATHON ${submission.inquiry_type.toUpperCase()}] ${submission.subject}`,
        text: [
          `Submission ID: ${submission.id}`,
          `Name: ${submission.full_name}`,
          `Email: ${submission.email}`,
          `Phone: ${submission.phone || 'Not provided'}`,
          `Category: ${submission.subject}`,
          '',
          submission.message
        ].join('\n')
      })
    });

    if (!response.ok) {
      return { sent: false, status: response.status };
    }
    return { sent: true };
  } catch {
    return { sent: false };
  }
}
