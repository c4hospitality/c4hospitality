import React, { useEffect } from 'react';
import { Link, updateDocumentSeo } from '../lib/router';
import { BRAND_IMAGES } from '../lib/seedData';
import { SafeImage } from '../components/SafeImage';
import type { SitePageContent, SiteSettings } from '../types/hospitality';

export function AboutPage({
  settings,
  content,
}: {
  settings: SiteSettings;
  content: SitePageContent;
}) {
  useEffect(() => {
    updateDocumentSeo({
      title: 'About C4 Hospitality – Hotel Representation in Sikkim & Darjeeling',
      description:
        'Learn about C4 Hospitality, our vision, mission, philosophy, and hotel sales and reservation management expertise across Northeast India.',
      path: '/about',
    });
  }, []);

  return (
    <div>
      <section className="bg-[#101D3A] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10 lg:py-24">
          <p className="text-xs font-medium tracking-[0.16em] text-[#D4B569]">
            About Us
          </p>
          <h1 className="mt-3 max-w-3xl font-serif-display text-5xl font-medium leading-[1.08] lg:text-6xl [text-wrap:balance]">
            Strategic Representation for Distinguished Hotels
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#F7F4ED]/80">
            {settings.tagline}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <h2 className="font-serif-display text-4xl text-[#182B52]">Company Introduction</h2>
            <p className="mt-5 text-base leading-relaxed text-[#5A625D]">
              {content.aboutIntro}
            </p>
            <p className="mt-4 text-base leading-relaxed text-[#5A625D]">
              We work closely with independent property owners in Sikkim, Darjeeling, and across Northeast India to establish disciplined commercial workflows—handling inbound reservation enquiries, B2B contracting, guest communication, and performance tracking from one central team.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] overflow-hidden bg-[#182B52]">
              <SafeImage
                src={BRAND_IMAGES.dining}
                alt="Refined hospitality lounge managed by C4 Hospitality"
                className="h-full w-full object-cover"
                fallbackTitle="C4 Hospitality"
              />
            </div>
          </div>
        </div>

        <div className="mt-20 grid gap-10 border-t border-[#E5E2D9] pt-16 md:grid-cols-3">
          <div>
            <p className="font-mono text-xs text-[#8F763B]">01</p>
            <h2 className="mt-2 font-serif-display text-3xl text-[#182B52]">Our Vision</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5A625D]">{content.visionText}</p>
          </div>
          <div>
            <p className="font-mono text-xs text-[#8F763B]">02</p>
            <h2 className="mt-2 font-serif-display text-3xl text-[#182B52]">Our Mission</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5A625D]">{content.missionText}</p>
          </div>
          <div>
            <p className="font-mono text-xs text-[#8F763B]">03</p>
            <h2 className="mt-2 font-serif-display text-3xl text-[#182B52]">Business Philosophy</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5A625D]">{content.philosophyText}</p>
          </div>
        </div>

        <div className="mt-20 grid gap-10 border border-[#E5E2D9] bg-white p-8 lg:grid-cols-2 lg:p-12">
          <div>
            <h2 className="font-serif-display text-3xl text-[#182B52]">Hospitality Expertise</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5A625D]">
              From high-altitude seasonal destinations like Lachen to year-round hubs like Gangtok and Darjeeling, we understand Eastern Himalayan travel windows, meal plan preferences, family and group rooming needs, and B2B agent expectations.
            </p>
          </div>
          <div>
            <h2 className="font-serif-display text-3xl text-[#182B52]">Hotel Partner Relationships</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5A625D]">
              Our partnerships are built on clarity and confidentiality. Every property retains control over its verified descriptions, room inventory, and seasonal contract tariffs while benefiting from structured reservation follow-through.
            </p>
            <Link
              to="/partner"
              className="mt-5 inline-block border-b border-[#182B52] pb-0.5 text-sm font-semibold text-[#182B52]"
            >
              Start a Partnership Conversation
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
