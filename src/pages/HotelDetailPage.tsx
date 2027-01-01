import React, { useEffect, useState } from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Link, updateDocumentSeo } from '../lib/router';
import { fetchPublicRoomCategories } from '../lib/db';
import { SafeImage } from '../components/SafeImage';
import { isSafeHttpUrl } from '../utils/hospitality';
import type { Hotel, RoomCategory } from '../types/hospitality';

export function HotelDetailPage({ hotel }: { hotel: Hotel | null }) {
  const [activeImage, setActiveImage] = useState(0);
  const [rooms, setRooms] = useState<RoomCategory[]>([]);

  useEffect(() => {
    setActiveImage(0);
    if (!hotel) return;
    updateDocumentSeo({
      title: `${hotel.name} – ${hotel.location} | C4 Hospitality`,
      description:
        hotel.shortDescription ||
        `Reservation enquiry and property overview for ${hotel.name}, ${hotel.location}, represented by C4 Hospitality.`,
      path: `/hotels/${hotel.slug}`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Hotel',
        name: hotel.name,
        address: {
          '@type': 'PostalAddress',
          addressLocality: hotel.city,
          addressRegion: hotel.region,
          addressCountry: hotel.country,
        },
        description: hotel.description || hotel.shortDescription,
      },
    });
    fetchPublicRoomCategories(hotel.id).then(setRooms).catch(() => setRooms([]));
  }, [hotel]);

  if (!hotel) {
    return (
      <div className="mx-auto max-w-[1280px] px-6 py-24 lg:px-10 text-center">
        <h1 className="font-serif-display text-4xl text-[#173D32]">Property Not Found</h1>
        <p className="mt-3 text-sm text-[#5A625D]">
          The hotel you are looking for is not currently listed in our active portfolio.
        </p>
        <Link
          to="/hotels"
          className="mt-6 inline-block bg-[#173D32] px-6 py-3 text-sm font-semibold text-[#F8F7F2]"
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
  const safeMapUrl = isSafeHttpUrl(hotel.mapEmbedUrl) ? hotel.mapEmbedUrl : null;
  const mapsSearchHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    hotel.mapQuery || hotel.location,
  )}`;

  return (
    <div>
      <section className="border-b border-[#E5E2D9] bg-white">
        <div className="mx-auto max-w-[1280px] px-6 py-10 lg:px-10">
          <Link
            to="/hotels"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#5A625D] hover:text-[#173D32]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Our Hotels
          </Link>

          <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs text-[#5A625D]">
                {hotel.city} <span aria-hidden="true">·</span> {hotel.region} <span aria-hidden="true">·</span> {hotel.country}
              </p>
              <h1 className="mt-2 font-serif-display text-5xl font-medium text-[#173D32] lg:text-6xl">
                {hotel.name}
              </h1>
            </div>
            <Link
              to={`/enquire?hotel=${encodeURIComponent(hotel.id)}`}
              className="inline-flex items-center justify-center bg-[#173D32] px-7 py-3.5 text-sm font-semibold text-[#F8F7F2] hover:bg-[#102A23] whitespace-nowrap shrink-0"
            >
              Make a Reservation Enquiry
            </Link>
          </div>

          {/* Photo gallery */}
          <div className="mt-10 grid gap-4 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-9 aspect-[16/9] lg:aspect-auto lg:h-[520px] overflow-hidden bg-[#173D32]">
              <SafeImage
                src={mainImg}
                alt={`${hotel.name} photo ${activeImage + 1}`}
                className="h-full w-full object-cover"
                fallbackTitle={hotel.name}
              />
            </div>
            <div className="grid grid-cols-3 gap-3 lg:col-span-3 lg:grid-cols-1 lg:grid-rows-3 lg:h-[520px]">
              {gallery.slice(0, 3).map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  aria-label={`View photo ${idx + 1} of ${hotel.name}`}
                  className={`aspect-[4/3] lg:aspect-auto lg:h-full w-full overflow-hidden bg-[#173D32] border-2 transition-colors ${
                    activeImage === idx ? 'border-[#D6BD88]' : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${hotel.name} thumbnail ${idx + 1}`}
                    className="h-full w-full object-cover"
                    fallbackTitle={hotel.name}
                  />
                </button>
              ))}
            </div>
          </div>
          <p className="mt-3 text-xs text-[#5A625D]">
            Representative placeholder imagery. Official property photographs can be uploaded from the C4 Hospitality admin panel.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-12">
            <div>
              <h2 className="font-serif-display text-3xl text-[#173D32]">Property Overview</h2>
              <p className="mt-4 text-base leading-relaxed text-[#5A625D]">
                {hotel.description || hotel.shortDescription}
              </p>
            </div>

            <div className="border-t border-[#E5E2D9] pt-10">
              <h2 className="font-serif-display text-3xl text-[#173D32]">Room Categories</h2>
              {rooms.length === 0 ? (
                <p className="mt-4 text-sm leading-relaxed text-[#5A625D]">
                  Verified room categories, capacities, and room photographs for {hotel.name} have not been published yet. Please submit a reservation enquiry and our team will share current room options and availability.
                </p>
              ) : (
                <div className="mt-6 divide-y divide-[#E5E2D9] border-y border-[#E5E2D9]">
                  {rooms.map((room) => (
                    <div key={room.id} className="grid gap-6 py-6 sm:grid-cols-12">
                      {room.images && room.images[0] && (
                        <div className="sm:col-span-4 aspect-[4/3] overflow-hidden bg-[#173D32]">
                          <SafeImage
                            src={room.images[0]}
                            alt={room.name}
                            className="h-full w-full object-cover"
                            fallbackTitle={room.name}
                          />
                        </div>
                      )}
                      <div className={room.images && room.images[0] ? 'sm:col-span-8' : 'sm:col-span-12'}>
                        <h3 className="font-serif-display text-2xl text-[#173D32]">{room.name}</h3>
                        <p className="mt-1 text-xs text-[#5A625D] tabular-nums">
                          Max Occupancy: {room.maxOccupancy} <span aria-hidden="true">·</span> Adults: {room.adultCapacity} <span aria-hidden="true">·</span> Children: {room.childCapacity}
                          {room.extraBedAvailable ? ' · Extra bed available' : ''}
                        </p>
                        {room.description && (
                          <p className="mt-3 text-sm leading-relaxed text-[#5A625D]">{room.description}</p>
                        )}
                        {room.amenities && room.amenities.length > 0 && (
                          <p className="mt-3 text-xs text-[#252A27]">
                            Facilities: {room.amenities.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#E5E2D9] pt-10">
              <h2 className="font-serif-display text-3xl text-[#173D32]">Hotel Amenities &amp; Meal Plans</h2>
              <div className="mt-5 grid gap-8 sm:grid-cols-2">
                <div>
                  <h3 className="font-sans text-xs font-semibold tracking-wider text-[#5A625D]">
                    Amenities
                  </h3>
                  {hotel.amenities && hotel.amenities.length > 0 ? (
                    <ul className="mt-3 space-y-2 text-sm text-[#252A27]">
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
                  <ul className="mt-3 space-y-2 text-sm text-[#252A27]">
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
              <h2 className="font-serif-display text-3xl text-[#173D32]">Location</h2>
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#5A625D]">
                <MapPin className="h-4 w-4 text-[#173D32]" />
                {hotel.location}
              </p>
              {safeMapUrl ? (
                <iframe
                  title={`Map of ${hotel.name}`}
                  src={safeMapUrl}
                  className="mt-4 h-72 w-full border border-[#E5E2D9]"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="mt-4 flex flex-col items-start justify-between gap-4 border border-[#E5E2D9] bg-white p-6 sm:flex-row sm:items-center">
                  <p className="text-sm text-[#5A625D]">
                    View the general area for {hotel.location} on Google Maps. An exact embed URL can be added in Hotel Management.
                  </p>
                  <a
                    href={mapsSearchHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border border-[#173D32] px-4 py-2 text-xs font-semibold text-[#173D32] hover:bg-[#173D32] hover:text-[#F8F7F2] whitespace-nowrap"
                  >
                    Open in Maps
                  </a>
                </div>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-24 border border-[#E5E2D9] bg-white p-7">
              <h2 className="font-serif-display text-2xl text-[#173D32]">Stay Information</h2>
              <dl className="mt-5 space-y-4 border-t border-[#E5E2D9] pt-5 text-sm">
                <div>
                  <dt className="text-xs text-[#5A625D]">Check-in</dt>
                  <dd className="mt-1 font-medium text-[#252A27]">
                    {hotel.checkInTime || 'To be confirmed by reservation desk'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A625D]">Check-out</dt>
                  <dd className="mt-1 font-medium text-[#252A27]">
                    {hotel.checkOutTime || 'To be confirmed by reservation desk'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A625D]">Location</dt>
                  <dd className="mt-1 font-medium text-[#252A27]">{hotel.location}</dd>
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
                className="mt-7 block w-full bg-[#173D32] px-5 py-3.5 text-center text-sm font-semibold text-[#F8F7F2] hover:bg-[#102A23]"
              >
                Request Reservation Quote
              </Link>
              <p className="mt-3 text-center text-xs text-[#5A625D]">
                Enquiries are not automatic bookings. Our team confirms availability directly.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
