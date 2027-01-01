// Supabase Edge Function: notify-lead
// Delivers all website enquiries, contact messages, hotel partner leads, and
// B2B travel agent applications to c4reservation@gmail.com (or company_settings.notification_email).
//
// Deploy with:
//   supabase functions deploy notify-lead --no-verify-jwt
//
// Required secrets (Supabase Dashboard -> Edge Functions -> Secrets):
//   RESEND_API_KEY            - Resend API key
//   NOTIFICATION_FROM_EMAIL   - Verified sender address (e.g. "C4 Hospitality <noreply@yourdomain.com>")
//   ALLOWED_ORIGIN            - Comma-separated website origins (Vercel + preview URLs)
// Optional secrets:
//   LEAD_NOTIFICATION_EMAIL   - Overrides default recipient (default: c4reservation@gmail.com)
//   LEAD_WEBHOOK_SECRET       - Shared secret checked via `x-webhook-secret` for Postgres Database Webhooks
//
// Security: Never accepts recipientEmail, subject, body, or HTML from callers (zero open-relay risk).
// Strictly reads verified lead data from Supabase by UUID and enforces a 15-minute freshness window
// + idempotency check in email_logs for public triggers.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

type LeadType = 'enquiry' | 'partner' | 'contact' | 'b2b_agent';

const DEFAULT_LEAD_EMAIL = 'c4reservation@gmail.com';
const FRESH_WINDOW_MS = 15 * 60 * 1000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TABLE_TO_LEAD_TYPE: Record<string, LeadType> = {
  enquiries: 'enquiry',
  hotel_partners: 'partner',
  contact_messages: 'contact',
  travel_agents: 'b2b_agent',
};

