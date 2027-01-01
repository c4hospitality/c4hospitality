import { supabase } from './supabase';

export type NotificationTemplate =
  | 'enquiry_received'
  | 'booking_confirmation'
  | 'payment_receipt'
  | 'cancellation_notice'
  | 'partner_received'
  | 'agent_status'
  | 'general';

export interface StaffEmailPayload {
  recipientEmail: string;
  subject: string;
  text: string;
  template: NotificationTemplate;
}

export interface StaffEmailResult {
  ok: boolean;
  status: 'sent' | 'skipped' | 'failed';
  message: string;
}

/**
 * Invokes the hardened `send-notification` Supabase Edge Function using the
 * signed-in staff member's session JWT. Email API credentials stay strictly
 * on the server inside Supabase Edge Function secrets.
 */
export async function sendStaffEmailNotification(
  payload: StaffEmailPayload,
): Promise<StaffEmailResult> {
  if (!supabase) {
    return { ok: false, status: 'skipped', message: 'Supabase is not configured.' };
  }

  try {
    const { data, error } = await supabase.functions.invoke('send-notification', {
      body: {
        recipientEmail: payload.recipientEmail.trim(),
        subject: payload.subject.trim(),
        text: payload.text.trim(),
        template: payload.template,
      },
    });

    if (error) {
      return {
        ok: false,
        status: 'failed',
        message: error.message || 'Email notification service returned an error.',
      };
    }

    const res = (data ?? {}) as { status?: string; error?: string; message?: string };
    if (res.status === 'sent') {
      return { ok: true, status: 'sent', message: 'Email sent and logged.' };
    }
    if (res.status === 'skipped') {
      return {
        ok: false,
        status: 'skipped',
        message: res.message || 'Email provider (RESEND_API_KEY) is not configured yet.',
      };
    }
    return {
      ok: false,
      status: 'failed',
      message: res.error || res.message || 'Unable to deliver email notification.',
    };
  } catch (err) {
    return {
      ok: false,
      status: 'failed',
      message: err instanceof Error ? err.message : 'Unable to reach email service.',
    };
  }
}

export type WebsiteLeadType = 'enquiry' | 'partner' | 'contact' | 'b2b_agent';

/**
 * Triggers the hardened `notify-lead` Supabase Edge Function so every new
 * website enquiry, partner lead, contact message, or B2B agent application
 * is emailed to c4reservation@gmail.com (company_settings.notification_email).
 *
 * Strictly fire-and-forget: never throws or blocks form submission if the
 * Edge Function or email provider is still being configured.
 */
export async function notifyNewWebsiteLead(
  type: WebsiteLeadType,
  recordId: string,
): Promise<void> {
  if (!supabase || !recordId) return;
  try {
    const { error } = await supabase.functions.invoke('notify-lead', {
      body: { type, recordId },
    });
    if (error) {
      console.warn('[C4 Lead Notification] Email alert not sent:', error.message);
    }
  } catch (err) {
    console.warn(
      '[C4 Lead Notification] Unable to reach notify-lead function:',
      err instanceof Error ? err.message : err,
    );
  }
}
