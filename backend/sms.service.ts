import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { FormSubmission, NotificationResult } from './types';

function getSnsClient(): SNSClient {
  const region      = process.env.AWS_REGION;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretKey   = process.env.AWS_SECRET_ACCESS_KEY;

  if (!region || !accessKeyId || !secretKey) {
    throw new Error('AWS_REGION, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY must be set');
  }

  return new SNSClient({
    region,
    credentials: { accessKeyId, secretAccessKey: secretKey },
  });
}

export async function sendSmsNotification(submission: FormSubmission): Promise<NotificationResult['sms']> {
  const toNumber = process.env.NOTIFY_PHONE;

  if (!toNumber) {
    console.warn(JSON.stringify({ level: 'warn', message: 'NOTIFY_PHONE not set — skipping SMS' }));
    return { sent: false, error: 'NOTIFY_PHONE not configured' };
  }

  if (!process.env.AWS_ACCESS_KEY_ID) {
    console.warn(JSON.stringify({ level: 'warn', message: 'AWS credentials not set — skipping SMS' }));
    return { sent: false, error: 'AWS credentials not configured' };
  }

  try {
    const client = getSnsClient();

    const preview = submission.message.length > 100
      ? submission.message.substring(0, 97) + '...'
      : submission.message;

    const message = `FormNotify: New message from ${submission.name} (${submission.email})\n"${preview}"`;

    await client.send(new PublishCommand({
      PhoneNumber: toNumber,
      Message: message,
      MessageAttributes: {
        'AWS.SNS.SMS.SMSType': {
          DataType: 'String',
          StringValue: 'Transactional',
        },
      },
    }));

    return { sent: true };

  } catch (err) {
    return { sent: false, error: String(err) };
  }
}
