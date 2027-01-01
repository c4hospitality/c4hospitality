import React, { useEffect } from 'react';
import { updateDocumentSeo } from '../lib/router';
import type { SitePageContent, SiteSettings } from '../types/hospitality';

export function PrivacyPage({
  content,
  settings,
}: {
  content: SitePageContent;
  settings: SiteSettings;
}) {
  useEffect(() => {
    updateDocumentSeo({
      title: 'Privacy Policy – C4 Hospitality',
      description: 'Privacy policy governing guest enquiry records and confidential hospitality data at C4 Hospitality.',
      path: '/privacy',
    });
  }, []);

  return (
    <section className="mx-auto max-w-[820px] px-6 py-20">
      <p className="text-xs font-medium tracking-[0.16em] text-[#5A625D]">Legal</p>
      <h1 className="mt-2 font-serif-display text-5xl text-[#173D32]">Privacy Policy</h1>
      <div className="mt-8 space-y-5 border-t border-[#E5E2D9] pt-8 text-sm leading-relaxed text-[#252A27]">
        <p>{content.privacyPolicyText}</p>
        <p>
          For privacy or data correction enquiries, please reach out via {settings.email} or by phone at {settings.phone}.
        </p>
        <p className="text-xs text-[#5A625D]">
          Note: Official legal wording and contact details may be updated at any time from the C4 Hospitality admin portal under Website Content Management.
        </p>
      </div>
    </section>
  );
}

export function TermsPage({
  content,
  settings,
}: {
  content: SitePageContent;
  settings: SiteSettings;
}) {
  useEffect(() => {
    updateDocumentSeo({
      title: 'Terms & Conditions – C4 Hospitality',
      description: 'Reservation enquiry terms, booking policies, and conditions for C4 Hospitality.',
      path: '/terms',
    });
  }, []);

  return (
    <section className="mx-auto max-w-[820px] px-6 py-20">
      <p className="text-xs font-medium tracking-[0.16em] text-[#5A625D]">Legal</p>
      <h1 className="mt-2 font-serif-display text-5xl text-[#173D32]">Terms &amp; Conditions</h1>
      <div className="mt-8 space-y-5 border-t border-[#E5E2D9] pt-8 text-sm leading-relaxed text-[#252A27]">
        <p>{content.termsText}</p>
        <h2 className="pt-4 font-serif-display text-2xl text-[#173D32]">Booking Policy Summary</h2>
        <p>{settings.bookingPolicySummary}</p>
      </div>
    </section>
  );
}
