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
