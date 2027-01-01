import React, { useMemo, useState } from 'react';
import { FileDown, Mail } from 'lucide-react';
import {
  addInternalNote,
  createBooking,
  deleteBooking,
  fetchNotes,
  formatTimestamp,
  updateBooking,
} from '../../lib/db';
import { downloadBookingVoucherPDF } from '../../lib/exports';
import { sendStaffEmailNotification } from '../../lib/notifications';
import { calculateStayTariff, formatCurrency } from '../../utils/hospitality';
import type {
  Booking,
  BookingStatus,
  Hotel,
  HotelRate,
  InternalNote,
  RoomCategory,
  SiteSettings,
} from '../../types/hospitality';

const BOOKING_STATUSES: BookingStatus[] = [
  'Tentative',
  'Awaiting Advance',
  'Confirmed',
  'Partially Paid',
  'Fully Paid',
  'Checked In',
  'Checked Out',
  'Cancelled',
  'No Show',
];

interface BookingsModuleProps {
  bookings: Booking[];
  hotels: Hotel[];
  rooms: RoomCategory[];
  rates: HotelRate[];
  settings: SiteSettings;
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}

export function BookingsModule({
  bookings,
  hotels,
  rooms,
  rates,
  settings,
  isAdmin,
  onRefresh,
}: BookingsModuleProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState<Booking | null>(null);
  const [notes, setNotes] = useState<InternalNote[]>([]);
  const [noteText, setNoteText] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  const initialHotelId = hotels[0]?.id || '';
  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    hotelId: initialHotelId,
    roomId: '',
    checkIn: '',
    checkOut: '',
    rooms: 1,
    adults: 2,
    children: 0,
    mealPlan: 'CP',
    b2bTariff: 0,
    totalAmount: 0,
    advanceReceived: 0,
    bookingStatus: 'Confirmed' as BookingStatus,
    remarks: '',
  });

  const availableRooms = useMemo(
    () => rooms.filter((r) => r.hotelId === form.hotelId && r.isActive),
    [rooms, form.hotelId],
  );

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.bookingStatus !== statusFilter) return false;
      if (q) {
        const hay = `${b.bookingRef} ${b.customerName} ${b.customerPhone} ${b.hotelName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, searchTerm, statusFilter]);

  const handleEstimateTariff = () => {
    if (!form.hotelId || !form.checkIn || !form.checkOut) {
      setNotice('Select hotel, check-in, and check-out dates first.');
      return;
    }
    const selectedRoom = availableRooms.find((r) => r.id === form.roomId);
    const matchingRate = rates.find(
      (rt) =>
        rt.hotelId === form.hotelId &&
        (!selectedRoom ||
          rt.roomCategoryId === selectedRoom.id ||
          rt.roomCategoryName.toLowerCase() === selectedRoom.name.toLowerCase()) &&
        rt.mealPlan === form.mealPlan &&
        rt.validFrom <= form.checkIn &&
        rt.validUntil >= form.checkIn,
    );
    if (!matchingRate) {
      setNotice('No matching B2B contract rate found for the selected room, meal plan, and dates.');
      return;
    }
    const calc = calculateStayTariff({
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      rooms: Number(form.rooms) || 1,
      weekdayRate: matchingRate.weekdayRate,
      weekendRate: matchingRate.weekendRate,
      extraBeds: 0,
      extraBedRate: matchingRate.extraBedRate || 0,
      taxPercent: matchingRate.taxPercent,
    });
    const markupFactor = 1 + (matchingRate.agentMarkupPercent ?? 10) / 100;
    setForm((prev) => ({
      ...prev,
      b2bTariff: Math.round(calc.grandTotal),
      totalAmount: Math.round(calc.grandTotal * markupFactor),
    }));
    setNotice(
      `Tariff estimated from ${matchingRate.season} rate (${calc.nights} night(s), including ${matchingRate.taxPercent}% tax).`,
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const hotel = hotels.find((h) => h.id === form.hotelId);
    const room = availableRooms.find((r) => r.id === form.roomId);
    if (!hotel || !room || !form.customerName || !form.customerPhone || !form.checkIn || !form.checkOut) {
      setNotice('Please select a hotel, room category, guest details, and valid stay dates.');
      return;
    }
    if (form.checkOut <= form.checkIn) {
      setNotice('Check-out date must be after check-in date.');
      return;
    }
    if (Number(form.advanceReceived) > Number(form.totalAmount)) {
      setNotice('Advance received cannot exceed total booking amount.');
      return;
    }
    setSaving(true);
    try {
      const { bookingRef } = await createBooking({
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        customerEmail: form.customerEmail || undefined,
        hotelId: hotel.id,
        hotelName: hotel.name,
        hotelLocation: hotel.location,
        roomId: room.id,
        roomCategory: room.name,
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        rooms: Number(form.rooms) || 1,
        adults: Number(form.adults) || 1,
        children: Number(form.children) || 0,
        mealPlan: form.mealPlan,
        b2bTariff: Number(form.b2bTariff) || 0,
        totalAmount: Number(form.totalAmount) || 0,
        advanceReceived: Number(form.advanceReceived) || 0,
        bookingStatus: form.bookingStatus,
        remarks: form.remarks || undefined,
      });
      setNotice(`Booking ${bookingRef} confirmed atomically with live inventory lock.`);
      setShowCreate(false);
      await onRefresh();
    } catch (err) {
      setNotice(`Failed: ${err instanceof Error ? err.message : 'Unable to create booking.'}`);
    } finally {
      setSaving(false);
    }
  };

  const openBooking = async (b: Booking) => {
    setSelected(b);
    if (b.enquiryId) {
      try {
        setNotes(await fetchNotes('enquiries', b.enquiryId));
      } catch {
        setNotes([]);
      }
    } else {
      setNotes([]);
    }
  };

  const handleStatusUpdate = async (b: Booking, nextStatus: BookingStatus) => {
    if (nextStatus === 'Cancelled' && b.bookingStatus !== 'Cancelled') {
      if (!window.confirm(`Cancel booking ${b.bookingRef}? Reserved room inventory will be released automatically.`)) {
        return;
      }
    }
    try {
      await updateBooking(b.id, { bookingStatus: nextStatus });
      setNotice(
        nextStatus === 'Cancelled'
          ? `Booking ${b.bookingRef} cancelled and room inventory released.`
          : `Booking ${b.bookingRef} marked as ${nextStatus}.`,
      );
      await onRefresh();
      if (selected?.id === b.id) {
        setSelected({ ...b, bookingStatus: nextStatus });
      }
    } catch (err) {
      setNotice(`Update failed: ${err instanceof Error ? err.message : 'Error'}`);
    }
  };

  const handleSendEmail = async (b: Booking) => {
    if (!b.customerEmail) {
      setNotice('This booking does not have a guest email address.');
      return;
    }
    setSendingEmail(true);
    try {
      const result = await sendStaffEmailNotification({
        recipientEmail: b.customerEmail,
        subject: `Booking ${b.bookingStatus}: ${b.bookingRef} – ${b.hotelName}`,
        template: b.bookingStatus === 'Cancelled' ? 'cancellation_notice' : 'booking_confirmation',
        text: [
          `Dear ${b.customerName},`,
          ``,
          `Here is the latest update for your reservation with ${settings.companyName || 'C4 Hospitality'}.`,
          `Booking Reference: ${b.bookingRef}`,
          `Property: ${b.hotelName}`,
          `Room Category: ${b.roomCategory || 'As confirmed'}`,
          `Check-in / Check-out: ${b.checkIn} to ${b.checkOut}`,
          `Guests: ${b.adults} Adult(s), ${b.children} Child(ren) · ${b.rooms} Room(s)`,
          `Meal Plan: ${b.mealPlan || 'CP'}`,
          `Status: ${b.bookingStatus}`,
          `Total Amount: ${formatCurrency(b.totalAmount)}`,
          `Received: ${formatCurrency(b.advanceReceived)}`,
          `Balance Payable: ${formatCurrency(b.balanceAmount)}`,
          ``,
          settings.bookingPolicySummary || '',
        ].join('\n'),
      });
      setNotice(result.message);
    } finally {
      setSendingEmail(false);
    }
  };

  const handleDelete = async (b: Booking) => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete booking ${b.bookingRef}?`)) return;
    try {
      await deleteBooking(b.id, b.bookingRef);
      if (selected?.id === b.id) setSelected(null);
      await onRefresh();
    } catch (err) {
      setNotice(`Delete failed: ${err instanceof Error ? err.message : 'Error'}`);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="border border-[#C6A66B] bg-white px-4 py-3 text-sm text-[#174D3F]">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5E2D9] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            aria-label="Search bookings"
            placeholder="Search ref, guest, hotel…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border border-[#D9D5CA] px-3 py-2 text-xs"
          />
          <select
            aria-label="Filter booking status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-[#D9D5CA] px-3 py-2 text-xs"
          >
            <option value="All">All Statuses</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="bg-[#174D3F] px-4 py-2 text-xs font-semibold text-[#F7F4ED]"
        >
          {showCreate ? 'Cancel' : 'New Booking'}
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="border border-[#174D3F] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif-display text-2xl text-[#174D3F]">Create Direct Booking</h2>
            <button
              type="button"
              onClick={handleEstimateTariff}
              className="border border-[#C6A66B] px-3 py-1.5 text-xs font-semibold text-[#174D3F] hover:bg-[#F7F4ED]"
            >
              Estimate From B2B Rate
            </button>
          </div>
          <p className="text-xs text-[#5A625D]">
            Selecting a room category locks nightly inventory inside PostgreSQL atomically to prevent double bookings.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <input required placeholder="Guest Name *" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input required placeholder="Guest Phone *" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Guest Email" type="email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <select
              required
              value={form.hotelId}
              onChange={(e) => setForm({ ...form, hotelId: e.target.value, roomId: '' })}
              className="border border-[#D9D5CA] px-3 py-2 text-xs"
            >
              <option value="">Select Hotel *</option>
              {hotels.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
            <select
              required
              value={form.roomId}
              onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              className="border border-[#D9D5CA] px-3 py-2 text-xs"
            >
              <option value="">Select Room Category *</option>
              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.totalInventory} total)
                </option>
              ))}
            </select>
            <select value={form.mealPlan} onChange={(e) => setForm({ ...form, mealPlan: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs">
              <option value="EP">EP (Room Only)</option>
              <option value="CP">CP (Breakfast)</option>
              <option value="MAP">MAP (Breakfast + Dinner)</option>
              <option value="AP">AP (All Meals)</option>
            </select>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Check-in *</label>
              <input required type="date" aria-label="Check-in date" value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Check-out *</label>
              <input required type="date" aria-label="Check-out date" value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-[#5A625D]">Rooms</label>
                <input type="number" min={1} max={100} value={form.rooms} onChange={(e) => setForm({ ...form, rooms: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-2 py-2 text-xs tabular-nums" />
              </div>
              <div>
                <label className="block text-[11px] text-[#5A625D]">Adults</label>
                <input type="number" min={1} value={form.adults} onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-2 py-2 text-xs tabular-nums" />
              </div>
              <div>
                <label className="block text-[11px] text-[#5A625D]">Children</label>
                <input type="number" min={0} value={form.children} onChange={(e) => setForm({ ...form, children: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-2 py-2 text-xs tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Confidential B2B Tariff</label>
              <input type="number" min={0} value={form.b2bTariff} onChange={(e) => setForm({ ...form, b2bTariff: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Total Booking Amount</label>
              <input type="number" min={0} value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Advance Received</label>
              <input type="number" min={0} value={form.advanceReceived} onChange={(e) => setForm({ ...form, advanceReceived: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <select
              aria-label="Initial booking status"
              value={form.bookingStatus}
              onChange={(e) => setForm({ ...form, bookingStatus: e.target.value as BookingStatus })}
              className="border border-[#D9D5CA] px-3 py-2 text-xs"
            >
              <option value="Tentative">Tentative</option>
              <option value="Awaiting Advance">Awaiting Advance</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Fully Paid">Fully Paid</option>
            </select>
            <input
              placeholder="Special requests or remarks"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              className="border border-[#D9D5CA] px-3 py-2 text-xs"
            />
          </div>
          {availableRooms.length === 0 && form.hotelId && (
            <p className="text-xs text-[#9B2C2C]">
              No active room categories exist for this hotel yet. Add one in Room Management first.
            </p>
          )}
          <button
            type="submit"
            disabled={saving || availableRooms.length === 0}
            className="bg-[#174D3F] px-6 py-2.5 text-xs font-semibold text-[#F7F4ED] disabled:opacity-50"
          >
            {saving ? 'Confirming…' : 'Confirm Booking'}
          </button>
        </form>
      )}

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F7F4ED] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Booking Ref</th>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Hotel / Room</th>
              <th className="px-4 py-3">Stay</th>
              <th className="px-4 py-3 text-right">B2B Tariff</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Balance</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-[#5A625D]">
                  No bookings recorded yet. Convert an enquiry or create a booking above.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id} className="hover:bg-[#F7F4ED]/60">
                  <td className="px-4 py-3 font-mono text-[#174D3F]">{b.bookingRef}</td>
                  <td className="px-4 py-3 font-medium">{b.customerName}</td>
                  <td className="px-4 py-3">
                    {b.hotelName}
                    {b.roomCategory ? <span className="block text-[11px] text-[#5A625D]">{b.roomCategory}</span> : null}
                  </td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{b.checkIn} → {b.checkOut}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#8A7548]">
                    {formatCurrency(b.b2bTariff || 0)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(b.totalAmount)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(b.balanceAmount)}</td>
                  <td className="px-4 py-3">{b.paymentStatus}</td>
                  <td className="px-4 py-3 font-medium">{b.bookingStatus}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => downloadBookingVoucherPDF(b, settings)}
                      title="Download PDF Voucher"
                      className="inline-flex items-center gap-1 font-semibold text-[#174D3F] hover:underline"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      PDF
                    </button>
                    <button type="button" onClick={() => openBooking(b)} className="text-[#5A625D] hover:underline">
                      Details
                    </button>
                    {isAdmin && (
                      <button type="button" onClick={() => handleDelete(b)} className="text-[#9B2C2C] hover:underline">
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="border border-[#174D3F] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2D9] pb-4">
            <div>
              <p className="font-mono text-xs text-[#8A7548]">{selected.bookingRef}</p>
              <h2 className="font-serif-display text-3xl text-[#174D3F]">{selected.customerName}</h2>
              <p className="mt-1 text-xs text-[#5A625D]">
                {selected.hotelName} · {selected.roomCategory || 'Room'} · {selected.checkIn} to {selected.checkOut}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={sendingEmail || !selected.customerEmail}
                onClick={() => handleSendEmail(selected)}
                className="inline-flex items-center gap-1.5 border border-[#174D3F] px-4 py-2 text-xs font-semibold text-[#174D3F] disabled:opacity-50"
              >
                <Mail className="h-3.5 w-3.5" />
                {sendingEmail ? 'Sending…' : 'Email Guest'}
              </button>
              <button
                type="button"
                onClick={() => downloadBookingVoucherPDF(selected, settings)}
                className="bg-[#174D3F] px-4 py-2 text-xs font-semibold text-[#F7F4ED]"
              >
                Download PDF Voucher
              </button>
              <button type="button" onClick={() => setSelected(null)} className="border border-[#E5E2D9] px-3 py-2 text-xs">
                Close
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#5A625D]">Update Booking Status:</span>
            {BOOKING_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleStatusUpdate(selected, st)}
                className={`px-3 py-1.5 text-xs font-medium border ${
                  selected.bookingStatus === st
                    ? 'border-[#174D3F] bg-[#174D3F] text-[#F7F4ED]'
                    : 'border-[#E5E2D9] text-[#202622] hover:border-[#174D3F]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="space-y-3 border-t border-[#E5E2D9] pt-4">
            <h3 className="font-serif-display text-xl text-[#174D3F]">Internal Notes</h3>
            {selected.enquiryId ? (
              <>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add internal note linked to originating enquiry…"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    className="flex-1 border border-[#D9D5CA] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!noteText.trim() || !selected.enquiryId) return;
                      await addInternalNote('enquiries', selected.enquiryId, noteText);
                      setNoteText('');
                      setNotes(await fetchNotes('enquiries', selected.enquiryId));
                    }}
                    className="border border-[#174D3F] px-4 py-2 text-xs font-semibold text-[#174D3F]"
                  >
                    Add
                  </button>
                </div>
                <div className="divide-y divide-[#E5E2D9] text-xs">
                  {notes.length === 0 ? (
                    <p className="py-2 text-[#5A625D]">No internal notes yet.</p>
                  ) : (
                    notes.map((n) => (
                      <div key={n.id} className="py-2">
                        <p>{n.content}</p>
                        <p className="text-[11px] text-[#5A625D]">{n.authorName} · {formatTimestamp(n.createdAt)}</p>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-[#5A625D]">
                Direct bookings record remarks in the booking record ({selected.remarks || 'No remarks saved'}).
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
