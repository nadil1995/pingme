import { createClient } from '@supabase/supabase-js';
import { SubmissionRecord } from './types';
import { v4 as uuidv4 } from 'uuid';

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;

  if (!url || !key) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY must be set');
  }

  return createClient(url, key);
}

/**
 * Saves a form submission to the database.
 *
 * Table: submissions
 * SaaS-ready: includes user_id and form_id columns.
 * Phase 1: user_id = 'owner', form_id = 'default'
 * Phase 2: real UUIDs from auth system
 */
export async function saveSubmission(
  data: Omit<SubmissionRecord, 'id' | 'created_at'> & Partial<Pick<SubmissionRecord, 'id'>>
): Promise<SubmissionRecord> {
  const supabase = getSupabaseClient();

  const record: SubmissionRecord = {
    id: data.id || uuidv4(),
    form_id: data.form_id,
    user_id: data.user_id,
    name: data.name,
    email: data.email,
    message: data.message,
    phone: data.phone,
    subject: data.subject,
    ip_address: data.ip_address,
    user_agent: data.user_agent,
    email_sent: data.email_sent,
    sms_sent: data.sms_sent,
    created_at: new Date().toISOString(),
  };

  const { data: inserted, error } = await supabase
    .from('submissions')
    .upsert(record)           // upsert so we can update email_sent/sms_sent after
    .select()
    .single();

  if (error) {
    throw new Error(`Database error: ${error.message}`);
  }

  return inserted as SubmissionRecord;
}

/**
 * Fetches all submissions for a given user/form.
 * Phase 1: not used. Phase 2: powers the dashboard.
 */
export async function getSubmissions(userId: string, formId?: string): Promise<SubmissionRecord[]> {
  const supabase = getSupabaseClient();

  let query = supabase
    .from('submissions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (formId) {
    query = query.eq('form_id', formId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Database error: ${error.message}`);
  }

  return (data || []) as SubmissionRecord[];
}