function getCorsHeaders(req: Request): Record<string, string> | null {
  const configured = (Deno.env.get('ALLOWED_ORIGIN') || '').trim();
  const origin = req.headers.get('Origin') || '';

  // Server-to-server calls (e.g. Supabase Database Webhooks) send no Origin header
  if (!origin) {
    return {
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    };
  }

  if (!configured) {
    return null;
  }

  const allowlist = configured
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  const normalizedOrigin = origin.replace(/\/$/, '');
  if (!allowlist.includes(normalizedOrigin)) {
    return null;
  }

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const trimmed = email.trim();
  if (!trimmed || trimmed.startsWith('[')) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

function buildRowsHtml(rows: [string, string | number | null | undefined][]): string {
  const filtered = rows.filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '');
  return filtered
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e3ddd0;color:#575F59;font-size:12px;font-weight:600;width:36%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e3ddd0;color:#202622;font-size:13px;white-space:pre-wrap;vertical-align:top;">${escapeHtml(String(val))}</td>
        </tr>`,
    )
    .join('');
}

function buildPlainText(heading: string, rows: [string, string | number | null | undefined][]): string {
  const lines = [heading, '----------------------------------------'];
  for (const [label, val] of rows) {
    if (val !== null && val !== undefined && String(val).trim() !== '') {
      lines.push(`${label}: ${String(val).trim()}`);
    }
  }
  lines.push('----------------------------------------');
  lines.push('Sent automatically from C4 Hospitality website.');
  return lines.join('\n');
}

function buildEmailHtml(
  badge: string,
  heading: string,
  rows: [string, string | number | null | undefined][],
): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e3ddd0;background:#ffffff;">
      <div style="background:#123C32;color:#C6A66B;padding:22px 26px;">
        <div style="font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#C6A66B;margin-bottom:6px;">${escapeHtml(badge)}</div>
        <h1 style="margin:0;font-family:Georgia,serif;font-size:22px;font-weight:500;color:#F7F4ED;">${escapeHtml(heading)}</h1>
      </div>
      <div style="padding:20px 26px;">
        <table style="width:100%;border-collapse:collapse;">
          ${buildRowsHtml(rows)}
        </table>
      </div>
      <div style="background:#F7F4ED;color:#575F59;padding:14px 26px;font-size:11px;border-top:1px solid #e3ddd0;">
        C4 Hospitality Website Lead Notification · Reply directly to this email to reach the sender.
      </div>
    </div>
  `;
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (!corsHeaders) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Server configuration missing' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const body = await req.json();

    // Detect either Supabase Database Webhook payload or direct website notification call
    let leadType: LeadType | undefined;
    let recordId = '';
    let isWebhook = false;

    if (body?.type === 'INSERT' && body?.table && body?.record?.id) {
      isWebhook = true;
      const expectedSecret = (Deno.env.get('LEAD_WEBHOOK_SECRET') || '').trim();
      if (expectedSecret) {
        const providedSecret = (req.headers.get('x-webhook-secret') || '').trim();
        if (providedSecret !== expectedSecret) {
          return new Response(JSON.stringify({ error: 'Invalid webhook secret' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }
      leadType = TABLE_TO_LEAD_TYPE[String(body.table)];
      recordId = String(body.record.id);
    } else if (
      ['enquiry', 'partner', 'contact', 'b2b_agent'].includes(String(body?.type || '')) &&
      body?.recordId
    ) {
      leadType = String(body.type) as LeadType;
      recordId = String(body.recordId).trim();
    }

    if (!leadType || !UUID_RE.test(recordId)) {
      return new Response(JSON.stringify({ error: 'Invalid lead reference.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const shortId = recordId.slice(0, 8).toUpperCase();
    const template = `lead_${leadType}`;

    // Idempotency: prevent duplicate emails for the same lead record
    const { data: existingLog } = await adminClient
      .from('email_logs')
      .select('id')
      .eq('template', template)
      .ilike('subject', `%[${shortId}]%`)
      .eq('status', 'sent')
      .limit(1)
      .maybeSingle();

    if (existingLog?.id) {
      return new Response(JSON.stringify({ status: 'duplicate_skipped' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Resolve recipient email strictly on the server
    const { data: settingsRow } = await adminClient
      .from('company_settings')
      .select('notification_email, email')
      .eq('id', 'default')
      .maybeSingle();

    const envOverride = (Deno.env.get('LEAD_NOTIFICATION_EMAIL') || '').trim();
    const recipientEmail = isValidEmail(envOverride)
      ? envOverride
      : isValidEmail(settingsRow?.notification_email)
        ? String(settingsRow!.notification_email).trim()
        : isValidEmail(settingsRow?.email)
          ? String(settingsRow!.email).trim()
          : DEFAULT_LEAD_EMAIL;

    let subject = '';
    let badge = '';
    let heading = '';
    let replyTo: string | null = null;
    let createdAt = '';
    let rows: [string, string | number | null | undefined][] = [];

    if (leadType === 'enquiry') {
      const { data, error } = await adminClient
        .from('enquiries')
        .select(
          'id, reference_number, customer_name, mobile_number, whatsapp_number, email, hotel_name, check_in, check_out, adults, children, rooms, room_category, meal_plan, special_requests, source, created_at',
        )
        .eq('id', recordId)
        .maybeSingle();
      if (error || !data) {
        return new Response(JSON.stringify({ error: 'Enquiry not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      createdAt = data.created_at;
      replyTo = isValidEmail(data.email) ? data.email.trim() : null;
      badge = 'New Reservation Enquiry';
      heading = `${data.hotel_name} · ${data.reference_number}`;
      subject = `New Enquiry: ${data.hotel_name} – ${data.customer_name} (${data.reference_number}) [${shortId}]`;
      rows = [
        ['Reference Number', data.reference_number],
        ['Property', data.hotel_name],
        ['Guest Name', data.customer_name],
        ['Mobile', data.mobile_number],
        ['WhatsApp', data.whatsapp_number],
        ['Email', data.email],
        ['Check-in', data.check_in],
        ['Check-out', data.check_out],
        ['Rooms', data.rooms],
        ['Guests', `${data.adults} Adults, ${data.children} Children`],
        ['Room Categories', data.room_category],
        ['Meal Plan', data.meal_plan],
        ['Special Requests', data.special_requests],
        ['Source', data.source],
      ];
    } else if (leadType === 'partner') {
      const { data, error } = await adminClient
        .from('hotel_partners')
        .select(
          'id, hotel_name, contact_person, designation, phone, email, location, room_count, current_channels, services_required, message, created_at',
        )
        .eq('id', recordId)
        .maybeSingle();
      if (error || !data) {
        return new Response(JSON.stringify({ error: 'Partner lead not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      createdAt = data.created_at;
      replyTo = isValidEmail(data.email) ? data.email.trim() : null;
      badge = 'New Hotel Partnership Lead';
      heading = data.hotel_name;
      subject = `New Partner Lead: ${data.hotel_name} – ${data.location} [${shortId}]`;
      rows = [
        ['Property Name', data.hotel_name],
        ['Location', data.location],
        ['Contact Person', data.contact_person],
        ['Designation', data.designation],
        ['Phone', data.phone],
        ['Email', data.email],
        ['Total Rooms', data.room_count],
        ['Current Channels', data.current_channels],
        ['Services Required', data.services_required],
        ['Message', data.message],
      ];
    } else if (leadType === 'contact') {
      const { data, error } = await adminClient
        .from('contact_messages')
        .select('id, name, email, phone, subject, message, created_at')
        .eq('id', recordId)
        .maybeSingle();
      if (error || !data) {
        return new Response(JSON.stringify({ error: 'Contact message not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      createdAt = data.created_at;
      replyTo = isValidEmail(data.email) ? data.email.trim() : null;
      badge = 'New Website Contact Message';
      heading = data.subject;
      subject = `Website Contact: ${data.subject} – ${data.name} [${shortId}]`;
      rows = [
        ['Name', data.name],
        ['Email', data.email],
        ['Phone', data.phone],
        ['Subject', data.subject],
        ['Message', data.message],
      ];
    } else {
      const { data, error } = await adminClient
        .from('travel_agents')
        .select(
          'id, agency_name, contact_person, phone, email, city, gst_number, website, notes, created_at',
        )
        .eq('id', recordId)
        .maybeSingle();
      if (error || !data) {
        return new Response(JSON.stringify({ error: 'Agent application not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      createdAt = data.created_at;
      replyTo = isValidEmail(data.email) ? data.email.trim() : null;
      badge = 'New B2B Travel Agent Application';
      heading = data.agency_name;
      subject = `New B2B Agent Application: ${data.agency_name} [${shortId}]`;
      rows = [
        ['Agency Name', data.agency_name],
        ['Contact Person', data.contact_person],
        ['Phone', data.phone],
        ['Email', data.email],
        ['City / State', data.city],
        ['GST / Registration No.', data.gst_number],
        ['Website', data.website],
        ['Notes / Volume', data.notes],
      ];
    }

    // For public client triggers, ensure the record is fresh (within 15 minutes) to prevent replay abuse
    if (!isWebhook && createdAt) {
      const ageMs = Date.now() - new Date(createdAt).getTime();
      if (Number.isFinite(ageMs) && ageMs > FRESH_WINDOW_MS) {
        return new Response(JSON.stringify({ status: 'skipped', message: 'Record outside notification window.' }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const html = buildEmailHtml(badge, heading, rows);
    const text = buildPlainText(`${badge}: ${heading}`, rows);

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail =
      Deno.env.get('NOTIFICATION_FROM_EMAIL') || 'C4 Hospitality <onboarding@resend.dev>';

    let status = 'skipped';
    let providerMessageId: string | null = null;
    let errorMessage: string | null = null;

    if (resendApiKey) {
      const resendPayload: Record<string, unknown> = {
        from: fromEmail,
        to: [recipientEmail],
        subject,
        text,
        html,
      };
      if (replyTo) {
        resendPayload.reply_to = replyTo;
      }

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(resendPayload),
      });
      const resData = await res.json();
      if (res.ok) {
        status = 'sent';
        providerMessageId = resData?.id || null;
      } else {
        status = 'failed';
        errorMessage = resData?.message || 'Email provider rejected request';
      }
    } else {
      errorMessage = 'RESEND_API_KEY not configured in Edge Function secrets';
    }

    await adminClient.from('email_logs').insert({
      recipient_email: recipientEmail,
      subject,
      template,
      status,
      provider_message_id: providerMessageId,
      error_message: errorMessage,
    });

    return new Response(
      JSON.stringify({ status, recipient: recipientEmail, providerMessageId, error: errorMessage }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Lead notification error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
