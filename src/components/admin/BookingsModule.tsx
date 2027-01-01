import React, { useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import {
  addInternalNote,
  createBooking,
  deleteBooking,
  fetchNotes,
  formatTimestamp,
  updateBooking,
} from '../../lib/db';
import { downloadBookingVoucherPDF } from '../../lib/exports';
import { formatCurrency } from '../../utils/hospitality';
import type {
  Booking,
  BookingStatus,
  Hotel,
  InternalNote,
  SiteSettings,
} from '../../types/hospitality';

const BOOKING_STATUSES: BookingStatus[] = [
  'Tentative',
  'Confirmed',
  'Cancelled',
  'Checked In',
  'Checked Out',
];

interface BookingsModuleProps {
  bookings: Booking[];
  hotels: Hotel[];
  settings: SiteSettings;
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}

export function BookingsModule({
  bookings,
  hotels,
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

  // Create form state
  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    hotelId: hotels[0]?.id || '',
    checkIn: '',
    checkOut: '',
    roomCategory: '',
    rooms: 1,
    adults: 2,
    children: 0,
    mealPlan: 'CP',
    b2bTariff: 0,
    totalAmount: 0,
    advanceReceived: 0,
    bookingStatus: 'Tentative' as BookingStatus,
    remarks: '',
  });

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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const hotel = hotels.find((h) => h.id === form.hotelId);
    if (!hotel || !form.customerName || !form.customerPhone || !form.checkIn || !form.checkOut) {
      setNotice('Please complete required booking fields.');
      return;
    }
    setSaving(true);
    try {
      const { bookingRef } = await createBooking(
        {
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          customerEmail: form.customerEmail || undefined,
          hotelId: hotel.id,
          hotelName: hotel.name,
          hotelLocation: hotel.location,
          checkIn: form.checkIn,
          checkOut: form.checkOut,
          roomCategory: form.roomCategory || undefined,
          rooms: Number(form.rooms) || 1,
          adults: Number(form.adults) || 1,
          children: Number(form.children) || 0,
          mealPlan: form.mealPlan,
          b2bTariff: Number(form.b2bTariff) || 0,
          totalAmount: Number(form.totalAmount) || 0,
          advanceReceived: Number(form.advanceReceived) || 0,
          bookingStatus: form.bookingStatus,
          remarks: form.remarks || undefined,
        },
        bookings,
      );
      setNotice(`Booking ${bookingRef} created.`);
      setShowCreate(false);
      await onRefresh();
    } catch (err) {
      setNotice(`Failed: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const openBooking = async (b: Booking) => {
    setSelected(b);
    try {
      setNotes(await fetchNotes('bookings', b.id));
    } catch {
      setNotes([]);
    }
  };

  const handleStatusUpdate = async (b: Booking, nextStatus: BookingStatus) => {
    await updateBooking(b.id, { bookingStatus: nextStatus });
    setNotice(`Booking ${b.bookingRef} marked as ${nextStatus}.`);
    await onRefresh();
    if (selected?.id === b.id) {
      setSelected({ ...b, bookingStatus: nextStatus });
    }
  };

  const handleDelete = async (b: Booking) => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete booking ${b.bookingRef}?`)) return;
    await deleteBooking(b.id, b.bookingRef);
    if (selected?.id === b.id) setSelected(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="border border-[#D6BD88] bg-white px-4 py-3 text-sm text-[#173D32]">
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
          className="bg-[#173D32] px-4 py-2 text-xs font-semibold text-[#F8F7F2]"
        >
          {showCreate ? 'Cancel' : 'New Booking'}
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="border border-[#173D32] bg-white p-6 space-y-4">
          <h2 className="font-serif-display text-2xl text-[#173D32]">Create Direct Booking</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <input required placeholder="Guest Name *" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input required placeholder="Guest Phone *" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Guest Email" type="email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <select required value={form.hotelId} onChange={(e) => setForm({ ...form, hotelId: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs">
              {hotels.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
            <input required type="date" aria-label="Check-in date" value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            <input required type="date" aria-label="Check-out date" value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            <input placeholder="Room Category" value={form.roomCategory} onChange={(e) => setForm({ ...form, roomCategory: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input type="number" min={1} placeholder="Rooms" value={form.rooms} onChange={(e) => setForm({ ...form, rooms: Number(e.target.value) })} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            <select value={form.mealPlan} onChange={(e) => setForm({ ...form, mealPlan: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs">
              <option value="EP">EP</option>
              <option value="CP">CP</option>
              <option value="MAP">MAP</option>
              <option value="AP">AP</option>
            </select>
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
          <button type="submit" disabled={saving} className="bg-[#173D32] px-6 py-2.5 text-xs font-semibold text-[#F8F7F2]">
            {saving ? 'Saving…' : 'Create Booking'}
          </button>
        </form>
      )}

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F8F7F2] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Booking Ref</th>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Hotel</th>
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
                <tr key={b.id} className="hover:bg-[#F8F7F2]/60">
                  <td className="px-4 py-3 font-mono text-[#173D32]">{b.bookingRef}</td>
                  <td className="px-4 py-3 font-medium">{b.customerName}</td>
                  <td className="px-4 py-3">{b.hotelName}</td>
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
                      className="inline-flex items-center gap-1 font-semibold text-[#173D32] hover:underline"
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
        <div className="border border-[#173D32] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2D9] pb-4">
            <div>
              <p className="font-mono text-xs text-[#8A7548]">{selected.bookingRef}</p>
              <h2 className="font-serif-display text-3xl text-[#173D32]">{selected.customerName}</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadBookingVoucherPDF(selected, settings)}
                className="bg-[#173D32] px-4 py-2 text-xs font-semibold text-[#F8F7F2]"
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
                    ? 'border-[#173D32] bg-[#173D32] text-[#F8F7F2]'
                    : 'border-[#E5E2D9] text-[#252A27] hover:border-[#173D32]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="space-y-3 border-t border-[#E5E2D9] pt-4">
            <h3 className="font-serif-display text-xl text-[#173D32]">Booking Notes</h3>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add internal booking note…"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="flex-1 border border-[#D9D5CA] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!noteText.trim()) return;
                  await addInternalNote('bookings', selected.id, noteText);
                  setNoteText('');
                  setNotes(await fetchNotes('bookings', selected.id));
                }}
                className="border border-[#173D32] px-4 py-2 text-xs font-semibold text-[#173D32]"
              >
                Add
              </button>
            </div>
            <div className="divide-y divide-[#E5E2D9] text-xs">
              {notes.map((n) => (
                <div key={n.id} className="py-2">
                  <p>{n.content}</p>
                  <p className="text-[11px] text-[#5A625D]">{n.authorName} · {formatTimestamp(n.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
