import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { BRAND_IMAGES } from '../lib/seedData';
import { HotelSearchBar } from './HotelSearchBar';
import { WhatsAppChatWidget } from './WhatsAppChatWidget';
import type { Hotel, SiteSettings } from '../types/hospitality';
import { buildWhatsAppUrl, isConfiguredContactValue, toTelHref } from '../utils/hospitality';

interface PublicLayoutProps {
  settings: SiteSettings;
  hotels: Hotel[];
  children: React.ReactNode;
}

const NAV_LINKS = [
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Partner', to: '/partner' },
  { label: 'Contact', to: '/contact' },
];

export function PublicLayout({ settings, hotels, children }: PublicLayoutProps) {
  const { path } = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hotelsOpen, setHotelsOpen] = useState(false);
  const [mobileHotelsOpen, setMobileHotelsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const hotelsActive = path === '/hotels' || path.startsWith('/hotels/');

  useEffect(() => {
    setHotelsOpen(false);
    setMenuOpen(false);
  }, [path]);

  useEffect(() => {
    if (!hotelsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setHotelsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHotelsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [hotelsOpen]);

  const activeHotels = [...hotels]
    .filter((h) => h.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello C4 Hospitality, I would like to enquire about a hotel reservation.',
  );

  const destinations = Array.from(
    new Map(
      hotels
        .filter((h) => h.city)
        .map((h) => [h.city, { city: h.city, region: h.region }]),
    ).values(),
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4ED] text-[#202622]">
      <header className="sticky top-0 z-40 border-b border-[#D4B569]/20 bg-[#101D3A]/98 backdrop-blur-sm text-[#F7F4ED]">
        <div className="mx-auto flex h-[82px] max-w-[1360px] items-center justify-between gap-6 px-5 lg:px-8">
          <Link to="/" className="group flex items-center gap-3.5 whitespace-nowrap shrink-0">
            <img
              src={BRAND_IMAGES.logo}
              alt={`${settings.companyName || 'C4 Hospitality'} logo`}
              className="h-16 w-16 shrink-0 object-contain drop-shadow-[0_2px_10px_rgba(212,181,105,0.28)] transition-all duration-300 group-hover:scale-105 group-hover:drop-shadow-[0_4px_16px_rgba(212,181,105,0.45)]"
            />
            <span className="flex flex-col leading-none">
              <span className="font-serif-display text-[26px] font-semibold tracking-tight text-[#F7F4ED] transition-colors group-hover:text-[#D4B569]">
                {settings.companyName || 'C4 Hospitality'}
              </span>
              <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-[#D4B569]/90">
                Hotels &amp; Reservations
              </span>
            </span>
          </Link>

          <div className="hidden lg:block flex-1 max-w-[340px]">
            <HotelSearchBar hotels={hotels} navigateOnSubmit compact />
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
              <div
                ref={dropdownRef}
                className="relative"
                onMouseEnter={() => setHotelsOpen(true)}
                onMouseLeave={() => setHotelsOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setHotelsOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={hotelsOpen}
                  className={`inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b pb-0.5 ${
                    hotelsActive || hotelsOpen
                      ? 'border-[#D4B569] text-[#D4B569]'
                      : 'border-transparent text-[#F7F4ED]/85 hover:text-[#D4B569] hover:border-[#D4B569]/60'
                  }`}
                >
                  <span>Hotels</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      hotelsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {hotelsOpen && (
                  <div className="absolute left-0 top-full pt-3 z-50 w-72">
                    <div
                      role="menu"
                      aria-label="Our Hotels"
                      className="overflow-hidden rounded-md border border-[#D4B569]/35 bg-[#101D3A] shadow-2xl"
                    >
                      <div className="divide-y divide-[#F7F4ED]/10">
                        {activeHotels.map((hotel) => {
                          const detailPath = `/hotels/${hotel.slug}`;
                          const isCurrent = path === detailPath;
                          return (
                            <Link
                              key={hotel.id}
                              to={detailPath}
                              role="menuitem"
                              onClick={() => setHotelsOpen(false)}
                              className={`block px-4 py-3 transition-colors hover:bg-[#182B52] ${
                                isCurrent ? 'bg-[#182B52]/80' : ''
                              }`}
                            >
                              <p
                                className={`font-serif-display text-lg font-medium leading-tight ${
                                  isCurrent ? 'text-[#D4B569]' : 'text-[#F7F4ED]'
                                }`}
                              >
                                {hotel.name}
                              </p>
                              {(hotel.city || hotel.region) && (
                                <p className="mt-0.5 text-[11px] text-[#F7F4ED]/70">
                                  {[hotel.city, hotel.region].filter(Boolean).join(', ')}
                                </p>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                      <Link
                        to="/hotels"
                        role="menuitem"
                        onClick={() => setHotelsOpen(false)}
                        className="block border-t border-[#D4B569]/25 bg-[#182B52]/60 px-4 py-2.5 text-xs font-semibold tracking-wide text-[#D4B569] transition-colors hover:bg-[#182B52] hover:text-[#F7F4ED]"
                      >
                        View All Hotels →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {NAV_LINKS.map((item) => {
                const active = path === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b pb-0.5 ${
                      active
                        ? 'border-[#D4B569] text-[#D4B569]'
                        : 'border-transparent text-[#F7F4ED]/85 hover:text-[#D4B569] hover:border-[#D4B569]/60'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <Link
              to="/enquire"
              className="hidden sm:inline-flex items-center rounded-md bg-[#D4B569] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#101D3A] whitespace-nowrap shrink-0 transition-colors hover:bg-[#e0c67e]"
            >
              Enquire Now
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#F7F4ED]/25 text-[#F7F4ED] md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#F7F4ED]/15 bg-[#101D3A] px-6 py-5 md:hidden"
          >
            <div className="mb-4">
              <HotelSearchBar
                hotels={hotels}
                navigateOnSubmit
                onQueryChange={() => {}}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="py-3 text-base font-medium text-[#F7F4ED] border-b border-[#F7F4ED]/10"
              >
                Home
              </Link>
              <div className="border-b border-[#F7F4ED]/10">
                <button
                  type="button"
                  onClick={() => setMobileHotelsOpen((prev) => !prev)}
                  aria-expanded={mobileHotelsOpen}
                  className="flex w-full items-center justify-between py-3 text-base font-medium text-[#F7F4ED]/90 hover:text-[#D4B569]"
                >
                  <span>Hotels</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#D4B569] transition-transform duration-200 ${
                      mobileHotelsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {mobileHotelsOpen && (
                  <div className="mb-3 ml-2 space-y-1 border-l border-[#D4B569]/30 pl-4">
                    {activeHotels.map((hotel) => (
                      <Link
                        key={hotel.id}
                        to={`/hotels/${hotel.slug}`}
                        onClick={() => {
                          setMobileHotelsOpen(false);
                          setMenuOpen(false);
                        }}
                        className="block py-2 text-sm text-[#F7F4ED]/85 hover:text-[#D4B569]"
                      >
                        <span className="font-medium">{hotel.name}</span>
                        {(hotel.city || hotel.region) && (
                          <span className="ml-2 text-xs text-[#F7F4ED]/60">
                            {[hotel.city, hotel.region].filter(Boolean).join(', ')}
                          </span>
                        )}
                      </Link>
                    ))}
                    <Link
                      to="/hotels"
                      onClick={() => {
                        setMobileHotelsOpen(false);
                        setMenuOpen(false);
                      }}
                      className="block py-2 text-xs font-semibold text-[#D4B569] hover:text-[#F7F4ED]"
                    >
                      View All Hotels →
                    </Link>
                  </div>
                )}
              </div>
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="py-3 text-base font-medium text-[#F7F4ED]/90 border-b border-[#F7F4ED]/10 hover:text-[#D4B569]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/b2b"
                onClick={() => setMenuOpen(false)}
                className="py-3 text-base font-medium text-[#F7F4ED]/90 border-b border-[#F7F4ED]/10 hover:text-[#D4B569]"
              >
                B2B Agent Portal
              </Link>
              <Link
                to="/enquire"
                onClick={() => setMenuOpen(false)}
                className="mt-4 inline-flex justify-center rounded-md bg-[#D4B569] px-5 py-3 text-sm font-semibold text-[#101D3A]"
              >
                Make a Reservation Enquiry
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#D4B569]/25 bg-[#101D3A] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1360px] px-6 py-16 lg:px-10">
          <div className="grid gap-10 border-b border-[#F7F4ED]/15 pb-12 md:grid-cols-12">
            <div className="md:col-span-4">
              <Link to="/" className="group inline-block">
                <img
                  src={BRAND_IMAGES.logo}
                  alt={`${settings.companyName || 'C4 Hospitality'} logo`}
                  className="h-32 w-32 object-contain drop-shadow-[0_6px_22px_rgba(212,181,105,0.25)] transition-all duration-300 group-hover:scale-[1.03] group-hover:drop-shadow-[0_8px_28px_rgba(212,181,105,0.4)]"
                />
              </Link>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#F7F4ED]/80">
                {settings.tagline}
              </p>
              <p className="mt-2 text-xs text-[#F7F4ED]/65">
                Strategic Hotel Sales, Marketing &amp; Reservation Management
              </p>
              <p className="mt-1 text-xs text-[#F7F4ED]/60">
                Sikkim · Darjeeling · Northeast India
              </p>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-sans text-xs font-semibold tracking-wider text-[#D4B569]">
                Quick Links
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#F7F4ED]/80">
                <li><Link to="/" className="hover:text-[#D4B569] transition-colors">Home</Link></li>
                <li><Link to="/about" className="hover:text-[#D4B569] transition-colors">About Us</Link></li>
                <li><Link to="/hotels" className="hover:text-[#D4B569] transition-colors">Our Hotels</Link></li>
                <li><Link to="/services" className="hover:text-[#D4B569] transition-colors">Our Services</Link></li>
                <li><Link to="/partner" className="hover:text-[#D4B569] transition-colors">Partner With Us</Link></li>
                <li><Link to="/b2b" className="hover:text-[#D4B569] transition-colors">B2B Agent Portal</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-sans text-xs font-semibold tracking-wider text-[#D4B569]">
                Destinations
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#F7F4ED]/80">
                {destinations.map((d) => (
                  <li key={d.city}>
                    <Link
                      to={`/hotels?q=${encodeURIComponent(d.city)}`}
                      className="hover:text-[#D4B569] transition-colors"
                    >
                      {d.city}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/hotels" className="text-[#D4B569] hover:underline underline-offset-4">
                    View All Hotels
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="font-sans text-xs font-semibold tracking-wider text-[#D4B569]">
                Reservations Desk
              </h3>
              <div className="mt-4 space-y-2.5 text-sm text-[#F7F4ED]/80">
                {isConfiguredContactValue(settings.phone) && (
                  <p>
                    Phone:{' '}
                    {toTelHref(settings.phone) ? (
                      <a href={toTelHref(settings.phone)!} className="hover:text-[#D4B569] transition-colors">
                        {settings.phone}
                      </a>
                    ) : (
                      settings.phone
                    )}
                  </p>
                )}
                {isConfiguredContactValue(settings.email) && (
                  <p>
                    Email:{' '}
                    <a href={`mailto:${settings.email.trim()}`} className="hover:text-[#D4B569] transition-colors">
                      {settings.email}
                    </a>
                  </p>
                )}
                {isConfiguredContactValue(settings.officeAddress) && (
                  <p className="whitespace-pre-line">Address: {settings.officeAddress}</p>
                )}
                {isConfiguredContactValue(settings.businessHours) && (
                  <p className="text-xs text-[#F7F4ED]/60">{settings.businessHours}</p>
                )}
                {(settings.instagramUrl || settings.facebookUrl || settings.linkedinUrl) && (
                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#D4B569]">
                    {settings.instagramUrl && (
                      <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#F7F4ED]">
                        Instagram
                      </a>
                    )}
                    {settings.facebookUrl && (
                      <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#F7F4ED]">
                        Facebook
                      </a>
                    )}
                    {settings.linkedinUrl && (
                      <a href={settings.linkedinUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#F7F4ED]">
                        LinkedIn
                      </a>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-4 pt-3">
                  <Link
                    to="/enquire"
                    className="inline-flex items-center rounded-md bg-[#D4B569] px-4 py-2 text-xs font-semibold text-[#101D3A] hover:bg-[#e0c67e] transition-colors"
                  >
                    Request Availability
                  </Link>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border-b border-[#D4B569] pb-0.5 text-xs font-medium text-[#D4B569] hover:text-[#F7F4ED]"
                    >
                      WhatsApp Desk
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 pt-8 text-xs text-[#F7F4ED]/65 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} {settings.companyName}. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/privacy" className="hover:text-[#D4B569] transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-[#D4B569] transition-colors">Terms</Link>
              <Link to="/cancellation" className="hover:text-[#D4B569] transition-colors">Cancellation Policy</Link>
              <Link to="/cookies" className="hover:text-[#D4B569] transition-colors">Cookie Policy</Link>
              <Link to="/admin" className="hover:text-[#D4B569] transition-colors">Admin ERP</Link>
            </div>
          </div>
        </div>
      </footer>

      <WhatsAppChatWidget settings={settings} />
    </div>
  );
}
