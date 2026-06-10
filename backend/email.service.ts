import { Resend } from 'resend';
import { FormSubmission, NotificationResult } from './types';

export async function sendEmailNotification(submission: FormSubmission): Promise<NotificationResult['email']> {
  const notifyEmail = process.env.NOTIFY_EMAIL;
  const fromEmail   = process.env.NOTIFY_FROM_EMAIL || 'onboarding@resend.dev';
  const apiKey      = process.env.RESEND_API_KEY;

  if (!notifyEmail) {
    throw new Error('NOTIFY_EMAIL environment variable is not set');
  }

  if (!apiKey) {
    throw new Error('RESEND_API_KEY environment variable is not set');
  }

  const resend = new Resend(apiKey);

  try {
    const { error } = await resend.emails.send({
      from: `FormNotify <${fromEmail}>`,
      to: notifyEmail,
      reply_to: submission.email,
      subject: `New contact form message from ${submission.name}`,
      html: buildEmailHtml(submission),
      text: buildEmailText(submission),
    });

    if (error) {
      return { sent: false, error: error.message };
    }

    return { sent: true };

  } catch (err) {
    return { sent: false, error: String(err) };
  }
}

function buildEmailHtml(submission: FormSubmission): string {
  const timestamp = new Date().toLocaleString('en-GB', { timeZone: 'Europe/London' });

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; }
        .header { background: #1a1a2e; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
        .body { background: #f9f9f9; padding: 24px; border: 1px solid #e0e0e0; }
        .field { margin-bottom: 16px; }
        .label { font-size: 11px; text-transform: uppercase; color: #888; letter-spacing: 1px; }
        .value { font-size: 16px; margin-top: 4px; color: #111; }
        .message-box { background: white; border-left: 4px solid #6c63ff; padding: 16px; margin-top: 8px; border-radius: 0 4px 4px 0; }
        .footer { font-size: 12px; color: #aaa; padding: 16px; text-align: center; }
        .reply-btn { display: inline-block; background: #6c63ff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px; }
      </style>
    </head>
    <body>
      <div class="header">
        <h2 style="margin:0">📬 New Contact Form Submission</h2>
        <p style="margin:4px 0 0; opacity:0.7; font-size:14px">${timestamp}</p>
      </div>
      <div class="body">
        <div class="field">
          <div class="label">Name</div>
          <div class="value">${escapeHtml(submission.name)}</div>
        </div>
        <div class="field">
          <div class="label">Email</div>
          <div class="value"><a href="mailto:${escapeHtml(submission.email)}">${escapeHtml(submission.email)}</a></div>
        </div>
        ${submission.phone ? `
        <div class="field">
          <div class="label">Phone</div>
          <div class="value">${escapeHtml(submission.phone)}</div>
        </div>` : ''}
        ${submission.subject ? `
        <div class="field">
          <div class="label">Subject</div>
          <div class="value">${escapeHtml(submission.subject)}</div>
        </div>` : ''}
        <div class="field">
          <div class="label">Message</div>
          <div class="message-box">${escapeHtml(submission.message).replace(/\n/g, '<br>')}</div>
        </div>
        <a class="reply-btn" href="mailto:${escapeHtml(submission.email)}">Reply to ${escapeHtml(submission.name)}</a>
      </div>
      <div class="footer">Sent by FormNotify · Your form, your data</div>
    </body>
    </html>
  `;
}

function buildEmailText(submission: FormSubmission): string {
  return `
New Contact Form Submission
===========================
Name:    ${submission.name}
Email:   ${submission.email}
${submission.phone ? `Phone:   ${submission.phone}\n` : ''}${submission.subject ? `Subject: ${submission.subject}\n` : ''}

Message:
${submission.message}

---
Reply directly to: ${submission.email}
  `.trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
