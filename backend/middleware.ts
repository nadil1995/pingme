import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

export function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const providedKey = req.headers['x-api-key'];
  const secretKey = process.env.API_SECRET_KEY;

  if (!secretKey) {
    console.error('API_SECRET_KEY is not configured');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  if (!providedKey || providedKey !== secretKey) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  next();
}

export const rateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: 'Too many submissions from this IP. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_MESSAGE_LENGTH = 5000;
const MAX_SUBJECT_LENGTH = 200;

export function validateSubmission(req: Request, res: Response, next: NextFunction) {
  const { name, email, message, phone, subject } = req.body;
  const errors: string[] = [];

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.push('Name is required');
  } else if (name.trim().length > MAX_NAME_LENGTH) {
    errors.push(`Name must be under ${MAX_NAME_LENGTH} characters`);
  }

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email address is required');
  } else if (email.trim().length > MAX_EMAIL_LENGTH) {
    errors.push('Email address is too long');
  }

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    errors.push('Message is required');
  } else if (message.trim().length > MAX_MESSAGE_LENGTH) {
    errors.push(`Message must be under ${MAX_MESSAGE_LENGTH} characters`);
  }

  if (subject && subject.length > MAX_SUBJECT_LENGTH) {
    errors.push(`Subject must be under ${MAX_SUBJECT_LENGTH} characters`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  req.body = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    message: message.trim(),
    phone: phone?.trim() || undefined,
    subject: subject?.trim() || undefined,
  };

  next();
}
