import React, { useMemo, useState } from 'react';
import {
  addInternalNote,
  createBooking,
  deleteEnquiry,
  fetchNotes,
  formatTimestamp,
  updateEnquiry,
} from '../../lib/db';
import { buildWhatsAppUrl, calculateStayTariff } from '../../utils/hospitality';
import type {
  Booking,
  Enquiry,
  EnquiryStatus,
  Hotel,
  HotelRate,
  InternalNote,
  RoomCategory,
  StaffProfile,
} from '../../types/hospitality';

const STATUSES: EnquiryStatus[] = [
  'New',
  'Contacted',
  'Quotation Sent',
  'Follow-up Required',
  'Converted',
  'Lost',
];

interface EnquiriesModuleProps {
  enquiries: Enquiry[];
  bookings: Booking[];
  hotels: Hotel[];
  rooms: RoomCategory[];
  rates: HotelRate[];
  staff: StaffProfile[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}

export function EnquiriesModule({
  enquiries,
  hotels,
  rooms,
  rates,
  staff,
  isAdmin,
  onRefresh,
}: EnquiriesModuleProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [hotelFilter, setHotelFilter] = useState<string>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [notes, setNotes] = useState<InternalNote[]>([]);
  const [noteText, setNoteText] = useState('');
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('New');
  const [editFollowUp, setEditFollowUp] = useState('');
  const [editAssigned, setEditAssigned] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [converting, setConverting] = useState(false);
  const [convertRoomId, setConvertRoomId] = useState('');
  const [convertTotal, setConvertTotal] = useState('0');
  const [convertAdvance, setConvertAdvance] = useState('0');
  const [convertB2b, setConvertB2b] = useState('0');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return enquiries.filter((e) => {
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (hotelFilter !== 'All' && e.hotelId !== hotelFilter) return false;
      if (dateFrom && e.checkIn < dateFrom) return false;
      if (q) {
        const hay = `${e.referenceNumber} ${e.customerName} ${e.mobileNumber} ${e.email} ${e.hotelName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, searchTerm, statusFilter, hotelFilter, dateFrom]);

  const openEnquiry = async (enq: Enquiry) => {
    setSelected(enq);
    setEditStatus(enq.status);
    setEditFollowUp(enq.followUpDate || '');
    setEditAssigned(enq.assignedStaffName || '');
    setEditRemarks(enq.remarks || '');
    const hotelRooms = rooms.filter((r) => r.hotelId === enq.hotelId && r.isActive);
    const matchedRoom =
      hotelRooms.find((r) => r.name.toLowerCase() === (enq.roomCategory || '').toLowerCase()) || hotelRooms[0];
    setConvertRoomId(matchedRoom?.id || '');
    setConverting(false);
    setNotice('');
    try {
      const list = await fetchNotes('enquiries', enq.id);
      setNotes(list);
    } catch {
      setNotes([]);
    }
  };

  const handleSaveChanges = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const staffMatch = staff.find((s) => s.displayName === editAssigned);
      await updateEnquiry(selected.id, {
        status: editStatus,
        followUpDate: editFollowUp || undefined,
        assignedStaffId: staffMatch?.uid,
        assignedStaffName: editAssigned || undefined,
        remarks: editRemarks || undefined,
      });
      setNotice('Enquiry updated.');
      await onRefresh();
    } catch (err) {
      setNotice(`Update failed: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async () => {
    if (!selected || !noteText.trim()) return;
    setSaving(true);
    try {
      await addInternalNote('enquiries', selected.id, noteText);
      setNoteText('');
      setNotes(await fetchNotes('enquiries', selected.id));
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async () => {
    if (!selected) return;
    const hotelRooms = rooms.filter((r) => r.hotelId === selected.hotelId && r.isActive);
    const selectedRoom = hotelRooms.find((r) => r.id === convertRoomId);
    if (!selectedRoom) {
      setNotice('Please select a room category before converting to booking.');
      return;
    }
    setSaving(true);
    try {
      const hotel = hotels.find((h) => h.id === selected.hotelId);
      const { bookingRef } = await createBooking({
        enquiryId: selected.id,
        customerName: selected.customerName,
        customerPhone: selected.mobileNumber,
        customerWhatsapp: selected.whatsappNumber,
        customerEmail: selected.email,
        hotelId: selected.hotelId,
        hotelName: selected.hotelName,
        hotelLocation: hotel?.location || '',
        roomId: selectedRoom.id,
        roomCategory: selectedRoom.name,
        checkIn: selected.checkIn,
        checkOut: selected.checkOut,
        rooms: selected.rooms,
        adults: selected.adults,
        children: selected.children,
        mealPlan: selected.mealPlan,
        b2bTariff: Number(convertB2b) || 0,
        totalAmount: Number(convertTotal) || 0,
        advanceReceived: Number(convertAdvance) || 0,
        bookingStatus: Number(convertAdvance) > 0 ? 'Confirmed' : 'Tentative',
        remarks: selected.specialRequests || selected.remarks,
      });
      setNotice(`Converted to booking ${bookingRef} with inventory lock.`);
      setConverting(false);
      setSelected(null);
      await onRefresh();
    } catch (err) {
      setNotice(`Conversion failed: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleEstimateConversionTariff = () => {
    if (!selected) return;
    const selectedRoom = rooms.find((r) => r.id === convertRoomId);
    const rate = rates.find(
      (rt) =>
        rt.hotelId === selected.hotelId &&
        (!selectedRoom ||
          rt.roomCategoryId === selectedRoom.id ||
          rt.roomCategoryName.toLowerCase() === selectedRoom.name.toLowerCase()) &&
        rt.validFrom <= selected.checkIn &&
        rt.validUntil >= selected.checkIn,
    );
    if (!rate) {
      setNotice('No active B2B contract rate matches this enquiry date and room.');
      return;
    }
    const calc = calculateStayTariff({
      checkIn: selected.checkIn,
      checkOut: selected.checkOut,
      rooms: selected.rooms,
      weekdayRate: rate.weekdayRate,
      weekendRate: rate.weekendRate,
      extraBeds: 0,
      extraBedRate: rate.extraBedRate || 0,
      taxPercent: rate.taxPercent,
    });
    const markupFactor = 1 + (rate.agentMarkupPercent ?? 10) / 100;
    setConvertB2b(String(Math.round(calc.grandTotal)));
    setConvertTotal(String(Math.round(calc.grandTotal * markupFactor)));
    setNotice(`Estimated tariff from ${rate.season} rate.`);
  };

  const handleDelete = async (enq: Enquiry) => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete enquiry ${enq.referenceNumber} permanently?`)) return;
    await deleteEnquiry(enq.id, enq.referenceNumber);
    if (selected?.id === enq.id) setSelected(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="border border-[#C6A66B] bg-white px-4 py-3 text-sm text-[#174D3F]">
          {notice}
        </div>
      )}

      {/* Search & Filters */}
      <div className="grid gap-3 border border-[#E5E2D9] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="search"
          aria-label="Search enquiries"
          placeholder="Search reference, guest, phone…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="border border-[#D9D5CA] px-3 py-2 text-xs"
        />
        <select
          aria-label="Filter by enquiry status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#D9D5CA] px-3 py-2 text-xs"
        >
          <option value="All">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filter by hotel"
          value={hotelFilter}
          onChange={(e) => setHotelFilter(e.target.value)}
          className="border border-[#D9D5CA] px-3 py-2 text-xs"
        >
          <option value="All">All Hotels</option>
          {hotels.map((h) => (
            <option key={h.id} value={h.id}>{h.name}</option>
          ))}
        </select>
        <input
          type="date"
          aria-label="Filter check-in from date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums"
        />
      </div>

      {/* Table */}
      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F7F4ED] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Enquiry ID</th>
              <th className="px-4 py-3">Received</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Mobile</th>
              <th className="px-4 py-3">Hotel</th>
              <th className="px-4 py-3">Stay</th>
              <th className="px-4 py-3 text-right">Rooms / Guests</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Staff / Follow-up</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-[#5A625D]">
                  No enquiries match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((enq) => (
                <tr key={enq.id} className="hover:bg-[#F7F4ED]/60">
                  <td className="px-4 py-3 font-mono text-[#174D3F]">{enq.referenceNumber}</td>
                  <td className="px-4 py-3 tabular-nums text-[#5A625D]">{formatTimestamp(enq.createdAt)}</td>
                  <td className="px-4 py-3 font-medium">{enq.customerName}</td>
                  <td className="px-4 py-3 tabular-nums">{enq.mobileNumber}</td>
                  <td className="px-4 py-3">{enq.hotelName}</td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                    {enq.checkIn} → {enq.checkOut}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {enq.rooms}R · {enq.adults}A/{enq.children}C
                  </td>
                  <td className="px-4 py-3 font-medium text-[#174D3F]">{enq.status}</td>
                  <td className="px-4 py-3 text-[#5A625D]">
                    {enq.assignedStaffName || 'Unassigned'}
                    {enq.followUpDate ? ` · ${enq.followUpDate}` : ''}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                    <button
                      type="button"
                      onClick={() => openEnquiry(enq)}
                      className="font-semibold text-[#174D3F] hover:underline"
                    >
                      Manage
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDelete(enq)}
                        className="text-[#9B2C2C] hover:underline"
                      >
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

      {/* Selected Enquiry Drawer/Panel */}
      {selected && (
        <div className="border border-[#174D3F] bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E2D9] pb-4">
            <div>
              <p className="font-mono text-xs text-[#8A7548]">{selected.referenceNumber}</p>
              <h2 className="font-serif-display text-3xl text-[#174D3F]">{selected.customerName}</h2>
              <p className="mt-1 text-xs text-[#5A625D]">
                {selected.hotelName} · {selected.checkIn} to {selected.checkOut} · {selected.rooms} room(s) · {selected.adults} adults · {selected.children} children
              </p>
              <p className="mt-1 text-xs text-[#202622]">
                Mobile: {selected.mobileNumber} · Email: {selected.email}
                {selected.whatsappNumber ? ` · WhatsApp: ${selected.whatsappNumber}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {buildWhatsAppUrl(
                selected.whatsappNumber || selected.mobileNumber,
                `Hello ${selected.customerName}, regarding your C4 Hospitality enquiry ${selected.referenceNumber} for ${selected.hotelName}.`,
              ) && (
                <a
                  href={buildWhatsAppUrl(
                    selected.whatsappNumber || selected.mobileNumber,
                    `Hello ${selected.customerName}, regarding your C4 Hospitality enquiry ${selected.referenceNumber} for ${selected.hotelName}.`,
                  )!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-[#174D3F] px-3 py-2 text-xs font-semibold text-[#174D3F]"
                >
                  WhatsApp Guest
                </a>
              )}
              {selected.status !== 'Converted' && (
                <button
                  type="button"
                  onClick={() => setConverting((prev) => !prev)}
                  className="bg-[#C6A66B] px-4 py-2 text-xs font-semibold text-[#123C32]"
                >
                  Convert to Booking
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="border border-[#E5E2D9] px-3 py-2 text-xs"
              >
                Close
              </button>
            </div>
          </div>

          {selected.specialRequests && (
            <p className="text-sm text-[#202622]">
              <span className="font-semibold">Guest Request:</span> {selected.specialRequests}
            </p>
          )}

          {converting && (
            <div className="border border-[#C6A66B] bg-[#F7F4ED] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif-display text-2xl text-[#174D3F]">Convert Enquiry to Booking</h3>
                <button
                  type="button"
                  onClick={handleEstimateConversionTariff}
                  className="border border-[#174D3F] bg-white px-3 py-1.5 text-xs font-semibold text-[#174D3F]"
                >
                  Estimate From B2B Rate
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium">Room Category *</label>
                  <select
                    required
                    value={convertRoomId}
                    onChange={(e) => setConvertRoomId(e.target.value)}
                    className="mt-1 w-full border border-[#D9D5CA] bg-white px-3 py-2 text-xs"
                  >
                    <option value="">Select Room…</option>
                    {rooms
                      .filter((r) => r.hotelId === selected.hotelId && r.isActive)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.totalInventory} total)
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium">Confidential B2B Tariff (INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={convertB2b}
                    onChange={(e) => setConvertB2b(e.target.value)}
                    className="mt-1 w-full border border-[#D9D5CA] bg-white px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Total Guest Amount (INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={convertTotal}
                    onChange={(e) => setConvertTotal(e.target.value)}
                    className="mt-1 w-full border border-[#D9D5CA] bg-white px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Advance Received (INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={convertAdvance}
                    onChange={(e) => setConvertAdvance(e.target.value)}
                    className="mt-1 w-full border border-[#D9D5CA] bg-white px-3 py-2 text-xs tabular-nums"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={saving || !convertRoomId}
                onClick={handleConvert}
                className="bg-[#174D3F] px-5 py-2.5 text-xs font-semibold text-[#F7F4ED] disabled:opacity-50"
              >
                {saving ? 'Converting…' : 'Confirm & Lock Inventory'}
              </button>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <h3 className="font-serif-display text-xl text-[#174D3F]">Update Enquiry</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)}
                    className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium">Follow-up Date</label>
                  <input
                    type="date"
                    value={editFollowUp}
                    onChange={(e) => setEditFollowUp(e.target.value)}
                    className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium">Assigned Staff</label>
                  <input
                    type="text"
                    list="staff-options"
                    value={editAssigned}
                    onChange={(e) => setEditAssigned(e.target.value)}
                    placeholder="Select or enter staff name"
                    className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs"
                  />
                  <datalist id="staff-options">
                    {staff.map((s) => (
                      <option key={s.uid} value={s.displayName} />
                    ))}
                  </datalist>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium">Remarks</label>
                  <textarea
                    rows={3}
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveChanges}
                className="bg-[#174D3F] px-5 py-2 text-xs font-semibold text-[#F7F4ED]"
              >
                Save Changes
              </button>
            </div>

            <div className="space-y-4">
              <h3 className="font-serif-display text-xl text-[#174D3F]">Internal Notes</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add an internal follow-up note…"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="flex-1 border border-[#D9D5CA] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={saving || !noteText.trim()}
                  onClick={handleAddNote}
                  className="border border-[#174D3F] px-4 py-2 text-xs font-semibold text-[#174D3F]"
                >
                  Add
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto divide-y divide-[#E5E2D9] border-t border-[#E5E2D9]">
                {notes.length === 0 ? (
                  <p className="py-4 text-xs text-[#5A625D]">No internal notes yet.</p>
                ) : (
                  notes.map((n) => (
                    <div key={n.id} className="py-2.5 text-xs">
                      <p className="text-[#202622]">{n.content}</p>
                      <p className="mt-1 text-[11px] text-[#5A625D]">
                        {n.authorName} · {formatTimestamp(n.createdAt)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
