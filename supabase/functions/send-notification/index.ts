// Supabase Edge Function: send-notification
// Deploy with: supabase functions deploy send-notification
// Required secrets (Supabase Dashboard -> Edge Functions -> Secrets):
//   RESEND_API_KEY, NOTIFICATION_FROM_EMAIL, ALLOWED_ORIGIN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const STAFF_ROLES = new Set([
  'super_admin',
  'admin',
  'reservation_manager',
  'reservation_executive',
  'sales_manager',
  'accounts_manager',
  'marketing_executive',
]);

const ALLOWED_TEMPLATES = new Set([
  'general',
  'enquiry_alert',
  'partner_alert',
  'contact_alert',
  'b2b_application',
  'quotation',
  'booking_confirmation',
  'payment_receipt',
  'cancellation',
]);

function getCorsHeaders(req: Request): Record<string, string> | null {
  const configured = (Deno.env.get('ALLOWED_ORIGIN') || '').trim();
  const origin = req.headers.get('Origin') || '';
  if (!configured) {
    // Reject cross-origin wildcard on authenticated endpoints
    return origin ? null : { 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
  }
  const allowlist = configured.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
  const normalizedOrigin = origin.replace(/\/$/, '');
  if (origin && !allowlist.includes(normalizedOrigin)) {
    return null;
  }
  return {
    'Access-Control-Allow-Origin': origin || allowlist[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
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
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const authHeader = req.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const { data: userData, error: authErr } = await adminClient.auth.getUser(token);
    if (authErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: profile } = await adminClient
      .from('profiles')
      .select('role_code, is_active')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (!profile?.is_active || !STAFF_ROLES.has(profile.role_code)) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const recipientEmail = String(body?.recipientEmail || '').trim();
    const subject = String(body?.subject || '').trim().slice(0, 200);
    const messageText = String(body?.text || '').trim().slice(0, 8000);
    const template = ALLOWED_TEMPLATES.has(String(body?.template || 'general'))
      ? String(body.template)
      : 'general';

    if (!isValidEmail(recipientEmail) || !subject || !messageText) {
      return new Response(
        JSON.stringify({ error: 'Valid recipientEmail, subject, and text are required.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      );
    }

    // Build safe branded HTML strictly from escaped plain text (no untrusted HTML injection)
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e3ddd0;">
        <div style="background:#123C32;color:#C6A66B;padding:20px 24px;">
          <h1 style="margin:0;font-family:Georgia,serif;font-size:22px;font-weight:500;">C4 Hospitality</h1>
          <p style="margin:4px 0 0;color:#F7F4ED;font-size:12px;">Elevating Hospitality. Maximising Hotel Performance.</p>
        </div>
        <div style="padding:24px;color:#202622;font-size:14px;line-height:1.6;">
          <h2 style="margin:0 0 12px;color:#123C32;font-size:17px;">${escapeHtml(subject)}</h2>
          <p style="white-space:pre-wrap;margin:0;">${escapeHtml(messageText)}</p>
        </div>
        <div style="background:#F7F4ED;color:#575F59;padding:14px 24px;font-size:11px;border-top:1px solid #e3ddd0;">
          Strategic Hotel Sales, Marketing &amp; Reservation Management · Sikkim · Darjeeling · Northeast India
        </div>
      </div>
    `;

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('NOTIFICATION_FROM_EMAIL') || 'reservations@c4hospitality.com';

    let status = 'skipped';
    let providerMessageId: string | null = null;
    let errorMessage: string | null = null;

    if (resendApiKey) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [recipientEmail],
          subject,
          text: messageText,
          html,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        status = 'sent';
        providerMessageId = data?.id || null;
      } else {
        status = 'failed';
        errorMessage = data?.message || 'Email provider rejected request';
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

    return new Response(JSON.stringify({ status, providerMessageId, error: errorMessage }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Notification error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
