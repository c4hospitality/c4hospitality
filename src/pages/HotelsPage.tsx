import React, { useEffect, useMemo, useState } from 'react';
import { Link, updateDocumentSeo, useRouter } from '../lib/router';
import { SafeImage } from '../components/SafeImage';
import { HotelSearchBar } from '../components/HotelSearchBar';
import type { Hotel } from '../types/hospitality';

export function HotelsPage({ hotels }: { hotels: Hotel[] }) {
  const { search } = useRouter();
  const initialQuery = useMemo(() => new URLSearchParams(search).get('q') || '', [search]);
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);

  useEffect(() => {
    setSearchQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    updateDocumentSeo({
      title: 'Our Hotels – C4 Hospitality Portfolio in Sikkim & Darjeeling',
      description:
        'Explore Greenos Hotel in Gangtok, Kisa Residency in Lachen, and Lha Hotel in Darjeeling, represented by C4 Hospitality.',
      path: '/hotels',
    });
  }, []);

  const regions = useMemo(() => {
    const unique = Array.from(new Set(hotels.map((h) => h.region).filter(Boolean)));
    return ['All', ...unique];
  }, [hotels]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hotels.filter((h) => {
      if (regionFilter !== 'All' && h.region !== regionFilter) return false;
      if (q) {
        const hay = `${h.name} ${h.location} ${h.city} ${h.region} ${h.country} ${h.shortDescription || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [hotels, regionFilter, searchQuery]);

  return (
    <div>
      <section className="bg-[#123C32] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10">
          <p className="text-xs font-medium tracking-[0.16em] text-[#C6A66B]">
            Portfolio
          </p>
          <h1 className="mt-3 font-serif-display text-5xl font-medium lg:text-6xl">
            Our Hotels
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#F7F4ED]/80">
            Selected properties represented by C4 Hospitality across Sikkim, Darjeeling, and Northeast India. All property specifications are updated directly through our management panel.
          </p>
          <div className="mt-8 max-w-2xl">
            <HotelSearchBar
              hotels={hotels}
              initialValue={searchQuery}
              onQueryChange={setSearchQuery}
              navigateOnSubmit={false}
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E2D9] pb-6">
          <div className="flex flex-wrap items-center gap-1 bg-[#EFECE3] p-1" role="tablist" aria-label="Filter hotels by region">
            {regions.map((region) => (
              <button
                key={region}
                type="button"
                role="tab"
                aria-selected={regionFilter === region}
                onClick={() => setRegionFilter(region)}
                className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  regionFilter === region
                    ? 'bg-[#174D3F] text-[#F7F4ED]'
                    : 'text-[#5A625D] hover:text-[#174D3F]'
                }`}
              >
                {region}
              </button>
            ))}
          </div>
          <p className="text-xs text-[#5A625D] tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'property' : 'properties'}
            {searchQuery.trim() ? ` for "${searchQuery.trim()}"` : ''}
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-12 border border-[#E5E2D9] bg-white p-12 text-center">
            <h2 className="font-serif-display text-3xl text-[#174D3F]">No Matching Hotels</h2>
            <p className="mt-2 text-sm text-[#5A625D]">
              Try searching by property name or location such as Gangtok, Lachen, or Darjeeling.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setRegionFilter('All');
              }}
              className="mt-5 bg-[#174D3F] px-5 py-2.5 text-xs font-semibold text-[#F7F4ED]"
            >
              Reset Search
            </button>
          </div>
        ) : (
        <div className="mt-12 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((hotel) => (
            <article key={hotel.id} className="group flex flex-col">
              <Link
                to={`/hotels/${hotel.slug}`}
                className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-[#174D3F]"
              >
                <SafeImage
                  src={hotel.coverImage}
                  alt={`${hotel.name} — ${hotel.location}`}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  fallbackTitle={hotel.name}
                />
              </Link>
              <div className="relative z-10 mx-4 -mt-10 flex flex-1 flex-col rounded-lg border border-[#E5E2D9] bg-white p-6 shadow-sm transition-shadow group-hover:shadow-md">
                <p className="text-xs font-medium text-[#8A7548]">
                  {hotel.city} <span aria-hidden="true">·</span> {hotel.region} <span aria-hidden="true">·</span> {hotel.country}
                </p>
                <h2 className="mt-1.5 font-serif-display text-3xl font-medium text-[#174D3F]">
                  <Link to={`/hotels/${hotel.slug}`} className="hover:underline decoration-[#C6A66B] underline-offset-4">
                    {hotel.name}
                  </Link>
                </h2>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[#5A625D]">
                  {hotel.shortDescription || `Official property details for ${hotel.name} are managed via the C4 Hospitality admin portal.`}
                </p>
                <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#E5E2D9] pt-4 text-sm">
                  <Link
                    to={`/hotels/${hotel.slug}`}
                    className="font-semibold text-[#174D3F] hover:underline underline-offset-4"
                  >
                    Property Details
                  </Link>
                  <Link
                    to={`/enquire?hotel=${encodeURIComponent(hotel.id)}`}
                    className="rounded-md bg-[#174D3F] px-4 py-2 text-xs font-semibold text-[#F7F4ED] transition-colors hover:bg-[#123C32]"
                  >
                    Enquire
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
        )}
      </section>
    </div>
  );
}
