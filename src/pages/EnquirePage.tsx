import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { Link, updateDocumentSeo, useRouter } from '../lib/router';
import { fetchPublicRoomCategories, submitReservationEnquiry } from '../lib/db';
import { ENQUIRY_CONFIRMATION_MESSAGE } from '../lib/seedData';
import { reservationEnquirySchema } from '../lib/validation';
import { trackEvent } from '../lib/analytics';
import {
  buildWhatsAppUrl,
  calculateNights,
  isConfiguredContactValue,
  toTelHref,
  validatePhone,
} from '../utils/hospitality';
import type { Hotel, RoomCategory, SiteSettings } from '../types/hospitality';

interface RoomSelectionRow {
  id: string;
  category: string;
  count: number;
}

interface EnquirePageProps {
  hotels: Hotel[];
  settings: SiteSettings;
}

export function EnquirePage({ hotels, settings }: EnquirePageProps) {
  const { search } = useRouter();
  const initialParams = useMemo(() => new URLSearchParams(search), [search]);

  const initialHotelId = useMemo(() => {
    const paramHotel = initialParams.get('hotel');
    if (paramHotel && hotels.some((h) => h.id === paramHotel || h.slug === paramHotel)) {
      return hotels.find((h) => h.id === paramHotel || h.slug === paramHotel)!.id;
    }
    return hotels[0]?.id || '';
  }, [initialParams, hotels]);

  const initialCheckIn = useMemo(() => {
    const val = initialParams.get('checkIn') || '';
    return /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '';
  }, [initialParams]);

  const initialCheckOut = useMemo(() => {
    const val = initialParams.get('checkOut') || '';
    return /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '';
  }, [initialParams]);

  const initialAdults = useMemo(() => {
    const n = Number(initialParams.get('adults'));
    return Number.isInteger(n) && n >= 1 && n <= 20 ? n : 2;
  }, [initialParams]);

  const initialRooms = useMemo(() => {
    const n = Number(initialParams.get('rooms'));
    return Number.isInteger(n) && n >= 1 && n <= 15 ? n : 1;
  }, [initialParams]);

  const initialRoomParam = useMemo(() => initialParams.get('room') || '', [initialParams]);

  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [hotelId, setHotelId] = useState(initialHotelId);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [adults, setAdults] = useState(initialAdults);
  const [children, setChildren] = useState(0);
  const [roomSelections, setRoomSelections] = useState<RoomSelectionRow[]>([
    { id: 'room-1', category: initialRoomParam, count: initialRooms },
  ]);
  const [mealPlan, setMealPlan] = useState('To Be Confirmed');
  const [specialRequests, setSpecialRequests] = useState('');
  const [websiteHp, setWebsiteHp] = useState('');
  const [formLoadedAt] = useState(() => Date.now());
  const [availableRooms, setAvailableRooms] = useState<RoomCategory[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    updateDocumentSeo({
      title: 'Reservation Enquiry – C4 Hospitality',
      description:
        'Submit a hotel reservation enquiry for Greenos Hotel, Kisa Residency, Lha Hotel, or any C4 Hospitality partner property.',
      path: '/enquire',
    });
  }, []);

  useEffect(() => {
    if (!hotelId && hotels[0]?.id) setHotelId(hotels[0].id);
  }, [hotelId, hotels]);

  useEffect(() => {
    if (!hotelId) return;
    fetchPublicRoomCategories(hotelId)
      .then((list) => setAvailableRooms(list))
      .catch(() => setAvailableRooms([]));
  }, [hotelId]);

  const selectedHotel = hotels.find((h) => h.id === hotelId);
  const nights = calculateNights(checkIn, checkOut);
  const totalRooms = Math.max(
    1,
    roomSelections.reduce((sum, r) => sum + (Number.isFinite(r.count) && r.count > 0 ? Math.floor(r.count) : 0), 0),
  );
  const roomBreakdownText = roomSelections
    .filter((r) => r.count > 0)
    .map((r) => `${r.count}× ${r.category.trim() || 'Best available category'}`)
    .join(', ');

  const liveWhatsAppMessage = [
    `Hello C4 Hospitality, I would like to enquire about a reservation:`,
    selectedHotel ? `• Property: ${selectedHotel.name} (${selectedHotel.city})` : null,
    checkIn && checkOut ? `• Dates: ${checkIn} to ${checkOut} (${nights} ${nights === 1 ? 'night' : 'nights'})` : null,
    `• Guests: ${adults} Adults${children > 0 ? `, ${children} Children` : ''}`,
    `• Rooms: ${totalRooms} (${roomBreakdownText})`,
    `• Meal Plan: ${mealPlan}`,
    customerName.trim() ? `• Name: ${customerName.trim()}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const liveWaUrl = buildWhatsAppUrl(settings.whatsappNumber, liveWhatsAppMessage);

  const addRoomRow = () => {
    setRoomSelections((prev) => [
      ...prev,
      { id: `room-${Date.now()}-${prev.length}`, category: '', count: 1 },
    ]);
  };

  const removeRoomRow = (id: string) => {
    setRoomSelections((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const updateRoomRow = (id: string, patch: Partial<RoomSelectionRow>) => {
    setRoomSelections((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Silent honeypot & minimum human fill-time guard against automated spam bots
    if (websiteHp.trim().length > 0 || Date.now() - formLoadedAt < 1500) {
      setError('Please wait a moment and try submitting your enquiry again.');
      return;
    }

    if (!selectedHotel) {
      setError('Please select a hotel from our portfolio.');
      return;
    }

    if (!validatePhone(mobileNumber)) {
      setError('Please enter a valid mobile number (7–15 digits).');
      return;
    }

    const composedCategory =
      roomSelections.length > 1 || roomSelections[0]?.category.trim()
        ? roomBreakdownText.slice(0, 180)
        : undefined;

    const parsed = reservationEnquirySchema.safeParse({
      customerName,
      mobileNumber,
      whatsappNumber: whatsappNumber || undefined,
      email,
      hotelId: selectedHotel.id,
      hotelName: selectedHotel.name,
      checkIn,
      checkOut,
      adults,
      children,
      rooms: totalRooms,
      roomCategory: composedCategory,
      mealPlan: mealPlan || undefined,
      specialRequests: specialRequests || undefined,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please review your enquiry details.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitReservationEnquiry(parsed.data);
      trackEvent('generate_lead', {
        hotel_slug: selectedHotel.slug,
        hotel_name: selectedHotel.name,
        nights,
        rooms: totalRooms,
      });
      setSubmittedRef(result.referenceNumber);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save your enquiry to Supabase right now. Please try again or contact our reservation desk.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    const waUrl = buildWhatsAppUrl(
      settings.whatsappNumber,
      `Hello C4 Hospitality, I submitted enquiry ${submittedRef}.\n${liveWhatsAppMessage}`,
    );
    return (
      <section className="mx-auto max-w-[760px] px-6 py-20 lg:py-28">
        <div className="border border-[#E5E2D9] bg-white p-8 sm:p-12">
          <CheckCircle2 className="h-10 w-10 text-[#182B52]" strokeWidth={1.5} />
          <p className="mt-5 font-mono text-xs text-[#8F763B]">
            Enquiry Reference: {submittedRef}
          </p>
          <h1 className="mt-2 font-serif-display text-4xl text-[#182B52]">
            Reservation Enquiry Received
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#202622]">
            {ENQUIRY_CONFIRMATION_MESSAGE}
          </p>

          <dl className="mt-8 grid gap-4 border-y border-[#E5E2D9] py-6 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#5A625D]">Property</dt>
              <dd className="mt-1 font-medium text-[#182B52]">{selectedHotel?.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A625D]">Stay Dates</dt>
              <dd className="mt-1 font-medium tabular-nums">
                {checkIn} to {checkOut} ({nights} {nights === 1 ? 'night' : 'nights'})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A625D]">Guests &amp; Rooms</dt>
              <dd className="mt-1 font-medium tabular-nums">
                {totalRooms} {totalRooms === 1 ? 'room' : 'rooms'} · {adults} adults · {children} children
              </dd>
              {roomBreakdownText && (
                <dd className="mt-1 text-xs text-[#5A625D]">{roomBreakdownText}</dd>
              )}
            </div>
            <div>
              <dt className="text-xs text-[#5A625D]">Status</dt>
              <dd className="mt-1 font-medium text-[#8F763B]">Request Pending Confirmation</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/hotels"
              className="bg-[#182B52] px-6 py-3 text-sm font-semibold text-[#F7F4ED] hover:bg-[#101D3A]"
            >
              Explore Our Hotels
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedRef(null);
                setSpecialRequests('');
              }}
              className="border border-[#E5E2D9] px-6 py-3 text-sm font-semibold text-[#202622] hover:border-[#182B52]"
            >
              Submit Another Enquiry
            </button>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-[#182B52] px-6 py-3 text-sm font-semibold text-[#182B52] hover:bg-[#182B52] hover:text-[#F7F4ED]"
              >
                Follow Up on WhatsApp
              </a>
            )}
            <a
              href={`mailto:${encodeURIComponent(
                settings.email && !settings.email.startsWith('[')
                  ? settings.email.trim()
                  : 'c4reservation@gmail.com',
              )}?subject=${encodeURIComponent(
                `Enquiry ${submittedRef} – ${selectedHotel?.name || 'C4 Hospitality'}`,
              )}&body=${encodeURIComponent(liveWhatsAppMessage)}`}
              className="border border-[#D4B569] px-6 py-3 text-sm font-semibold text-[#101D3A] hover:bg-[#F7F4ED]"
            >
              Send Copy via Email
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div>
      <section className="bg-[#101D3A] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
          <p className="text-xs font-medium tracking-[0.16em] text-[#D4B569]">
            Reservation Request
          </p>
          <h1 className="mt-3 font-serif-display text-5xl font-medium lg:text-6xl">
            Make a Reservation Enquiry
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#F7F4ED]/80 sm:text-base">
            All online submissions are reservation enquiries, not automatic bookings. Our reservation team verifies availability directly with the property and responds with the best available offer.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <form onSubmit={handleSubmit} noValidate className="lg:col-span-8 space-y-8 border border-[#E5E2D9] bg-white p-6 sm:p-10">
            {/* Hidden honeypot field to filter automated form bots */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="enq-company-url">Leave blank</label>
              <input
                id="enq-company-url"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHp}
                onChange={(e) => setWebsiteHp(e.target.value)}
              />
            </div>

            {error && (
              <div role="alert" className="border border-[#9B2C2C]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#9B2C2C]">
                {error}
              </div>
            )}

            <div>
              <h2 className="font-serif-display text-2xl text-[#182B52]">Guest Information</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="enq-name" className="block text-xs font-medium text-[#202622]">
                    Full Name *
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm focus:border-[#182B52] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="enq-mobile" className="block text-xs font-medium text-[#202622]">
                    Mobile Number *
                  </label>
                  <input
                    id="enq-mobile"
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="e.g. +91 98XXXXXXXX"
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm focus:border-[#182B52] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="enq-whatsapp" className="block text-xs font-medium text-[#202622]">
                    WhatsApp Number
                  </label>
                  <input
                    id="enq-whatsapp"
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="Same as mobile if applicable"
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm focus:border-[#182B52] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="enq-email" className="block text-xs font-medium text-[#202622]">
                    Email Address *
                  </label>
                  <input
                    id="enq-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm focus:border-[#182B52] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-[#E5E2D9] pt-8">
              <h2 className="font-serif-display text-2xl text-[#182B52]">Stay Requirements</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="enq-hotel" className="block text-xs font-medium text-[#202622]">
                    Select Hotel *
                  </label>
                  <select
                    id="enq-hotel"
                    required
                    value={hotelId}
                    onChange={(e) => setHotelId(e.target.value)}
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm focus:border-[#182B52] focus:outline-none"
                  >
                    {hotels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} — {h.location}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="enq-checkin" className="block text-xs font-medium text-[#202622]">
                    Check-in Date *
                  </label>
                  <input
                    id="enq-checkin"
                    type="date"
                    required
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#182B52] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="enq-checkout" className="block text-xs font-medium text-[#202622]">
                    Check-out Date *
                  </label>
                  <input
                    id="enq-checkout"
                    type="date"
                    required
                    min={checkIn || undefined}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#182B52] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="enq-adults" className="block text-xs font-medium text-[#202622]">
                    Adults *
                  </label>
                  <input
                    id="enq-adults"
                    type="number"
                    min={1}
                    max={50}
                    value={adults}
                    onChange={(e) => setAdults(Number(e.target.value))}
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#182B52] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="enq-children" className="block text-xs font-medium text-[#202622]">
                    Children
                  </label>
                  <input
                    id="enq-children"
                    type="number"
                    min={0}
                    max={30}
                    value={children}
                    onChange={(e) => setChildren(Number(e.target.value))}
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#182B52] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="enq-meal" className="block text-xs font-medium text-[#202622]">
                    Preferred Meal Plan
                  </label>
                  <select
                    id="enq-meal"
                    value={mealPlan}
                    onChange={(e) => setMealPlan(e.target.value)}
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm focus:border-[#182B52] focus:outline-none"
                  >
                    <option value="To Be Confirmed">To Be Confirmed</option>
                    <option value="EP (Room Only)">EP — Room Only</option>
                    <option value="CP (Breakfast)">CP — Room with Breakfast</option>
                    <option value="MAP (Breakfast & Dinner)">MAP — Breakfast &amp; Dinner</option>
                    <option value="AP (All Meals)">AP — All Meals</option>
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-3 border-t border-[#E5E2D9] pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#202622]">
                        Room Categories &amp; Quantities *
                      </p>
                      <p className="text-[11px] text-[#5A625D]">
                        Total rooms selected: <strong className="tabular-nums text-[#182B52]">{totalRooms}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addRoomRow}
                      className="inline-flex items-center gap-1 border border-[#182B52] px-3 py-1.5 text-xs font-semibold text-[#182B52] hover:bg-[#182B52] hover:text-[#F7F4ED]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Room Category
                    </button>
                  </div>

                  {roomSelections.map((row, index) => (
                    <div key={row.id} className="grid gap-3 sm:grid-cols-12 items-end bg-[#F7F4ED]/50 p-3 border border-[#E5E2D9]">
                      <div className="sm:col-span-8">
                        <label htmlFor={`enq-cat-${row.id}`} className="block text-[11px] font-medium text-[#5A625D]">
                          Category {index + 1}
                        </label>
                        {availableRooms.length > 0 ? (
                          <select
                            id={`enq-cat-${row.id}`}
                            value={row.category}
                            onChange={(e) => updateRoomRow(row.id, { category: e.target.value })}
                            className="mt-1 w-full border border-[#D9D5CA] bg-white px-3 py-2 text-sm focus:border-[#182B52] focus:outline-none"
                          >
                            <option value="">Share best available options</option>
                            {availableRooms.map((r) => (
                              <option key={r.id} value={r.name}>
                                {r.name} (max {r.maxOccupancy} guests)
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id={`enq-cat-${row.id}`}
                            type="text"
                            value={row.category}
                            onChange={(e) => updateRoomRow(row.id, { category: e.target.value })}
                            placeholder="Optional preference (e.g. Deluxe, Family)"
                            className="mt-1 w-full border border-[#D9D5CA] bg-white px-3 py-2 text-sm focus:border-[#182B52] focus:outline-none"
                          />
                        )}
                      </div>
                      <div className="sm:col-span-3">
                        <label htmlFor={`enq-cnt-${row.id}`} className="block text-[11px] font-medium text-[#5A625D]">
                          Rooms
                        </label>
                        <input
                          id={`enq-cnt-${row.id}`}
                          type="number"
                          min={1}
                          max={30}
                          value={row.count}
                          onChange={(e) =>
                            updateRoomRow(row.id, { count: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="mt-1 w-full border border-[#D9D5CA] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#182B52] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        {roomSelections.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeRoomRow(row.id)}
                            aria-label="Remove room category"
                            className="inline-flex h-9 w-9 items-center justify-center border border-[#D9D5CA] text-[#9B2C2C] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="enq-notes" className="block text-xs font-medium text-[#202622]">
                    Special Requests
                  </label>
                  <textarea
                    id="enq-notes"
                    rows={4}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Share arrival times, extra bed requirements, dietary preferences, or questions."
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm focus:border-[#182B52] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-[#E5E2D9] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#5A625D]">
                {nights > 0
                  ? `${nights} ${nights === 1 ? 'night' : 'nights'} · ${totalRooms * nights} room-${totalRooms * nights === 1 ? 'night' : 'nights'}`
                  : 'Submitting sends a booking enquiry request.'}
              </p>
              <div className="flex flex-wrap gap-3">
                {liveWaUrl && (
                  <a
                    href={liveWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent('whatsapp_click', {
                        hotel_slug: selectedHotel?.slug || '',
                        source: 'enquire_form_prefill',
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 border border-[#182B52] px-5 py-3.5 text-sm font-semibold text-[#182B52] transition-colors hover:bg-[#182B52] hover:text-[#F7F4ED] whitespace-nowrap"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Send on WhatsApp
                  </a>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#182B52] px-8 py-3.5 text-sm font-semibold text-[#F7F4ED] transition-colors hover:bg-[#101D3A] disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting ? 'Submitting Enquiry…' : 'Submit Reservation Enquiry'}
                </button>
              </div>
            </div>
          </form>

          <aside className="lg:col-span-4 space-y-6">
            <div className="border border-[#D4B569]/45 bg-white p-7">
              <h2 className="font-serif-display text-2xl text-[#182B52]">Stay &amp; Tariff Estimate</h2>
              <dl className="mt-4 space-y-2.5 border-t border-[#E5E2D9] pt-4 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5A625D]">Property</dt>
                  <dd className="font-medium text-[#182B52] text-right">{selectedHotel?.name || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5A625D]">Stay Length</dt>
                  <dd className="font-medium tabular-nums">
                    {nights > 0 ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : 'Select dates'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5A625D]">Total Rooms</dt>
                  <dd className="font-medium tabular-nums">{totalRooms}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5A625D]">Room-Nights</dt>
                  <dd className="font-medium tabular-nums">{nights > 0 ? totalRooms * nights : '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5A625D]">Guests</dt>
                  <dd className="font-medium tabular-nums">
                    {adults} Adults{children > 0 ? `, ${children} Children` : ''}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5A625D]">Meal Plan</dt>
                  <dd className="font-medium text-right">{mealPlan}</dd>
                </div>
              </dl>
              <p className="mt-4 border-t border-[#E5E2D9] pt-4 text-[11px] leading-relaxed text-[#5A625D]">
                Final tariffs depend on seasonal availability, room selection, and meal plan. We do not display unverified public rates — submit this enquiry or message us on WhatsApp for an exact written quotation.
              </p>
            </div>

            <div className="border border-[#E5E2D9] bg-white p-7">
              <h2 className="font-serif-display text-2xl text-[#182B52]">How Our Enquiry Process Works</h2>
              <ol className="mt-5 space-y-4 text-sm text-[#5A625D]">
                <li>
                  <span className="font-mono text-xs text-[#8F763B]">01.</span> Submit your preferred property, dates, and guest count.
                </li>
                <li>
                  <span className="font-mono text-xs text-[#8F763B]">02.</span> Receive a unique enquiry reference number immediately.
                </li>
                <li>
                  <span className="font-mono text-xs text-[#8F763B]">03.</span> Our reservation team checks live availability and prepares your quotation.
                </li>
                <li>
                  <span className="font-mono text-xs text-[#8F763B]">04.</span> Once confirmed, you receive an official C4 Hospitality booking voucher.
                </li>
              </ol>
            </div>

            <div className="border border-[#E5E2D9] bg-[#182B52] p-7 text-[#F7F4ED]">
              <h3 className="font-serif-display text-2xl text-[#D4B569]">Reservation Desk</h3>
              {isConfiguredContactValue(settings.phone) && (
                <p className="mt-3 text-sm text-[#F7F4ED]/80">
                  Phone:{' '}
                  {toTelHref(settings.phone) ? (
                    <a href={toTelHref(settings.phone)!} className="hover:text-[#D4B569]">
                      {settings.phone}
                    </a>
                  ) : (
                    settings.phone
                  )}
                </p>
              )}
              {isConfiguredContactValue(settings.email) && (
                <p className="mt-1.5 text-sm text-[#F7F4ED]/80">
                  Email:{' '}
                  <a href={`mailto:${settings.email.trim()}`} className="hover:text-[#D4B569]">
                    {settings.email}
                  </a>
                </p>
              )}
              {isConfiguredContactValue(settings.businessHours) && (
                <p className="mt-3 text-xs text-[#F7F4ED]/60">{settings.businessHours}</p>
              )}
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
