import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Calendar,
  ChevronDown,
  Compass,
  MapPin,
  Pause,
  Play,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link, updateDocumentSeo, useRouter } from '../lib/router';
import { BRAND_IMAGES } from '../lib/seedData';
import { SafeImage } from '../components/SafeImage';
import { isConfiguredContactValue, toTelHref } from '../utils/hospitality';
import type { Hotel, SitePageContent, SiteSettings } from '../types/hospitality';

interface HomePageProps {
  hotels: Hotel[];
  settings: SiteSettings;
  content: SitePageContent;
}

const HERO_VIDEO_SRC = '/assets/hero-sikkim.mp4';

const CAPABILITY_TABS = [
  {
    id: 'sales',
    label: 'Sales Representation',
    kicker: 'Commercial Outreach',
    title: 'Hotel Sales Representation',
    description:
      'Structured outreach across trusted travel agencies, tour operators, and corporate booking desks serving Sikkim, Darjeeling, and Northeast India.',
    highlights: [
      'Direct agency & tour operator relationship management',
      'Seasonal occupancy planning across Eastern Himalayan routes',
      'Dedicated commercial representation for independent properties',
    ],
    image: BRAND_IMAGES.greenos,
    alt: 'Greenos Hotel nestled in lush Himalayan hills in Gangtok',
    ctaLabel: 'Partner With Us',
    ctaTo: '/partner',
  },
  {
    id: 'marketing',
    label: 'Marketing & Brand',
    kicker: 'Editorial Positioning',
    title: 'Marketing & Brand Positioning',
    description:
      'Curated property presentation, editorial photography coordination, and disciplined digital visibility designed to connect each hotel with the right guests.',
    highlights: [
      'Consistent luxury presentation across partner channels',
      'Accurate, admin-verified room & amenity publishing',
      'Regional destination storytelling across Sikkim & Darjeeling',
    ],
    image: BRAND_IMAGES.suite,
    alt: 'Minimalist luxury Himalayan hotel suite overlooking misty hills',
    ctaLabel: 'Explore Our Services',
    ctaTo: '/services',
  },
  {
    id: 'reservations',
    label: 'Reservation Desk',
    kicker: 'Guest Experience',
    title: 'Reservation Desk Management',
    description:
      'Request-first enquiry handling, personal availability verification, tailored quotations, follow-ups, and clean booking voucher issuance.',
    highlights: [
      'No blind auto-confirmations—every enquiry is verified live',
      'Unique reference numbers for transparent guest follow-up',
      'Complete reservation lifecycle tracking in our CRM',
    ],
    image: BRAND_IMAGES.dining,
    alt: 'Boutique hotel conservatory dining lounge overlooking Himalayan valley',
    ctaLabel: 'Make an Enquiry',
    ctaTo: '/enquire',
  },
  {
    id: 'contracting',
    label: 'B2B Contracting',
    kicker: 'Confidential Governance',
    title: 'B2B Contracting & Rate Governance',
    description:
      'Protected seasonal tariff structuring, meal plan coordination, and supplier contract administration strictly isolated inside C4 Hospitality’s private CRM.',
    highlights: [
      'Confidential B2B supplier rates hidden from public pages',
      'Flexible EP, CP, MAP, and AP meal plan coordination',
      'Structured quotation workflows for agents and partners',
    ],
    image: BRAND_IMAGES.kisa,
    alt: 'Mountain lodge retreat surrounded by snow-capped peaks in Lachen',
    ctaLabel: 'Discuss Contracting',
    ctaTo: '/partner',
  },
];

const VALUE_PILLARS = [
  {
    title: 'Strategic Sales',
    text: 'Focused representation connecting independent Himalayan hotels with trusted travel agents, corporate desks, and direct guests.',
    icon: Compass,
  },
  {
    title: 'Curated Stays',
    text: 'Accurate, transparent property presentation across Sikkim, Darjeeling, and Northeast India—updated directly by our management team.',
    icon: Building2,
  },
  {
    title: 'Reservation Integrity',
    text: 'Every enquiry is personally checked for live room availability and fit before confirmation, protecting both guests and hotel partners.',
    icon: ShieldCheck,
  },
];

