import React, { useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { createQuotation } from '../../lib/db';
import { downloadQuotationPDF } from '../../lib/exports';
import { calculateNights, formatCurrency } from '../../utils/hospitality';
import type {
  Enquiry,
  Hotel,
  Quotation,
  QuotationItem,
  SiteSettings,
} from '../../types/hospitality';

interface QuotationsModuleProps {
  quotations: Quotation[];
  enquiries: Enquiry[];
  hotels: Hotel[];
  settings: SiteSettings;
  onRefresh: () => void;
}

export function QuotationsModule({
  quotations,
  enquiries,
  hotels,
  settings,
  onRefresh,
}: QuotationsModuleProps) {
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [enquiryId, setEnquiryId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [hotelId, setHotelId] = useState(hotels[0]?.id || '');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [rooms, setRooms] = useState(1);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [mealPlan, setMealPlan] = useState('CP');
  const [validUntil, setValidUntil] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [inclusions, setInclusions] = useState('');
  const [exclusions, setExclusions] = useState('');
  const [items, setItems] = useState<QuotationItem[]>([
    { description: 'Room Stay Package', quantity: 1, unitPrice: 0, taxPercent: 12, lineTotal: 0 },
  ]);

  const prefillFromEnquiry = (id: string) => {
    setEnquiryId(id);
    const enq = enquiries.find((e) => e.id === id);
    if (!enq) return;
    setCustomerName(enq.customerName);
    setCustomerEmail(enq.email);
    setCustomerPhone(enq.mobileNumber);
    setHotelId(enq.hotelId || hotels[0]?.id || '');
    setCheckIn(enq.checkIn);
    setCheckOut(enq.checkOut);
    setRooms(enq.rooms);
    setAdults(enq.adults);
    setChildren(enq.children);
    setMealPlan(enq.mealPlan || 'CP');
  };

  const updateItem = (idx: number, patch: Partial<QuotationItem>) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const next = { ...it, ...patch };
        const base = next.quantity * next.unitPrice;
        next.lineTotal = Math.round(base * (1 + next.taxPercent / 100) * 100) / 100;
        return next;
      }),
    );
  };

  const subtotal = items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);
  const taxAmount = items.reduce(
    (sum, it) => sum + it.quantity * it.unitPrice * (it.taxPercent / 100),
    0,
  );
  const totalAmount = Math.max(0, Math.round((subtotal + taxAmount - discountAmount) * 100) / 100);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const selectedHotel = hotels.find((h) => h.id === hotelId);
    if (!customerName.trim() || !checkIn || !checkOut || !selectedHotel) {
      setError('Please complete guest name, property, and travel dates.');
      return;
    }
    setSaving(true);
    try {
      const nights = Math.max(1, calculateNights(checkIn, checkOut));
      await createQuotation({
        version: 1,
        enquiryId: enquiryId || undefined,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        hotelId: selectedHotel.id,
        hotelName: selectedHotel.name,
        checkIn,
        checkOut,
        nights,
        adults,
        children,
        rooms,
        mealPlan,
        subtotal: Math.round(subtotal * 100) / 100,
        taxAmount: Math.round(taxAmount * 100) / 100,
        discountAmount: Math.max(0, discountAmount),
        totalAmount,
        currency: 'INR',
        validUntil: validUntil || undefined,
        paymentTerms: settings.paymentTermsSummary,
        cancellationPolicy: settings.cancellationPolicySummary,
        inclusions: inclusions.trim() || undefined,
        exclusions: exclusions.trim() || undefined,
        status: 'Draft',
        items,
      });
      setShowForm(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save quotation.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-2xl text-[#123C32]">Quotations</h2>
          <p className="text-xs text-[#575F59]">
            Prepare branded hotel quotations with GST calculations and downloadable PDF proposals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 bg-[#123C32] px-4 py-2.5 text-xs font-semibold text-[#F7F4ED] hover:bg-[#174D3F]"
        >
          <Plus className="h-4 w-4" />
          {showForm ? 'Close Form' : 'New Quotation'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="space-y-5 border border-[#E3DDD0] bg-white p-6">
          {error && (
            <div role="alert" className="border border-[#9B2C2C]/30 bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#9B2C2C]">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#202622]">Prefill from Enquiry (optional)</label>
              <select
                value={enquiryId}
                onChange={(e) => prefillFromEnquiry(e.target.value)}
                className="mt-1 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3 py-2 text-xs"
              >
                <option value="">Select enquiry…</option>
                {enquiries.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.referenceNumber} — {e.customerName} ({e.hotelName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Guest Name *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Property *</label>
              <select
                value={hotelId}
                onChange={(e) => setHotelId(e.target.value)}
                className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              >
                {hotels.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Email</label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Phone</label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Check-in *</label>
              <input
                type="date"
                required
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Check-out *</label>
              <input
                type="date"
                required
                min={checkIn || undefined}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Rooms</label>
              <input
                type="number"
                min={1}
                value={rooms}
                onChange={(e) => setRooms(Number(e.target.value))}
                className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Adults / Children</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  value={adults}
                  onChange={(e) => setAdults(Number(e.target.value))}
                  aria-label="Adults"
                  className="w-full border border-[#D9D3C4] px-2 py-2 text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={children}
                  onChange={(e) => setChildren(Number(e.target.value))}
                  aria-label="Children"
                  className="w-full border border-[#D9D3C4] px-2 py-2 text-xs tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Meal Plan</label>
              <select
                value={mealPlan}
                onChange={(e) => setMealPlan(e.target.value)}
                className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              >
                <option value="EP">EP (Room Only)</option>
                <option value="CP">CP (Breakfast)</option>
                <option value="MAP">MAP (Breakfast + Dinner)</option>
                <option value="AP">AP (All Meals)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#202622]">Valid Until</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="border-t border-[#E3DDD0] pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#123C32]">Line Items</h3>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    { description: '', quantity: 1, unitPrice: 0, taxPercent: 12, lineTotal: 0 },
                  ])
                }
                className="text-xs font-semibold text-[#123C32] hover:underline"
              >
                + Add Line
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {items.map((it, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
                  <input
                    type="text"
                    placeholder="Description (e.g., Deluxe Room × 3 nights)"
                    value={it.description}
                    onChange={(e) => updateItem(idx, { description: e.target.value })}
                    className="sm:col-span-5 border border-[#D9D3C4] px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
                    className="sm:col-span-2 border border-[#D9D3C4] px-2 py-2 text-xs tabular-nums"
                    placeholder="Qty"
                  />
                  <input
                    type="number"
                    min={0}
                    value={it.unitPrice}
                    onChange={(e) => updateItem(idx, { unitPrice: Number(e.target.value) })}
                    className="sm:col-span-2 border border-[#D9D3C4] px-2 py-2 text-xs tabular-nums"
                    placeholder="Rate"
                  />
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={it.taxPercent}
                    onChange={(e) => updateItem(idx, { taxPercent: Number(e.target.value) })}
                    className="sm:col-span-1 border border-[#D9D3C4] px-2 py-2 text-xs tabular-nums"
                    placeholder="GST%"
                  />
                  <span className="sm:col-span-1 text-right text-xs font-medium tabular-nums">
                    {formatCurrency(it.lineTotal)}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove line"
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    disabled={items.length === 1}
                    className="sm:col-span-1 flex justify-end text-[#575F59] hover:text-[#9B2C2C] disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 border-t border-[#E3DDD0] pt-4">
            <div className="space-y-3">
              <textarea
                rows={2}
                placeholder="Inclusions"
                value={inclusions}
                onChange={(e) => setInclusions(e.target.value)}
                className="w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Exclusions"
                value={exclusions}
                onChange={(e) => setExclusions(e.target.value)}
                className="w-full border border-[#D9D3C4] px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-2 text-xs bg-[#F7F4ED] p-4">
              <div className="flex justify-between">
                <span className="text-[#575F59]">Subtotal</span>
                <span className="tabular-nums font-medium">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#575F59]">Taxes &amp; GST</span>
                <span className="tabular-nums font-medium">{formatCurrency(taxAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <label htmlFor="qt-discount" className="text-[#575F59]">Discount (INR)</label>
                <input
                  id="qt-discount"
                  type="number"
                  min={0}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Number(e.target.value))}
                  className="w-28 border border-[#D9D3C4] bg-white px-2 py-1 text-right tabular-nums"
                />
              </div>
              <div className="flex justify-between border-t border-[#E3DDD0] pt-2 text-sm font-semibold text-[#123C32]">
                <span>Total Quotation</span>
                <span className="tabular-nums">{formatCurrency(totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="border border-[#E3DDD0] px-5 py-2.5 text-xs font-semibold text-[#202622]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-[#123C32] px-6 py-2.5 text-xs font-semibold text-[#F7F4ED] hover:bg-[#174D3F] disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Create Quotation'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto border border-[#E3DDD0] bg-white">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E3DDD0] bg-[#F7F4ED]/60 text-[#575F59]">
              <th className="px-4 py-3 font-semibold">Reference</th>
              <th className="px-4 py-3 font-semibold">Guest</th>
              <th className="px-4 py-3 font-semibold">Property</th>
              <th className="px-4 py-3 font-semibold">Stay Dates</th>
              <th className="px-4 py-3 font-semibold text-right">Total</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DDD0]">
            {quotations.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-[#575F59]">
                  No quotations created yet.
                </td>
              </tr>
            ) : (
              quotations.map((q) => (
                <tr key={q.id}>
                  <td className="px-4 py-3 font-mono text-[#123C32]">
                    {q.quotationRef} v{q.version}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#202622]">{q.customerName}</p>
                    <p className="text-[11px] text-[#575F59]">{q.customerPhone || q.customerEmail || '—'}</p>
                  </td>
                  <td className="px-4 py-3">{q.hotelName}</td>
                  <td className="px-4 py-3 text-[#575F59]">
                    {q.checkIn} to {q.checkOut} · {q.nights}n
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatCurrency(q.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-[#123C32] font-medium">{q.status}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => downloadQuotationPDF(q, settings)}
                      className="inline-flex items-center gap-1 border border-[#E3DDD0] px-2.5 py-1.5 font-semibold text-[#123C32] hover:border-[#123C32]"
                    >
                      <Download className="h-3 w-3" />
                      PDF
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
