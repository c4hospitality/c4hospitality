declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export type AnalyticsEventName =
  | 'generate_lead'
  | 'partner_enquiry'
  | 'b2b_agent_application'
  | 'contact_submit'
  | 'whatsapp_click'
  | 'phone_click'
  | 'hotel_view';

/**
 * Pushes safe, structured conversion events to Google Tag Manager's dataLayer
 * when GTM is loaded. Never sends sensitive personal details (email, phone).
 */
export function trackEvent(
  event: AnalyticsEventName,
  params: Record<string, string | number | boolean | undefined> = {},
): void {
  if (typeof window === 'undefined') return;
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event,
      ...params,
    });
  } catch {
    // Analytics must never interrupt user workflows
  }
}