const REASONS = [
  {
    num: '01',
    title: 'Eastern Himalayan Focus',
    text: 'Specialized representation rooted in Gangtok, North Sikkim, Darjeeling, and regional Northeast Indian hospitality markets.',
  },
  {
    num: '02',
    title: 'Request-First Reservation Integrity',
    text: 'Every guest enquiry is personally checked for availability and room fit before confirmation—preventing overbookings and miscommunication.',
  },
  {
    num: '03',
    title: 'Protected Commercial Terms',
    text: 'Supplier contract rates and B2B tariffs remain strictly confidential and accessible only to authorized C4 Hospitality personnel.',
  },
];

const FAQS = [
  {
    question: 'How does the C4 Hospitality reservation enquiry process work?',
    answer:
      'Select your preferred property, travel dates, room count, and meal plan preference on our Reservation Enquiry page. Once submitted, you receive a unique reference number and our reservation desk personally checks live availability and responds with the best available offer.',
  },
  {
    question: 'Are hotel bookings confirmed automatically after submitting an enquiry?',
    answer:
      'No. C4 Hospitality uses a request-first reservation system to ensure room availability and accurate terms. Your booking is only confirmed after our reservation team reviews your request and communicates directly with you.',
  },
  {
    question: 'Which destinations and properties does C4 Hospitality currently represent?',
    answer:
      'Our current portfolio features Greenos Hotel in Gangtok (Sikkim), Kisa Residency in Lachen (North Sikkim), and Lha Hotel in Darjeeling (West Bengal). Additional partner properties across Northeast India can be added anytime through our management portal.',
  },
  {
    question: 'Can hotel owners or travel partners collaborate with C4 Hospitality?',
    answer:
      'Yes. Independent hotel owners seeking sales, marketing, and reservation management—as well as travel agents and tour operators looking for B2B contracting—can submit their details on our Partner With Us page.',
  },
  {
    question: 'How can I contact the C4 Hospitality reservation desk directly?',
    answer:
      'You can reach us through the Contact Us page or submit an enquiry anytime. Official reservation phone, email, and office details are maintained in our website settings and displayed across the footer and contact page.',
  },
];

const GUEST_PRESETS = [
  { label: '1 Room · 2 Adults', rooms: 1, adults: 2 },
  { label: '1 Room · 1 Adult', rooms: 1, adults: 1 },
  { label: '2 Rooms · 4 Adults', rooms: 2, adults: 4 },
  { label: '3 Rooms · 6 Adults', rooms: 3, adults: 6 },
];

