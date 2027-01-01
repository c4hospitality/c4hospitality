import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { BRAND_IMAGES } from '../lib/seedData';
import { HotelSearchBar } from './HotelSearchBar';
import type { Hotel, SiteSettings } from '../types/hospitality';
import { buildWhatsAppUrl } from '../utils/hospitality';

interface PublicLayoutProps {
  settings: SiteSettings;
  hotels: Hotel[];
  children: React.ReactNode;
}

const NAV_LINKS = [
  { label: 'Hotels', to: '/hotels' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Partner', to: '/partner' },
  { label: 'Contact', to: '/contact' },
];

export function PublicLayout({ settings, hotels, children }: PublicLayoutProps) {
  const { path } = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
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
      <header className="sticky top-0 z-40 border-b border-[#C6A66B]/20 bg-[#123C32]/98 backdrop-blur-sm text-[#F7F4ED]">
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-6 px-5 lg:px-8">
          <Link to="/" className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <img
              src={BRAND_IMAGES.logo}
              alt={`${settings.companyName || 'C4 Hospitality'} logo`}
              className="h-10 w-auto rounded-[2px] border border-[#C6A66B]/40 object-cover"
            />
            <span className="font-serif-display text-2xl font-medium tracking-tight text-[#F7F4ED]">
              {settings.companyName || 'C4 Hospitality'}
            </span>
          </Link>

          <div className="hidden lg:block flex-1 max-w-[340px]">
            <HotelSearchBar hotels={hotels} navigateOnSubmit compact />
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
              {NAV_LINKS.map((item) => {
                const active =
                  path === item.to ||
                  (item.to === '/hotels' && path.startsWith('/hotels/'));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b pb-0.5 ${
                      active
                        ? 'border-[#C6A66B] text-[#C6A66B]'
                        : 'border-transparent text-[#F7F4ED]/85 hover:text-[#C6A66B] hover:border-[#C6A66B]/60'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <Link
              to="/enquire"
              className="hidden sm:inline-flex items-center rounded-md bg-[#C6A66B] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#123C32] whitespace-nowrap shrink-0 transition-colors hover:bg-[#d4b880]"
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
            className="border-t border-[#F7F4ED]/15 bg-[#123C32] px-6 py-5 md:hidden"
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
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="py-3 text-base font-medium text-[#F7F4ED]/90 border-b border-[#F7F4ED]/10 hover:text-[#C6A66B]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/b2b"
                onClick={() => setMenuOpen(false)}
                className="py-3 text-base font-medium text-[#F7F4ED]/90 border-b border-[#F7F4ED]/10 hover:text-[#C6A66B]"
              >
                B2B Agent Portal
              </Link>
              <Link
                to="/enquire"
                onClick={() => setMenuOpen(false)}
                className="mt-4 inline-flex justify-center rounded-md bg-[#C6A66B] px-5 py-3 text-sm font-semibold text-[#123C32]"
              >
                Make a Reservation Enquiry
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#C6A66B]/25 bg-[#123C32] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1360px] px-6 py-16 lg:px-10">
          <div className="grid gap-10 border-b border-[#F7F4ED]/15 pb-12 md:grid-cols-12">
            <div className="md:col-span-4">
              <Link to="/" className="inline-block">
                <img
                  src={BRAND_IMAGES.logo}
                  alt={`${settings.companyName || 'C4 Hospitality'} logo`}
                  className="h-24 w-auto rounded-[2px] border border-[#C6A66B]/30 object-cover"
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
              <h3 className="font-sans text-xs font-semibold tracking-wider text-[#C6A66B]">
                Quick Links
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#F7F4ED]/80">
                <li><Link to="/" className="hover:text-[#C6A66B] transition-colors">Home</Link></li>
                <li><Link to="/about" className="hover:text-[#C6A66B] transition-colors">About Us</Link></li>
                <li><Link to="/hotels" className="hover:text-[#C6A66B] transition-colors">Our Hotels</Link></li>
                <li><Link to="/services" className="hover:text-[#C6A66B] transition-colors">Our Services</Link></li>
                <li><Link to="/partner" className="hover:text-[#C6A66B] transition-colors">Partner With Us</Link></li>
                <li><Link to="/b2b" className="hover:text-[#C6A66B] transition-colors">B2B Agent Portal</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-sans text-xs font-semibold tracking-wider text-[#C6A66B]">
                Destinations
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#F7F4ED]/80">
                {destinations.map((d) => (
                  <li key={d.city}>
                    <Link
                      to={`/hotels?q=${encodeURIComponent(d.city)}`}
                      className="hover:text-[#C6A66B] transition-colors"
                    >
                      {d.city}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/hotels" className="text-[#C6A66B] hover:underline underline-offset-4">
                    View All Hotels
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="font-sans text-xs font-semibold tracking-wider text-[#C6A66B]">
                Reservations Desk
              </h3>
              <div className="mt-4 space-y-2.5 text-sm text-[#F7F4ED]/80">
                <p>Phone: {settings.phone}</p>
                <p>Email: {settings.email}</p>
                <p>Address: {settings.officeAddress}</p>
                <p className="text-xs text-[#F7F4ED]/60">{settings.businessHours}</p>
                <div className="flex flex-wrap items-center gap-4 pt-3">
                  <Link
                    to="/enquire"
                    className="inline-flex items-center rounded-md bg-[#C6A66B] px-4 py-2 text-xs font-semibold text-[#123C32] hover:bg-[#d4b880] transition-colors"
                  >
                    Request Availability
                  </Link>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border-b border-[#C6A66B] pb-0.5 text-xs font-medium text-[#C6A66B] hover:text-[#F7F4ED]"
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
              <Link to="/privacy" className="hover:text-[#C6A66B] transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-[#C6A66B] transition-colors">Terms</Link>
              <Link to="/cancellation" className="hover:text-[#C6A66B] transition-colors">Cancellation Policy</Link>
              <Link to="/cookies" className="hover:text-[#C6A66B] transition-colors">Cookie Policy</Link>
              <Link to="/admin" className="hover:text-[#C6A66B] transition-colors">Admin ERP</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
