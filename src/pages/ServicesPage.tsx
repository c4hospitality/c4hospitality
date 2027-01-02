import React, { useEffect } from 'react';
import { Link, updateDocumentSeo } from '../lib/router';
import type { SitePageContent } from '../types/hospitality';

const SERVICES = [
  {
    num: '01',
    title: 'Hotel Sales & Distribution',
    description:
      'Active representation across leisure travel agencies, regional tour operators, and corporate booking desks to generate consistent, qualified demand for partner properties.',
    deliverables: [
      'Travel trade outreach and account management',
      'Seasonal contracting and B2B partnership coordination',
      'Lead qualification and pipeline tracking',
    ],
  },
  {
    num: '02',
    title: 'Marketing & Brand Positioning',
    description:
      'Thoughtful digital presentation and editorial storytelling that reflect each hotel’s authentic setting in Sikkim, Darjeeling, or Northeast India without generic templates.',
    deliverables: [
      'Property showcase pages and photography curation',
      'Search-ready positioning for regional destinations',
      'Consistent brand presentation across guest touchpoints',
    ],
  },
  {
    num: '03',
    title: 'Reservation Management',
    description:
      'A centralized, request-first reservation desk that reviews every enquiry promptly, confirms room availability with the property, sends clear quotations, and issues branded confirmation vouchers.',
    deliverables: [
      'Unique enquiry and booking reference tracking',
      'Follow-up scheduling and internal staff notes',
      'PDF booking confirmation voucher generation',
    ],
  },
  {
    num: '04',
    title: 'Confidential B2B Rate Governance',
    description:
      'Structured management of seasonal tariffs, weekday/weekend rates, meal plans, extra bed charges, and child policies inside an authenticated, role-protected administration workspace.',
    deliverables: [
      'Date-bound seasonal rate sheets',
      'Protected supplier contract confidentiality',
      'Excel and PDF rate and revenue reporting',
    ],
  },
];

export function ServicesPage({ content }: { content: SitePageContent }) {
  useEffect(() => {
    updateDocumentSeo({
      title: 'Our Services – C4 Hospitality',
      description:
        'Hotel sales representation, marketing, reservation desk management, and confidential B2B contracting services in Sikkim, Darjeeling, and Northeast India.',
      path: '/services',
    });
  }, []);

  return (
    <div>
      <section className="bg-[#101D3A] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10">
          <p className="text-xs font-medium tracking-[0.16em] text-[#D4B569]">
            Capabilities
          </p>
          <h1 className="mt-3 font-serif-display text-5xl font-medium lg:text-6xl">
            Our Services
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#F7F4ED]/80">
            {content.servicesIntro}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-24">
        <div className="divide-y divide-[#E5E2D9] border-y border-[#E5E2D9]">
          {SERVICES.map((svc) => (
            <div key={svc.num} className="grid gap-6 py-12 lg:grid-cols-12">
              <div className="lg:col-span-2">
                <span className="font-mono text-sm text-[#8F763B] tabular-nums">{svc.num}.</span>
              </div>
              <div className="lg:col-span-5">
                <h2 className="font-serif-display text-3xl text-[#182B52] lg:text-4xl">
                  {svc.title}
                </h2>
              </div>
              <div className="lg:col-span-5">
                <p className="text-sm leading-relaxed text-[#5A625D]">{svc.description}</p>
                <ul className="mt-4 space-y-1.5 text-sm text-[#202622]">
                  {svc.deliverables.map((d) => (
                    <li key={d} className="border-b border-[#E5E2D9]/60 pb-1.5">{d}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col justify-between gap-6 border border-[#E5E2D9] bg-white p-8 lg:flex-row lg:items-center lg:p-12">
          <div>
            <h2 className="font-serif-display text-3xl text-[#182B52]">
              Interested in Representation for Your Hotel?
            </h2>
            <p className="mt-2 text-sm text-[#5A625D]">
              Tell us about your property and commercial objectives. Our team will follow up directly.
            </p>
          </div>
          <Link
            to="/partner"
            className="bg-[#182B52] px-6 py-3.5 text-sm font-semibold text-[#F7F4ED] hover:bg-[#101D3A] whitespace-nowrap"
          >
            Partner With Us
          </Link>
        </div>
      </section>
    </div>
  );
}