export function HomePage({ hotels, settings, content }: HomePageProps) {
  const { navigate } = useRouter();
  const [activeRegion, setActiveRegion] = useState<string>('All');
  const [activeTabId, setActiveTabId] = useState<string>('sales');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isVideoPaused, setIsVideoPaused] = useState(false);

  // Quick Enquiry Hero Bar state (inspired by sumiyashshreehotels.com)
  const [barHotelId, setBarHotelId] = useState<string>(hotels[0]?.id || '');
  const [barCheckIn, setBarCheckIn] = useState<string>('');
  const [barCheckOut, setBarCheckOut] = useState<string>('');
  const [barPresetIdx, setBarPresetIdx] = useState<number>(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => setIsVideoPaused(false))
        .catch(() => setIsVideoPaused(true));
    }
  }, []);

  const toggleHeroVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
      setIsVideoPaused(false);
    } else {
      video.pause();
      setIsVideoPaused(true);
    }
  };

  useEffect(() => {
    if (!barHotelId && hotels[0]?.id) {
      setBarHotelId(hotels[0].id);
    }
  }, [barHotelId, hotels]);

  useEffect(() => {
    updateDocumentSeo({
      title: 'C4 Hospitality – Hotel Sales, Marketing & Reservations',
      description:
        'Hotel sales, marketing, representation, and reservation management across Sikkim, Darjeeling, and Northeast India.',
      path: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'C4 Hospitality',
        description: settings.tagline,
        areaServed: ['Sikkim', 'Darjeeling', 'Northeast India'],
      },
    });
  }, [settings.tagline]);

  const distinctDestinations = useMemo(() => {
    return Array.from(
      new Map(
        hotels
          .filter((h) => h.city)
          .map((h) => [h.city, h]),
      ).values(),
    );
  }, [hotels]);

  const regionTabs = useMemo(() => {
    const counts = new Map<string, number>();
    hotels.forEach((h) => {
      if (!h.region) return;
      counts.set(h.region, (counts.get(h.region) ?? 0) + 1);
    });
    return [
      { label: 'All', count: hotels.length },
      ...Array.from(counts.entries()).map(([label, count]) => ({ label, count })),
    ];
  }, [hotels]);

  const displayedHotels = useMemo(() => {
    if (activeRegion === 'All') return hotels.slice(0, 6);
    return hotels.filter((h) => h.region === activeRegion);
  }, [hotels, activeRegion]);

  const activeCapability =
    CAPABILITY_TABS.find((t) => t.id === activeTabId) ?? CAPABILITY_TABS[0];

  const handleQuickEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (barHotelId) params.set('hotel', barHotelId);
    if (barCheckIn) params.set('checkIn', barCheckIn);
    if (barCheckOut) params.set('checkOut', barCheckOut);
    const preset = GUEST_PRESETS[barPresetIdx] ?? GUEST_PRESETS[0];
    params.set('rooms', String(preset.rooms));
    params.set('adults', String(preset.adults));
    navigate(`/enquire?${params.toString()}`);
  };

  return (
    <div>
      {/* Full-Bleed Hero Section with Quick Enquiry Bar (inspired by sumiyashshreehotels.com) */}
      <section className="relative min-h-[620px] lg:min-h-[680px] flex flex-col justify-end bg-[#101D3A] overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center"
        >
          <source src={HERO_VIDEO_SRC} type="video/mp4" />
        </video>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#101D3A]/92 via-[#101D3A]/52 to-[#101D3A]/32"
        />
        <button
          type="button"
          onClick={toggleHeroVideo}
          aria-label={isVideoPaused ? 'Play background video' : 'Pause background video'}
          className="absolute right-5 top-5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F7F4ED]/30 bg-[#101D3A]/55 text-[#F7F4ED] backdrop-blur-sm transition-colors hover:border-[#D4B569] hover:text-[#D4B569]"
        >
          {isVideoPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto w-full max-w-[1360px] px-6 pb-10 pt-24 lg:px-10 lg:pb-12"
        >
          <p className="text-xs font-medium tracking-[0.18em] text-[#D4B569]">
            Sikkim · Darjeeling · Northeast India
          </p>
          <h1 className="mt-4 max-w-4xl font-serif-display text-[clamp(2.4rem,4.8vw,4.1rem)] font-medium leading-[1.06] text-[#F7F4ED] [text-wrap:balance]">
            {content.heroHeadline}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#F7F4ED]/85 sm:text-lg">
            {content.heroSubheadline}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link
              to="/hotels"
              className="inline-flex items-center gap-2 rounded-md bg-[#D4B569] px-6 py-3 text-sm font-semibold text-[#101D3A] transition-colors hover:bg-[#e4cd8a] whitespace-nowrap"
            >
              Explore Our Hotels
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/partner"
              className="inline-flex items-center px-1 py-2 text-sm font-medium text-[#F7F4ED]/90 border-b border-[#F7F4ED]/40 transition-colors hover:border-[#D4B569] hover:text-[#D4B569] whitespace-nowrap"
            >
              Partner With Us
            </Link>
          </div>

          {/* Translucent Quick Reservation Enquiry Bar */}
          <form
            onSubmit={handleQuickEnquiry}
            aria-label="Quick reservation enquiry"
            className="mt-10 grid overflow-hidden rounded-lg border border-[#F7F4ED]/25 bg-[#101D3A]/72 backdrop-blur-md md:grid-cols-12"
          >
            <label className="flex flex-col justify-center border-b border-[#F7F4ED]/15 px-5 py-3.5 md:col-span-3 md:border-b-0 md:border-r">
              <span className="text-[11px] font-medium tracking-[0.12em] text-[#D4B569]">
                Select Hotel
              </span>
              <select
                value={barHotelId}
                onChange={(e) => setBarHotelId(e.target.value)}
                className="mt-1 w-full bg-transparent text-sm font-medium text-[#F7F4ED] focus:outline-none [&>option]:text-[#101D3A]"
              >
                {hotels.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.city})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col justify-center border-b border-[#F7F4ED]/15 px-5 py-3.5 md:col-span-2 md:border-b-0 md:border-r">
              <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.12em] text-[#D4B569]">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                Check In
              </span>
              <input
                type="date"
                value={barCheckIn}
                onChange={(e) => setBarCheckIn(e.target.value)}
                className="mt-1 w-full bg-transparent text-sm text-[#F7F4ED] [color-scheme:dark] focus:outline-none"
              />
            </label>

            <label className="flex flex-col justify-center border-b border-[#F7F4ED]/15 px-5 py-3.5 md:col-span-2 md:border-b-0 md:border-r">
              <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.12em] text-[#D4B569]">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                Check Out
              </span>
              <input
                type="date"
                value={barCheckOut}
                min={barCheckIn || undefined}
                onChange={(e) => setBarCheckOut(e.target.value)}
                className="mt-1 w-full bg-transparent text-sm text-[#F7F4ED] [color-scheme:dark] focus:outline-none"
              />
            </label>

            <label className="flex flex-col justify-center border-b border-[#F7F4ED]/15 px-5 py-3.5 md:col-span-3 md:border-b-0 md:border-r">
              <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.12em] text-[#D4B569]">
                <Users className="h-3 w-3" aria-hidden="true" />
                Guests &amp; Rooms
              </span>
              <select
                value={barPresetIdx}
                onChange={(e) => setBarPresetIdx(Number(e.target.value))}
                className="mt-1 w-full bg-transparent text-sm font-medium text-[#F7F4ED] focus:outline-none [&>option]:text-[#101D3A]"
              >
                {GUEST_PRESETS.map((preset, idx) => (
                  <option key={preset.label} value={idx}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              className="flex items-center justify-center gap-2 bg-[#D4B569] px-6 py-4 text-sm font-semibold text-[#101D3A] transition-colors hover:bg-[#e4cd8a] md:col-span-2 whitespace-nowrap"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Enquire
            </button>
          </form>
        </motion.div>
      </section>

      {/* 4-Column Editorial Fact Strip (inspired by sumiyashshreehotels.com — real dynamic facts only) */}
      <section className="border-b border-[#E5E2D9] bg-[#EFECE3]/60">
        <div className="mx-auto grid max-w-[1360px] grid-cols-2 divide-y divide-[#D4B569]/30 px-6 md:grid-cols-4 md:divide-x md:divide-y-0 lg:px-10">
          <div className="py-7 pr-4 text-center md:px-6">
            <p className="font-serif-display text-4xl font-medium text-[#182B52] tabular-nums">
              {hotels.length}
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.1em] text-[#5A625D]">
              Represented Properties
            </p>
          </div>
          <div className="py-7 pl-4 text-center md:px-6">
            <p className="font-serif-display text-4xl font-medium text-[#182B52] tabular-nums">
              {distinctDestinations.length}
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.1em] text-[#5A625D]">
              Himalayan Destinations
            </p>
          </div>
          <div className="py-7 pr-4 text-center md:px-6">
            <p className="font-serif-display text-4xl font-medium text-[#182B52] tabular-nums">
              3
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.1em] text-[#5A625D]">
              Core Disciplines
            </p>
          </div>
          <div className="py-7 pl-4 text-center md:px-6">
            <p className="font-serif-display text-3xl font-medium text-[#182B52] lg:text-4xl">
              Request-First
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.1em] text-[#5A625D]">
              Verified Availability Desk
            </p>
          </div>
        </div>
      </section>

      {/* Editorial Split Story Section */}
      <section className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#8F763B]">
              Hotel Sales · Marketing · Representation
            </p>
            <h2 className="mt-3 font-serif-display text-4xl font-medium leading-[1.12] text-[#182B52] lg:text-5xl [text-wrap:balance]">
              {settings.tagline}
            </h2>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#5A625D]">
              {content.aboutIntro}
            </p>
            <p className="mt-5 font-serif-display text-xl italic text-[#182B52]">
              — Team C4 Hospitality
            </p>
            <div className="mt-8">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#182B52] border-b border-[#D4B569] pb-1 hover:text-[#101D3A]"
              >
                Read Our Philosophy
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[340px] overflow-hidden rounded-xl bg-[#182B52]">
              <SafeImage
                src={BRAND_IMAGES.suite}
                alt="Minimalist luxury Himalayan hotel suite overlooking misty forested hills"
                className="h-full w-full object-cover"
                fallbackTitle="C4 Hospitality Interiors"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Our Properties — Destination Filter Tabs + Floating Card Motif */}
      <section className="border-y border-[#E5E2D9] bg-white">
        <div className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-24">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#8F763B]">
              Explore Your Favourite Himalayan Getaways
            </p>
            <h2 className="mt-2 font-serif-display text-4xl font-medium text-[#182B52] lg:text-5xl">
              Our Properties
            </h2>
          </div>

          <div
            className="mt-9 flex flex-wrap items-center justify-center gap-8 border-b border-[#E5E2D9]"
            role="tablist"
            aria-label="Filter represented properties by region"
          >
            {regionTabs.map((tab) => {
              const active = activeRegion === tab.label;
              return (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveRegion(tab.label)}
                  className={`flex items-baseline gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#D4B569] text-[#182B52]'
                      : 'border-transparent text-[#5A625D] hover:text-[#182B52]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-xs font-normal text-[#8F763B] tabular-nums">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {displayedHotels.map((hotel) => (
              <article key={hotel.id} className="group flex flex-col">
                <Link
                  to={`/hotels/${hotel.slug}`}
                  className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-[#182B52]"
                >
                  <SafeImage
                    src={hotel.coverImage}
                    alt={`${hotel.name} in ${hotel.location}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    fallbackTitle={hotel.name}
                  />
                </Link>
                <div className="relative z-10 mx-4 -mt-10 flex flex-1 flex-col rounded-lg border border-[#E5E2D9] bg-[#F7F4ED] p-5 shadow-sm transition-shadow group-hover:shadow-md">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#8F763B]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {hotel.city} <span aria-hidden="true">·</span> {hotel.region}
                    </span>
                  </p>
                  <h3 className="mt-1.5 font-serif-display text-2xl font-medium text-[#182B52]">
                    <Link
                      to={`/hotels/${hotel.slug}`}
                      className="hover:underline decoration-[#D4B569] underline-offset-4"
                    >
                      {hotel.name}
                    </Link>
                  </h3>
                  <div className="mt-4 flex items-center justify-between gap-4 border-t border-[#E5E2D9] pt-3.5 text-xs font-semibold">
                    <Link
                      to={`/hotels/${hotel.slug}`}
                      className="text-[#182B52] hover:underline underline-offset-4"
                    >
                      View Details
                    </Link>
                    <Link
                      to={`/enquire?hotel=${encodeURIComponent(hotel.id)}`}
                      className="rounded-md bg-[#182B52] px-3.5 py-2 text-[#F7F4ED] transition-colors hover:bg-[#101D3A]"
                    >
                      Enquire
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              to="/hotels"
              className="inline-flex items-center gap-2 rounded-md border border-[#182B52] px-6 py-3 text-sm font-semibold text-[#182B52] transition-colors hover:bg-[#182B52] hover:text-[#F7F4ED]"
            >
              View All Represented Hotels
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Capabilities Showcase (inspired by sumiyashshreehotels.com tabbed experience showcase) */}
      <section className="bg-[#101D3A] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#D4B569]">
                {activeCapability.kicker}
              </p>
              <h2 className="mt-3 font-serif-display text-4xl font-medium leading-[1.12] text-[#F7F4ED] lg:text-5xl [text-wrap:balance]">
                {activeCapability.title}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#F7F4ED]/80">
                {activeCapability.description}
              </p>
              <ul className="mt-6 space-y-2.5 border-t border-[#F7F4ED]/15 pt-6 text-sm text-[#F7F4ED]/85">
                {activeCapability.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#D4B569]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Link
                  to={activeCapability.ctaTo}
                  className="inline-flex items-center gap-2 rounded-md bg-[#D4B569] px-6 py-3 text-sm font-semibold text-[#101D3A] transition-colors hover:bg-[#e4cd8a]"
                >
                  {activeCapability.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[340px] lg:min-h-[440px] overflow-hidden rounded-xl bg-[#182B52]">
                <SafeImage
                  key={activeCapability.id}
                  src={activeCapability.image}
                  alt={activeCapability.alt}
                  className="h-full w-full object-cover"
                  fallbackTitle={activeCapability.title}
                />
              </div>
            </div>
          </div>

          {/* Horizontal interactive tab selector strip */}
          <div
            role="tablist"
            aria-label="C4 Hospitality capabilities"
            className="mt-12 grid grid-cols-2 gap-3 border-t border-[#F7F4ED]/15 pt-6 md:grid-cols-4"
          >
            {CAPABILITY_TABS.map((tab) => {
              const active = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTabId(tab.id)}
                  className={`border-b-2 pb-3 text-left text-sm font-medium transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'border-[#D4B569] text-[#D4B569]'
                      : 'border-transparent text-[#F7F4ED]/65 hover:text-[#F7F4ED]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Discover the Eastern Himalayas (inspired by sumiyashshreehotels.com destination grid) */}
      <section className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-24">
        <div className="grid gap-6 border-b border-[#E5E2D9] pb-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#8F763B]">
              Where We Operate
            </p>
            <h2 className="mt-2 font-serif-display text-4xl font-medium text-[#182B52] lg:text-5xl [text-wrap:balance]">
              Discover the Eastern Himalayas
            </h2>
          </div>
          <div className="lg:col-span-6 lg:text-right">
            <p className="text-sm leading-relaxed text-[#5A625D] lg:ml-auto lg:max-w-md">
              From the capital hills of Gangtok to the alpine calm of Lachen and the heritage tea ridges of Darjeeling.
            </p>
            <Link
              to="/hotels"
              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#182B52] border-b border-[#D4B569] pb-0.5"
            >
              Explore All Destinations
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          {distinctDestinations.slice(0, 3).map((hotel, index) => {
            const isFeatured = index === 0;
            return (
              <Link
                key={hotel.id}
                to={`/hotels/${hotel.slug}`}
                className={`group relative overflow-hidden rounded-xl bg-[#182B52] ${
                  isFeatured
                    ? 'min-h-[340px] lg:col-span-7 lg:min-h-[440px]'
                    : 'min-h-[260px] lg:col-span-5'
                } ${index === 2 ? 'lg:col-span-12 lg:min-h-[280px]' : ''}`}
              >
                <SafeImage
                  src={hotel.coverImage}
                  alt={`${hotel.city}, ${hotel.region} — ${hotel.name}`}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  fallbackTitle={hotel.city}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#101D3A]/85 via-[#101D3A]/25 to-transparent"
                />
                <div className="relative z-10 flex h-full flex-col justify-end p-7 text-[#F7F4ED]">
                  <p className="text-xs font-medium tracking-[0.14em] text-[#D4B569]">
                    {hotel.region} <span aria-hidden="true">·</span> {hotel.country}
                  </p>
                  <h3 className="mt-1.5 font-serif-display text-3xl font-medium lg:text-4xl">
                    {hotel.city}
                  </h3>
                  <p className="mt-1 text-sm text-[#F7F4ED]/80">
                    Featuring {hotel.name}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Our Values 3-Column Section */}
      <section className="bg-[#EFECE3]/65 border-y border-[#E5E2D9]">
        <div className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-24">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#8F763B]">
              The C4 Hospitality Standard
            </p>
            <h2 className="mt-2 font-serif-display text-4xl font-medium text-[#182B52] lg:text-5xl">
              Our Values
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {VALUE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex flex-col items-center rounded-xl border border-[#D4B569]/55 bg-[#F7F4ED] px-8 py-10 text-center"
                >
                  <Icon className="h-10 w-10 text-[#8F763B]" strokeWidth={1.5} aria-hidden="true" />
                  <h3 className="mt-5 font-serif-display text-2xl font-medium text-[#182B52]">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#5A625D]">
                    {pillar.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Partner With Us */}
      <section className="bg-[#182B52] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#D4B569]">
              Partner Advantage
            </p>
            <h2 className="mt-2 font-serif-display text-4xl font-medium text-[#F7F4ED] lg:text-5xl [text-wrap:balance]">
              Why Partner With C4 Hospitality
            </h2>
          </div>

          <div className="mt-12 grid gap-10 border-t border-[#F7F4ED]/15 pt-10 md:grid-cols-3">
            {REASONS.map((item) => (
              <div key={item.num}>
                <span className="font-mono text-xs text-[#D4B569] tabular-nums">{item.num}</span>
                <h3 className="mt-3 font-serif-display text-2xl text-[#F7F4ED]">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#F7F4ED]/75">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-[#F7F4ED]/15 pt-10">
            <Link
              to="/enquire"
              className="rounded-md bg-[#D4B569] px-6 py-3 text-sm font-semibold text-[#101D3A] transition-colors hover:bg-[#e4cd8a]"
            >
              Make a Reservation Enquiry
            </Link>
            <Link
              to="/partner"
              className="rounded-md border border-[#F7F4ED]/40 px-6 py-3 text-sm font-semibold text-[#F7F4ED] transition-colors hover:border-[#D4B569] hover:text-[#D4B569]"
            >
              List Your Property With Us
            </Link>
          </div>
        </div>
      </section>

      {/* FAQs Accordion */}
      <section className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10 lg:py-24">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E5E2D9] pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#8F763B]">
              Everything You Need to Know
            </p>
            <h2 className="mt-2 font-serif-display text-4xl font-medium text-[#182B52] lg:text-5xl">
              FAQs
            </h2>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#182B52] border-b border-[#D4B569] pb-1 whitespace-nowrap"
          >
            Ask Our Desk
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="divide-y divide-[#D4B569]/35 border-b border-[#D4B569]/35">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-6 py-6 text-left transition-colors hover:text-[#101D3A]"
                >
                  <span className="font-serif-display text-xl font-medium text-[#182B52] sm:text-2xl">
                    {faq.question}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      isOpen
                        ? 'border-[#182B52] bg-[#182B52] text-[#F7F4ED]'
                        : 'border-[#D4B569]/60 text-[#182B52]'
                    }`}
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>
                {isOpen && (
                  <p className="max-w-3xl pb-6 text-sm leading-relaxed text-[#5A625D]">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Contact Strip */}
      <section className="mx-auto max-w-[1360px] px-6 pb-20 lg:px-10 lg:pb-24">
        <div className="flex flex-col justify-between gap-8 rounded-xl border border-[#E5E2D9] bg-white p-8 lg:flex-row lg:items-center lg:p-12">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#8F763B]">
              Reservation Desk
            </p>
            <h2 className="mt-2 font-serif-display text-3xl text-[#182B52] lg:text-4xl">
              {settings.supportingLine}
            </h2>
            <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#5A625D]">
              {isConfiguredContactValue(settings.phone) && (
                <span>
                  Phone:{' '}
                  {toTelHref(settings.phone) ? (
                    <a href={toTelHref(settings.phone)!} className="hover:text-[#182B52] hover:underline">
                      {settings.phone}
                    </a>
                  ) : (
                    settings.phone
                  )}
                </span>
              )}
              {isConfiguredContactValue(settings.phone) && isConfiguredContactValue(settings.email) && (
                <span aria-hidden="true">·</span>
              )}
              {isConfiguredContactValue(settings.email) && (
                <span>
                  Email:{' '}
                  <a href={`mailto:${settings.email.trim()}`} className="hover:text-[#182B52] hover:underline">
                    {settings.email}
                  </a>
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/contact"
              className="rounded-md border border-[#182B52] px-6 py-3 text-sm font-semibold text-[#182B52] hover:bg-[#182B52] hover:text-[#F7F4ED] transition-colors whitespace-nowrap"
            >
              Contact Us
            </Link>
            <Link
              to="/enquire"
              className="rounded-md bg-[#182B52] px-6 py-3 text-sm font-semibold text-[#F7F4ED] hover:bg-[#101D3A] transition-colors whitespace-nowrap"
            >
              Request Availability
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
