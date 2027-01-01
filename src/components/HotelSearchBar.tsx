import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useRouter } from '../lib/router';
import type { Hotel } from '../types/hospitality';

interface HotelSearchBarProps {
  hotels: Hotel[];
  initialValue?: string;
  onQueryChange?: (query: string) => void;
  navigateOnSubmit?: boolean;
  placeholder?: string;
  compact?: boolean;
}

export function HotelSearchBar({
  hotels,
  initialValue = '',
  onQueryChange,
  navigateOnSubmit = true,
  placeholder = 'Search Hotels',
  compact = false,
}: HotelSearchBarProps) {
  const { navigate } = useRouter();
  const [query, setQuery] = useState(initialValue);
  const [focused, setFocused] = useState(false);

  // Keep synced if parent passes updated query (e.g., from URL param)
  React.useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return hotels.filter((h) =>
      `${h.name} ${h.location} ${h.city} ${h.region} ${h.country} ${h.shortDescription || ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [hotels, query]);

  const handleInput = (val: string) => {
    setQuery(val);
    onQueryChange?.(val);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setFocused(false);
    if (navigateOnSubmit) {
      navigate(trimmed ? `/hotels?q=${encodeURIComponent(trimmed)}` : '/hotels');
    } else {
      onQueryChange?.(trimmed);
    }
  };

  return (
    <div className="relative w-full">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Search hotels"
        className="flex w-full overflow-hidden rounded-md border border-[#F8F7F2]/20 bg-[#F8F7F2]/15 focus-within:border-[#D6BD88]"
      >
        <input
          type="text"
          role="searchbox"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          aria-label="Search Hotels"
          value={query}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 160)}
          placeholder={placeholder}
          className={`flex-1 min-w-0 bg-transparent px-4 text-sm text-[#F8F7F2] placeholder:text-[#F8F7F2]/70 focus:outline-none ${
            compact ? 'py-2' : 'py-3'
          }`}
        />
        {query && (
          <button
            type="button"
            onClick={() => handleInput('')}
            aria-label="Clear hotel search"
            className="flex items-center px-2.5 text-[#F8F7F2]/70 hover:text-[#F8F7F2]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          aria-label="Search hotels"
          className={`flex shrink-0 items-center justify-center bg-[#D6BD88] text-[#102A23] transition-colors hover:bg-[#e5cf9d] ${
            compact ? 'w-10' : 'w-12'
          }`}
        >
          <Search className="h-4 w-4" strokeWidth={2.2} />
        </button>
      </form>

      {focused && navigateOnSubmit && query.trim().length > 0 && (
        <div
          role="listbox"
          aria-label="Matching hotels"
          className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-md border border-[#E5E2D9] bg-white shadow-lg"
        >
          {matches.length === 0 ? (
            <p className="px-4 py-3 text-xs text-[#5A625D]">
              No hotels found matching &ldquo;{query.trim()}&rdquo;.
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E2D9]">
              {matches.slice(0, 6).map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setFocused(false);
                      navigate(`/hotels/${h.slug}`);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8F7F2]"
                  >
                    <span className="font-serif-display text-lg font-medium text-[#173D32]">
                      {h.name}
                    </span>
                    <span className="text-xs text-[#5A625D] whitespace-nowrap">
                      {h.city} · {h.region}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
