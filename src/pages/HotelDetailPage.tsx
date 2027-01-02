import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Expand,
  ExternalLink,
  MapPin,
  X,
} from 'lucide-react';
import { Link, updateDocumentSeo } from '../lib/router';
import { fetchPublicRoomCategories } from '../lib/db';
import { SafeImage } from '../components/SafeImage';
import { buildWhatsAppUrl, isSafeHttpUrl } from '../utils/hospitality';
import { trackEvent } from '../lib/analytics';
import type { Hotel, RoomCategory, SiteSettings } from '../types/hospitality';

function isPlaceholderImagePath(url: string | undefined): boolean {
  if (!url) return true;
  return url.startsWith('/src/assets/images/');
}

export function HotelDetailPage({ hotel, settings }: { hotel: Hotel | null; settings?: SiteSettings }) {
  const [activeImage, setActiveImage] = useState(0);
  const [rooms, setRooms] = useState<RoomCategory[]>([]);
  const [lightboxItems, setLightboxItems] = useState<{ src: string; caption: string }[] | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    setActiveImage(0);
    setLightboxItems(null);
    if (!hotel) return;
    const baseDomain = (import.meta.env.VITE_APP_DOMAIN as string | undefined) || window.location.origin;
    const cleanBase = baseDomain.replace(/\/$/, '');
    updateDocumentSeo({
      title: `${hotel.name} – ${hotel.location} | C4 Hospitality`,
      description:
        hotel.shortDescription ||
        `Reservation enquiry and property overview for ${hotel.name}, ${hotel.location}, represented by C4 Hospitality.`,
      path: `/hotels/${hotel.slug}`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Hotel',
            name: hotel.name,
            url: `${cleanBase}/hotels/${hotel.slug}`,
            address: {
              '@type': 'PostalAddress',
              addressLocality: hotel.city,
              addressRegion: hotel.region,
              addressCountry: hotel.country,
            },
            description: hotel.description || hotel.shortDescription,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanBase}/` },
              { '@type': 'ListItem', position: 2, name: 'Our Hotels', item: `${cleanBase}/hotels` },
              { '@type': 'ListItem', position: 3, name: hotel.name, item: `${cleanBase}/hotels/${hotel.slug}` },
            ],
          },
        ],
      },
    });
    trackEvent('hotel_view', { hotel_slug: hotel.slug, hotel_name: hotel.name });
    fetchPublicRoomCategories(hotel.id).then(setRooms).catch(() => setRooms([]));
  }, [hotel]);

  const stepLightbox = useCallback((delta: number) => {
    setLightboxIndex((prev) => {
      if (!lightboxItems || lightboxItems.length === 0) return 0;
      return (prev + delta + lightboxItems.length) % lightboxItems.length;
    });
  }, [lightboxItems]);

  useEffect(() => {
    if (!lightboxItems) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItems(null);
      if (e.key === 'ArrowRight') stepLightbox(1);
      if (e.key === 'ArrowLeft') stepLightbox(-1);
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxItems, stepLightbox]);

  if (!hotel) {
    return (
      <div className="mx-auto max-w-[1280px] px-6 py-24 lg:px-10 text-center">
        <h1 className="font-serif-display text-4xl text-[#182B52]">Property Not Found</h1>
        <p className="mt-3 text-sm text-[#5A625D]">
          The hotel you are looking for is not currently listed in our active portfolio.
        </p>
        <Link
          to="/hotels"
          className="mt-6 inline-block bg-[#182B52] px-6 py-3 text-sm font-semibold text-[#F7F4ED]"
        >
          Back to Our Hotels
        </Link>
      </div>
    );
  }

  const gallery =
    hotel.gallery && hotel.gallery.length > 0
      ? hotel.gallery
      : hotel.coverImage
        ? [hotel.coverImage]
        : [];
  const mainImg = gallery[activeImage] || hotel.coverImage;
  const hasOnlyPlaceholders =
    gallery.length > 0 && gallery.every((src) => isPlaceholderImagePath(src));

  const safeMapUrl = isSafeHttpUrl(hotel.mapEmbedUrl) ? hotel.mapEmbedUrl : null;
  const mapQuery = hotel.mapQuery || `${hotel.name}, ${hotel.location}`;
  const embeddedMapUrl =
    safeMapUrl ||
    `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  const mapsSearchHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

  const waHref = settings?.whatsappNumber
    ? buildWhatsAppUrl(
        settings.whatsappNumber,
        `Hello C4 Hospitality, I would like to enquire about availability and rates for ${hotel.name}, ${hotel.location}.`,
      )
    : null;

  const openHotelLightbox = (index: number) => {
    setLightboxItems(
      gallery.map((src, i) => ({
        src,
        caption: `${hotel.name} — Photo ${i + 1} of ${gallery.length}`,
      })),
    );
    setLightboxIndex(index);
  };

  const openRoomLightbox = (room: RoomCategory, index: number) => {
    const imgs = room.images || [];
    if (imgs.length === 0) return;
    setLightboxItems(
      imgs.map((src, i) => ({
        src,
        caption: `${hotel.name} · ${room.name} (${i + 1}/${imgs.length})`,
      })),
    );
    setLightboxIndex(index);
  };

  const stepMain = (delta: number) => {
    if (gallery.length <= 1) return;
    setActiveImage((prev) => (prev + delta + gallery.length) % gallery.length);
  };

  return (
    <div>
      <section className="border-b border-[#E5E2D9] bg-white">
        <div className="mx-auto max-w-[1280px] px-6 py-10 lg:px-10">
          <Link
            to="/hotels"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#5A625D] hover:text-[#182B52]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Our Hotels
          </Link>

          <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs text-[#5A625D]">
                {hotel.city} <span aria-hidden="true">·</span> {hotel.region} <span aria-hidden="true">·</span> {hotel.country}
              </p>
              <h1 className="mt-2 font-serif-display text-5xl font-medium text-[#182B52] lg:text-6xl">
                {hotel.name}
              </h1>
            </div>
            <Link
              to={`/enquire?hotel=${encodeURIComponent(hotel.id)}`}
              className="inline-flex items-center justify-center bg-[#182B52] px-7 py-3.5 text-sm font-semibold text-[#F7F4ED] hover:bg-[#101D3A] whitespace-nowrap shrink-0"
            >
              Make a Reservation Enquiry
            </Link>
          </div>

          {/* Interactive Photo Gallery */}
          <div className="mt-10">
            <div className="relative group aspect-[16/9] max-h-[540px] w-full overflow-hidden bg-[#101D3A]">
              <button
                type="button"
                onClick={() => openHotelLightbox(activeImage)}
                aria-label={`Open ${hotel.name} photo ${activeImage + 1} in fullscreen`}
                className="block h-full w-full cursor-zoom-in"
              >
                <SafeImage
                  src={mainImg}
                  alt={`${hotel.name} photo ${activeImage + 1}`}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
                  fallbackTitle={hotel.name}
                  expandable={false}
                />
              </button>

              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepMain(-1)}
                    aria-label="Previous photo"
                    className="absolute left-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#101D3A]/85 text-[#F7F4ED] border border-[#D4B569]/40 transition-colors hover:bg-[#101D3A]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepMain(1)}
                    aria-label="Next photo"
                    className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#101D3A]/85 text-[#F7F4ED] border border-[#D4B569]/40 transition-colors hover:bg-[#101D3A]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                <span className="rounded-md bg-[#101D3A]/90 px-3 py-1.5 text-xs font-medium text-[#F7F4ED] tabular-nums border border-[#D4B569]/30">
                  {activeImage + 1} / {Math.max(1, gallery.length)}
                </span>
                <button
                  type="button"
                  onClick={() => openHotelLightbox(activeImage)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#101D3A]/90 px-3 py-1.5 text-xs font-semibold text-[#D4B569] border border-[#D4B569]/40 hover:bg-[#101D3A]"
                >
                  <Expand className="h-3.5 w-3.5" />
                  View All Photos
                </button>
              </div>
            </div>

            {gallery.length > 1 && (
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-2">
                {gallery.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    aria-label={`Select photo ${idx + 1} of ${hotel.name}`}
                    className={`relative h-20 w-28 shrink-0 overflow-hidden bg-[#182B52] border-2 transition-all ${
                      activeImage === idx
                        ? 'border-[#D4B569] opacity-100'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={img}
                      alt={`${hotel.name} thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                      fallbackTitle={hotel.name}
                      expandable={false}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {hasOnlyPlaceholders && (
            <p className="mt-3 text-xs text-[#5A625D]">
              Representative imagery shown. Official property photographs can be uploaded from the C4 Hospitality admin panel.
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-12">
            <div>
              <h2 className="font-serif-display text-3xl text-[#182B52]">Property Overview</h2>
              <p className="mt-4 text-base leading-relaxed text-[#5A625D]">
                {hotel.description || hotel.shortDescription}
              </p>
            </div>

            <div className="border-t border-[#E5E2D9] pt-10">
              <h2 className="font-serif-display text-3xl text-[#182B52]">Room Categories</h2>
              {rooms.length === 0 ? (
                <p className="mt-4 text-sm leading-relaxed text-[#5A625D]">
                  Verified room categories, capacities, and room photographs for {hotel.name} have not been published yet. Please submit a reservation enquiry and our team will share current room options and availability.
                </p>
              ) : (
                <div className="mt-6 divide-y divide-[#E5E2D9] border-y border-[#E5E2D9]">
                  {rooms.map((room) => (
                    <div key={room.id} className="grid gap-6 py-6 sm:grid-cols-12">
                      {room.images && room.images[0] && (
                        <button
                          type="button"
                          onClick={() => openRoomLightbox(room, 0)}
                          className="sm:col-span-4 aspect-[4/3] overflow-hidden bg-[#182B52] relative group cursor-zoom-in text-left"
                        >
                          <SafeImage
                            src={room.images[0]}
                            alt={room.name}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            fallbackTitle={room.name}
                            expandable={false}
                          />
                          {room.images.length > 1 && (
                            <span className="absolute bottom-2 right-2 rounded bg-[#101D3A]/85 px-2 py-0.5 text-[10px] font-medium text-[#F7F4ED]">
                              +{room.images.length - 1} photos
                            </span>
                          )}
                        </button>
                      )}
                      <div className={room.images && room.images[0] ? 'sm:col-span-8 flex flex-col justify-between' : 'sm:col-span-12'}>
                        <div>
                          <h3 className="font-serif-display text-2xl text-[#182B52]">{room.name}</h3>
                          <p className="mt-1 text-xs text-[#5A625D] tabular-nums">
                            Max Occupancy: {room.maxOccupancy} <span aria-hidden="true">·</span> Adults: {room.adultCapacity} <span aria-hidden="true">·</span> Children: {room.childCapacity}
                            {room.extraBedAvailable ? ' · Extra bed available' : ''}
                          </p>
                          {room.description && (
                            <p className="mt-3 text-sm leading-relaxed text-[#5A625D]">{room.description}</p>
                          )}
                          {room.amenities && room.amenities.length > 0 && (
                            <p className="mt-3 text-xs text-[#202622]">
                              Facilities: {room.amenities.join(' · ')}
                            </p>
                          )}
                        </div>
                        <div className="mt-4">
                          <Link
                            to={`/enquire?hotel=${encodeURIComponent(hotel.id)}&room=${encodeURIComponent(room.name)}`}
                            className="inline-flex items-center border-b border-[#182B52] pb-0.5 text-xs font-semibold text-[#182B52] hover:text-[#101D3A]"
                          >
                            Enquire for {room.name} →
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#E5E2D9] pt-10">
              <h2 className="font-serif-display text-3xl text-[#182B52]">Hotel Amenities &amp; Meal Plans</h2>
              <div className="mt-5 grid gap-8 sm:grid-cols-2">
                <div>
                  <h3 className="font-sans text-xs font-semibold tracking-wider text-[#5A625D]">
                    Amenities
                  </h3>
                  {hotel.amenities && hotel.amenities.length > 0 ? (
                    <ul className="mt-3 space-y-2 text-sm text-[#202622]">
                      {hotel.amenities.map((item) => (
                        <li key={item} className="border-b border-[#E5E2D9]/60 pb-2">
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-[#5A625D]">
                      Official amenities list to be updated from the admin panel.
                    </p>
                  )}
                </div>
                <div>
                  <h3 className="font-sans text-xs font-semibold tracking-wider text-[#5A625D]">
                    Meal Plans
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-[#202622]">
                    {(hotel.mealPlans && hotel.mealPlans.length > 0
                      ? hotel.mealPlans
                      : ['EP', 'CP', 'MAP', 'AP']
                    ).map((plan) => (
                      <li key={plan} className="border-b border-[#E5E2D9]/60 pb-2">
                        {plan}
                        {plan === 'EP' ? ' — Room Only' : ''}
                        {plan === 'CP' ? ' — Room with Breakfast' : ''}
                        {plan === 'MAP' ? ' — Breakfast & Dinner' : ''}
                        {plan === 'AP' ? ' — All Meals' : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E5E2D9] pt-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif-display text-3xl text-[#182B52]">Location &amp; Map</h2>
                <a
                  href={mapsSearchHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-[#182B52] px-3.5 py-2 text-xs font-semibold text-[#182B52] hover:bg-[#182B52] hover:text-[#F7F4ED]"
                >
                  Open in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#5A625D]">
                <MapPin className="h-4 w-4 shrink-0 text-[#182B52]" />
                {hotel.location}
              </p>
              <div className="mt-4 overflow-hidden border border-[#E5E2D9] bg-[#F7F4ED]">
                <iframe
                  title={`Map of ${hotel.name}`}
                  src={embeddedMapUrl}
                  className="h-80 w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-24 border border-[#E5E2D9] bg-white p-7">
              <h2 className="font-serif-display text-2xl text-[#182B52]">Stay Information</h2>
              <dl className="mt-5 space-y-4 border-t border-[#E5E2D9] pt-5 text-sm">
                <div>
                  <dt className="text-xs text-[#5A625D]">Check-in</dt>
                  <dd className="mt-1 font-medium text-[#202622]">
                    {hotel.checkInTime || 'To be confirmed by reservation desk'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A625D]">Check-out</dt>
                  <dd className="mt-1 font-medium text-[#202622]">
                    {hotel.checkOutTime || 'To be confirmed by reservation desk'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A625D]">Location</dt>
                  <dd className="mt-1 font-medium text-[#202622]">{hotel.location}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A625D]">Tariff &amp; Availability</dt>
                  <dd className="mt-1 text-[#5A625D]">
                    Shared upon request based on travel dates, room category, and meal plan.
                  </dd>
                </div>
              </dl>

              <Link
                to={`/enquire?hotel=${encodeURIComponent(hotel.id)}`}
                className="mt-7 block w-full bg-[#182B52] px-5 py-3.5 text-center text-sm font-semibold text-[#F7F4ED] hover:bg-[#101D3A]"
              >
                Request Reservation Quote
              </Link>
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_click', { hotel_slug: hotel.slug, source: 'hotel_detail' })}
                  className="mt-3 block w-full border border-[#182B52] px-5 py-3 text-center text-sm font-semibold text-[#182B52] hover:bg-[#182B52] hover:text-[#F7F4ED]"
                >
                  Enquire on WhatsApp
                </a>
              )}
              {(settings?.bookingPolicySummary || settings?.cancellationPolicySummary) && (
                <div className="mt-6 border-t border-[#E5E2D9] pt-5 space-y-3 text-xs leading-relaxed text-[#5A625D]">
                  {settings.bookingPolicySummary && (
                    <p>
                      <strong className="text-[#202622]">Booking Policy:</strong> {settings.bookingPolicySummary}
                    </p>
                  )}
                  {settings.cancellationPolicySummary && (
                    <p>
                      <strong className="text-[#202622]">Cancellation:</strong> {settings.cancellationPolicySummary}
                    </p>
                  )}
                </div>
              )}
              <p className="mt-3 text-center text-xs text-[#5A625D]">
                Enquiries are not automatic bookings. Our team confirms availability directly.
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* Fullscreen Lightbox Modal */}
      {lightboxItems && lightboxItems[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${hotel.name} photo viewer`}
          className="fixed inset-0 z-[100] flex flex-col bg-[#0b1f1a]/95 text-[#F7F4ED] backdrop-blur-sm"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#F7F4ED]/10">
            <p className="text-xs font-medium tracking-wide text-[#D4B569] tabular-nums">
              {lightboxItems[lightboxIndex].caption}
            </p>
            <button
              type="button"
              onClick={() => setLightboxItems(null)}
              aria-label="Close photo viewer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#F7F4ED]/25 text-[#F7F4ED] hover:bg-[#182B52]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center p-4 min-h-0">
            {lightboxItems.length > 1 && (
              <button
                type="button"
                onClick={() => stepLightbox(-1)}
                aria-label="Previous photo"
                className="absolute left-4 z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#101D3A]/90 border border-[#D4B569]/40 text-[#F7F4ED] hover:bg-[#182B52]"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}
            <SafeImage
              src={lightboxItems[lightboxIndex].src}
              alt={lightboxItems[lightboxIndex].caption}
              className="max-h-full max-w-full object-contain"
              fallbackTitle={hotel.name}
              expandable={false}
            />
            {lightboxItems.length > 1 && (
              <button
                type="button"
                onClick={() => stepLightbox(1)}
                aria-label="Next photo"
                className="absolute right-4 z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#101D3A]/90 border border-[#D4B569]/40 text-[#F7F4ED] hover:bg-[#182B52]"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {lightboxItems.length > 1 && (
            <div className="flex gap-2 overflow-x-auto px-5 py-3 border-t border-[#F7F4ED]/10 justify-start sm:justify-center">
              {lightboxItems.map((item, idx) => (
                <button
                  key={`${item.src}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Jump to photo ${idx + 1}`}
                  className={`h-14 w-20 shrink-0 overflow-hidden border-2 transition-opacity ${
                    idx === lightboxIndex ? 'border-[#D4B569] opacity-100' : 'border-transparent opacity-55 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={item.src}
                    alt={item.caption}
                    className="h-full w-full object-cover"
                    fallbackTitle={hotel.name}
                    expandable={false}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
