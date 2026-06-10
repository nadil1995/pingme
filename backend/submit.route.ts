import { Router, Request, Response } from 'express';
import { validateSubmission, requireApiKey } from './middleware';
import { sendEmailNotification } from './email.service';
import { sendSmsNotification } from './sms.service';
import { saveSubmission } from './database.service';
import { FormSubmission, ApiResponse } from './types';

export const submitRoute = Router();

/**
 * POST /api/submit
 *
 * Accepts a contact form submission.
 * Sends email + SMS to the site owner.
 * Saves to database.
 *
 * Headers required:
 *   x-api-key: <API_SECRET_KEY from .env>
 *
 * Body (JSON):
 *   { name, email, message, phone?, subject? }
 *
 * Returns:
 *   200 { success: true, message: '...', submission_id }
 *   400 { error: 'Validation failed', details: [...] }
 *   401 { error: 'Unauthorized' }
 *   429 { error: 'Too many requests' }
 *   500 { error: 'Internal server error' }
 */
submitRoute.post('/submit', requireApiKey, validateSubmission, async (req: Request, res: Response) => {
  const submission: FormSubmission = req.body;
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';

  console.log(JSON.stringify({
    level: 'info',
    message: 'New form submission received',
    email: submission.email,
    timestamp: new Date().toISOString(),
  }));

  try {
    // 1. Save to database first (so we always have a record even if notifications fail)
    const record = await saveSubmission({
      ...submission,
      ip_address: ip,
      user_agent: userAgent,
      form_id: 'default',      // Phase 1: single form. Phase 2: dynamic per user
      user_id: 'owner',        // Phase 1: single owner. Phase 2: real user ID from auth
      email_sent: false,
      sms_sent: false,
    });

    // 2. Send notifications in parallel (don't let one failure block the other)
    const [emailResult, smsResult] = await Promise.allSettled([
      sendEmailNotification(submission),
      sendSmsNotification(submission),
    ]);

    const emailSent = emailResult.status === 'fulfilled' && emailResult.value.sent;
    const smsSent = smsResult.status === 'fulfilled' && smsResult.value.sent;

    // 3. Log any notification failures (but don't fail the request)
    if (!emailSent) {
      const err = emailResult.status === 'rejected' ? emailResult.reason : emailResult.value.error;
      console.error(JSON.stringify({ level: 'error', message: 'Email notification failed', error: err, submission_id: record.id }));
    }
    if (!smsSent) {
      const err = smsResult.status === 'rejected' ? smsResult.reason : smsResult.value.error;
      console.error(JSON.stringify({ level: 'error', message: 'SMS notification failed', error: err, submission_id: record.id }));
    }

    // 4. Update DB with notification status
    await saveSubmission({ ...record, email_sent: emailSent, sms_sent: smsSent });

    const response: ApiResponse = {
      success: true,
      message: 'Your message has been received. We will get back to you soon!',
      submission_id: record.id,
    };

    res.status(200).json(response);

  } catch (error) {
    // Database or unexpected failure
    console.error(JSON.stringify({ level: 'error', message: 'Submit endpoint failed', error: String(error) }));
    res.status(500).json({ error: 'Failed to process your submission. Please try again.' });
  }
});
