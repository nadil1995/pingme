// ─── Form Submission ────────────────────────────────────────────────────────

export interface FormSubmission {
  name: string;
  email: string;
  message: string;
  phone?: string;        // Optional from submitter
  subject?: string;      // Optional
}

// ─── Database Row (SaaS-ready schema) ───────────────────────────────────────

export interface SubmissionRecord {
  id: string;            // UUID
  form_id: string;       // Which form (Phase 1: 'default', Phase 2: unique per user)
  user_id: string;       // Which account owns this form (Phase 1: 'owner', Phase 2: real user ID)
  name: string;
  email: string;
  message: string;
  phone?: string;
  subject?: string;
  ip_address?: string;
  user_agent?: string;
  email_sent: boolean;
  sms_sent: boolean;
  created_at: string;    // ISO timestamp
}

// ─── API Response ────────────────────────────────────────────────────────────

export interface ApiResponse {
  success: boolean;
  message: string;
  submission_id?: string;
}

export interface ApiError {
  error: string;
  details?: string[];
}

// ─── Notification Results ─────────────────────────────────────────────────

export interface NotificationResult {
  email: { sent: boolean; error?: string };
  sms: { sent: boolean; error?: string };
}

// ─── Phase 2 SaaS Types (define now, implement later) ─────────────────────

export interface User {
  id: string;
  email: string;
  plan: 'free' | 'pro' | 'business';
  notify_email: string;
  notify_phone?: string;
  created_at: string;
}

export interface Form {
  id: string;
  user_id: string;
  name: string;
  slug: string;          // Unique identifier for endpoint /f/{slug}
  active: boolean;
  email_notifications: boolean;
  sms_notifications: boolean;
  created_at: string;
}

export interface PlanLimits {
  submissions_per_month: number;
  forms_allowed: number;
  sms_enabled: boolean;
  retention_days: number;
}

export const PLAN_LIMITS: Record<User['plan'], PlanLimits> = {
  free:     { submissions_per_month: 100,   forms_allowed: 1,  sms_enabled: false, retention_days: 7 },
  pro:      { submissions_per_month: 1000,  forms_allowed: 10, sms_enabled: true,  retention_days: 90 },
  business: { submissions_per_month: 10000, forms_allowed: 50, sms_enabled: true,  retention_days: 365 },
};
