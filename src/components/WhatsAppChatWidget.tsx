import React, { useEffect, useState } from 'react';
import { Send, X } from 'lucide-react';
import { BRAND_IMAGES } from '../lib/seedData';
import { trackEvent } from '../lib/analytics';
import { buildWhatsAppUrl } from '../utils/hospitality';
import type { SiteSettings } from '../types/hospitality';

interface WhatsAppChatWidgetProps {
  settings: SiteSettings;
}

const QUICK_PROMPTS = [
  {
    label: 'Check room availability & rates',
    message: 'Hello C4 Hospitality, I would like to check room availability and tariffs.',
  },
  {
    label: 'Group / B2B travel agent enquiry',
    message: 'Hello C4 Hospitality, I am a travel agent enquiring about B2B partner rates.',
  },
  {
    label: 'Hotel partnership enquiry',
    message: 'Hello C4 Hospitality, I would like to discuss partnering my hotel with you.',
  },
];

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.01c-.24.68-1.42 1.3-1.96 1.38-.5.08-1.13.11-1.83-.11-.42-.13-.96-.31-1.66-.61-2.92-1.26-4.82-4.2-4.96-4.39-.14-.19-1.18-1.57-1.18-2.99 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38z" />
    </svg>
  );
}

export function WhatsAppChatWidget({ settings }: WhatsAppChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const baseNumber = settings.whatsappNumber;
  const fallbackHref = buildWhatsAppUrl(
    baseNumber,
    'Hello C4 Hospitality, I would like to connect with your reservations desk.',
  );

  if (!fallbackHref) {
    return null;
  }

  const customMessage =
    draft.trim() || 'Hello C4 Hospitality, I would like to connect with your reservations desk.';
  const customHref = buildWhatsAppUrl(baseNumber, customMessage) || fallbackHref;

  const handleTrackClick = (source: string) => {
    trackEvent('whatsapp_click', { source });
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 print:hidden">
      {open && (
        <div
          role="dialog"
          aria-label="Connect with C4 Hospitality on WhatsApp"
          className="w-[min(340px,calc(100vw-2.5rem))] overflow-hidden rounded-lg border border-[#D4B569]/40 bg-[#F7F4ED] shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 bg-[#101D3A] px-4 py-3.5 text-[#F7F4ED]">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={BRAND_IMAGES.logo}
                alt={`${settings.companyName || 'C4 Hospitality'} logo`}
                className="h-12 w-12 shrink-0 object-contain drop-shadow-[0_2px_10px_rgba(212,181,105,0.28)]"
              />
              <div className="min-w-0">
                <p className="truncate font-serif-display text-lg font-medium leading-tight">
                  {settings.companyName || 'C4 Hospitality'}
                </p>
                <p className="truncate text-[11px] text-[#D4B569]">
                  Reservations &amp; Partner Support
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp chat"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#F7F4ED]/80 transition-colors hover:bg-[#182B52] hover:text-[#F7F4ED]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3 p-4">
            <div className="rounded-md border border-[#E3DDD0] bg-white px-3.5 py-3 text-xs leading-relaxed text-[#202622]">
              Hello! Welcome to {settings.companyName || 'C4 Hospitality'}. Choose a topic or send a message to chat directly with our team on WhatsApp.
            </div>

            <div className="flex flex-col gap-2">
              {QUICK_PROMPTS.map((item) => {
                const href = buildWhatsAppUrl(baseNumber, item.message);
                if (!href) return null;
                return (
                  <a
                    key={item.label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleTrackClick(`floating_prompt:${item.label}`)}
                    className="flex items-center justify-between gap-2 rounded-md border border-[#D9D3C4] bg-white px-3 py-2 text-left text-xs font-medium text-[#101D3A] transition-colors hover:border-[#101D3A] hover:bg-[#101D3A]/5"
                  >
                    <span>{item.label}</span>
                    <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 text-[#25D366]" />
                  </a>
                );
              })}
            </div>

            <div className="border-t border-[#E3DDD0] pt-3">
              <label htmlFor="wa-widget-msg" className="sr-only">
                Type your WhatsApp message
              </label>
              <textarea
                id="wa-widget-msg"
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your message…"
                className="w-full resize-none rounded-md border border-[#D9D3C4] bg-white px-3 py-2 text-xs text-[#202622] placeholder:text-[#575F59]/70 focus:border-[#101D3A] focus:outline-none"
              />
              <a
                href={customHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleTrackClick('floating_custom_message')}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#101D3A] px-4 py-2.5 text-xs font-semibold text-[#F7F4ED] transition-colors hover:bg-[#182B52]"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                <span>Start WhatsApp Chat</span>
                <Send className="h-3.5 w-3.5 text-[#D4B569]" />
              </a>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close WhatsApp connect menu' : 'Connect with us on WhatsApp'}
        className="inline-flex h-12 items-center gap-2.5 rounded-full border border-[#D4B569]/60 bg-[#101D3A] px-4 text-sm font-medium text-[#F7F4ED] shadow-xl transition-transform hover:scale-[1.02] hover:bg-[#182B52] focus:outline-none focus:ring-2 focus:ring-[#D4B569]"
      >
        {open ? (
          <X className="h-5 w-5 text-[#D4B569]" />
        ) : (
          <WhatsAppIcon className="h-5 w-5 text-[#25D366]" />
        )}
        <span className="hidden whitespace-nowrap sm:inline">Connect with us</span>
      </button>
    </div>
  );
}
