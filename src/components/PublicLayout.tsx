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
    <div className="min-h-screen flex flex-col bg-[#F8F7F2] text-[#252A27]">
      <header className="sticky top-0 z-40 border-b border-[#D6BD88]/20 bg-[#102A23]/98 backdrop-blur-sm text-[#F8F7F2]">
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-6 px-5 lg:px-8">
          {/* Brand zone: Official logo and single-line wordmark */}
          <Link
            to="/"
            className="flex items-center gap-3 whitespace-nowrap shrink-0"
          >
            <img
              src={BRAND_IMAGES.logo}
              alt={`${settings.companyName || 'C4 Hospitality'} logo`}
              className="h-10 w-auto rounded-[2px] border border-[#D6BD88]/40 object-cover"
            />
            <span className="font-serif-display text-2xl font-medium tracking-tight text-[#F8F7F2]">
              {settings.companyName || 'C4 Hospitality'}
            </span>
          </Link>

          {/* Center search bar (inspired by udaanhotels.com header layout) */}
          <div className="hidden lg:block flex-1 max-w-[340px]">
            <HotelSearchBar hotels={hotels} navigateOnSubmit compact />
          </div>

          {/* Right navigation + primary CTA */}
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
                        ? 'border-[#D6BD88] text-[#D6BD88]'
                        : 'border-transparent text-[#F8F7F2]/85 hover:text-[#D6BD88] hover:border-[#D6BD88]/60'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <Link
              to="/enquire"
              className="hidden sm:inline-flex items-center rounded-md bg-[#D6BD88] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#102A23] whitespace-nowrap shrink-0 transition-colors hover:bg-[#e3cfa2]"
            >
              Enquire Now
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#F8F7F2]/25 text-[#F8F7F2] md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer with embedded search bar */}
        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#F8F7F2]/15 bg-[#102A23] px-6 py-5 md:hidden"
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
                className="py-3 text-base font-medium text-[#F8F7F2] border-b border-[#F8F7F2]/10"
              >
                Home
              </Link>
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="py-3 text-base font-medium text-[#F8F7F2]/90 border-b border-[#F8F7F2]/10 hover:text-[#D6BD88]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/enquire"
                onClick={() => setMenuOpen(false)}
                className="mt-4 inline-flex justify-center rounded-md bg-[#D6BD88] px-5 py-3 text-sm font-semibold text-[#102A23]"
              >
                Make a Reservation Enquiry
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#D6BD88]/25 bg-[#102A23] text-[#F8F7F2]">
        <div className="mx-auto max-w-[1360px] px-6 py-16 lg:px-10">
          <div className="grid gap-10 border-b border-[#F8F7F2]/15 pb-12 md:grid-cols-12">
            <div className="md:col-span-4">
              <Link to="/" className="inline-block">
                <img
                  src={BRAND_IMAGES.logo}
                  alt={`${settings.companyName || 'C4 Hospitality'} logo`}
                  className="h-24 w-auto rounded-[2px] border border-[#D6BD88]/30 object-cover"
                />
              </Link>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#F8F7F2]/80">
                {settings.tagline}
              </p>
              <p className="mt-2 text-xs text-[#F8F7F2]/60">
                Hotel Sales · Marketing · Representation · Reservations
              </p>
              <p className="mt-1 text-xs text-[#F8F7F2]/60">
                Sikkim · Darjeeling · Northeast India
              </p>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-sans text-xs font-semibold tracking-wider text-[#D6BD88]">
                Quick Links
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#F8F7F2]/80">
                <li><Link to="/" className="hover:text-[#D6BD88] transition-colors">Home</Link></li>
                <li><Link to="/about" className="hover:text-[#D6BD88] transition-colors">About Us</Link></li>
                <li><Link to="/hotels" className="hover:text-[#D6BD88] transition-colors">Our Hotels</Link></li>
                <li><Link to="/services" className="hover:text-[#D6BD88] transition-colors">Our Services</Link></li>
                <li><Link to="/partner" className="hover:text-[#D6BD88] transition-colors">Partner With Us</Link></li>
                <li><Link to="/enquire" className="hover:text-[#D6BD88] transition-colors">Reservation Enquiry</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-sans text-xs font-semibold tracking-wider text-[#D6BD88]">
                Destinations
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#F8F7F2]/80">
                {destinations.map((d) => (
                  <li key={d.city}>
                    <Link
                      to={`/hotels?q=${encodeURIComponent(d.city)}`}
                      className="hover:text-[#D6BD88] transition-colors"
                    >
                      {d.city}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/hotels" className="text-[#D6BD88] hover:underline underline-offset-4">
                    View All Hotels
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="font-sans text-xs font-semibold tracking-wider text-[#D6BD88]">
                Reservations Desk
              </h3>
              <div className="mt-4 space-y-2.5 text-sm text-[#F8F7F2]/80">
                <p>Phone: {settings.phone}</p>
                <p>Email: {settings.email}</p>
                <p>Address: {settings.officeAddress}</p>
                <p className="text-xs text-[#F8F7F2]/60">{settings.businessHours}</p>
                <div className="flex flex-wrap items-center gap-4 pt-3">
                  <Link
                    to="/enquire"
                    className="inline-flex items-center rounded-md bg-[#D6BD88] px-4 py-2 text-xs font-semibold text-[#102A23] hover:bg-[#e3cfa2] transition-colors"
                  >
                    Request Availability
                  </Link>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border-b border-[#D6BD88] pb-0.5 text-xs font-medium text-[#D6BD88] hover:text-[#F8F7F2]"
                    >
                      WhatsApp Desk
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 pt-8 text-xs text-[#F8F7F2]/60 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} {settings.companyName}. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-6">
              <Link to="/privacy" className="hover:text-[#D6BD88] transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-[#D6BD88] transition-colors">Terms &amp; Conditions</Link>
              <Link to="/contact" className="hover:text-[#D6BD88] transition-colors">Contact Us</Link>
              <Link to="/admin" className="hover:text-[#D6BD88] transition-colors">Staff Portal</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
