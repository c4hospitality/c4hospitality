import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, updateDocumentSeo } from '../lib/router';
import { isConfiguredContactValue } from '../utils/hospitality';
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
      <p className="text-xs font-medium tracking-[0.16em] text-[#8F763B]">Legal</p>
      <h1 className="mt-2 font-serif-display text-5xl text-[#101D3A]">Privacy Policy</h1>
      <div className="mt-8 space-y-5 border-t border-[#E3DDD0] pt-8 text-sm leading-relaxed text-[#202622]">
        <p>{content.privacyPolicyText}</p>
        <p>
          For privacy or data correction enquiries, please reach out
          {isConfiguredContactValue(settings.email) ? ` via ${settings.email}` : ' via our Contact Us page'}
          {isConfiguredContactValue(settings.phone) ? ` or by phone at ${settings.phone}` : ''}.
        </p>
        <p className="text-xs text-[#575F59]">
          Note: Official legal wording and contact details may be updated at any time from the C4 Hospitality admin ERP under Website Content.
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
      <p className="text-xs font-medium tracking-[0.16em] text-[#8F763B]">Legal</p>
      <h1 className="mt-2 font-serif-display text-5xl text-[#101D3A]">Terms &amp; Conditions</h1>
      <div className="mt-8 space-y-5 border-t border-[#E3DDD0] pt-8 text-sm leading-relaxed text-[#202622]">
        <p>{content.termsText}</p>
        <h2 className="pt-4 font-serif-display text-2xl text-[#101D3A]">Booking Policy Summary</h2>
        <p>{settings.bookingPolicySummary}</p>
      </div>
    </section>
  );
}

export function CancellationPolicyPage({
  content,
  settings,
}: {
  content: SitePageContent;
  settings: SiteSettings;
}) {
  useEffect(() => {
    updateDocumentSeo({
      title: 'Cancellation Policy – C4 Hospitality',
      description: 'Cancellation, refund, and date-modification guidelines for C4 Hospitality reservations.',
      path: '/cancellation',
    });
  }, []);

  return (
    <section className="mx-auto max-w-[820px] px-6 py-20">
      <p className="text-xs font-medium tracking-[0.16em] text-[#8F763B]">Legal</p>
      <h1 className="mt-2 font-serif-display text-5xl text-[#101D3A]">Cancellation Policy</h1>
      <div className="mt-8 space-y-5 border-t border-[#E3DDD0] pt-8 text-sm leading-relaxed text-[#202622]">
        <p>
          {content.cancellationPolicyText ||
            settings.cancellationPolicySummary ||
            'Cancellation and refund terms vary by property, season, and meal plan. Exact applicable terms are always shared clearly inside your official quotation and booking confirmation voucher before payment.'}
        </p>
        <p>
          To request a modification or cancellation for an existing booking reference, contact our reservation desk
          {isConfiguredContactValue(settings.email) ? ` at ${settings.email}` : ' via our Contact Us page'}
          {isConfiguredContactValue(settings.phone) ? ` or ${settings.phone}` : ''}.
        </p>
      </div>
    </section>
  );
}

export function CookiePolicyPage({
  content,
  settings,
}: {
  content: SitePageContent;
  settings: SiteSettings;
}) {
  useEffect(() => {
    updateDocumentSeo({
      title: 'Cookie Policy – C4 Hospitality',
      description: 'How C4 Hospitality uses essential cookies and session storage to operate the website and partner portals.',
      path: '/cookies',
    });
  }, []);

  return (
    <section className="mx-auto max-w-[820px] px-6 py-20">
      <p className="text-xs font-medium tracking-[0.16em] text-[#8F763B]">Legal</p>
      <h1 className="mt-2 font-serif-display text-5xl text-[#101D3A]">Cookie Policy</h1>
      <div className="mt-8 space-y-5 border-t border-[#E3DDD0] pt-8 text-sm leading-relaxed text-[#202622]">
        <p>
          {content.cookiePolicyText ||
            'C4 Hospitality uses strictly essential browser storage and cookies to preserve authenticated sessions for authorized staff and B2B travel agents, maintain navigation state, and ensure reliable form submission.'}
        </p>
        <p>
          If optional analytics or marketing measurement tools are enabled in your deployment, they operate strictly according to your browser privacy settings.
          {isConfiguredContactValue(settings.email) ? ` For questions, contact ${settings.email}.` : ''}
        </p>
      </div>
    </section>
  );
}

export function NotFoundPage() {
  useEffect(() => {
    updateDocumentSeo({
      title: 'Page Not Found – C4 Hospitality',
      description: 'The requested page could not be found on C4 Hospitality.',
      path: '/404',
    });
  }, []);

  return (
    <section className="mx-auto flex min-h-[58vh] max-w-[680px] flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-mono text-xs tracking-[0.2em] text-[#8F763B]">404</p>
      <h1 className="mt-3 font-serif-display text-5xl text-[#101D3A] sm:text-6xl">
        Page Not Found
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-[#575F59]">
        The page you are looking for may have moved or is no longer available. Return to our homepage or explore our represented Himalayan hotel portfolio.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-[#101D3A] px-6 py-3 text-xs font-semibold text-[#F7F4ED] hover:bg-[#182B52]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
        <Link
          to="/hotels"
          className="border border-[#101D3A] px-6 py-3 text-xs font-semibold text-[#101D3A] hover:bg-[#101D3A] hover:text-[#F7F4ED]"
        >
          Explore Our Hotels
        </Link>
      </div>
    </section>
  );
}
