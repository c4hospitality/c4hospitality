import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { saveHotelSettlement } from '../../lib/db';
import { downloadSettlementStatementPDF } from '../../lib/exports';
import { formatCurrency } from '../../utils/hospitality';
import type {
  Booking,
  Hotel,
  HotelSettlement,
  Payment,
  SiteSettings,
} from '../../types/hospitality';

interface SettlementsModuleProps {
  hotels: Hotel[];
  bookings: Booking[];
  payments: Payment[];
  settlements: HotelSettlement[];
  settings: SiteSettings;
  onRefresh: () => void;
}

export function SettlementsModule({
  hotels,
  bookings,
  payments,
  settlements,
  settings,
  onRefresh,
}: SettlementsModuleProps) {
  const [hotelId, setHotelId] = useState(hotels[0]?.id || '');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [commissionPercent, setCommissionPercent] = useState(
    settings.defaultCommissionPercent ?? 15,
  );
  const [additionalCharges, setAdditionalCharges] = useState(0);
  const [amountPaid, setAmountPaid] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selectedHotel = hotels.find((h) => h.id === hotelId);

  const computed = useMemo(() => {
    const matchedBookings = bookings.filter((b) => {
      if (b.hotelId !== hotelId) return false;
      if (b.bookingStatus === 'Cancelled') return false;
      if (periodStart && b.checkIn < periodStart) return false;
      if (periodEnd && b.checkIn > periodEnd) return false;
      return true;
    });
    const bookingIds = new Set(matchedBookings.map((b) => b.id));
    const grossBookingValue = matchedBookings.reduce((s, b) => s + b.totalAmount, 0);
    const refundsDeducted = payments
      .filter((p) => bookingIds.has(p.bookingId) && p.paymentType === 'Refund')
      .reduce((s, p) => s + p.amount, 0);
    const commissionAmount = Math.round(grossBookingValue * (commissionPercent / 100) * 100) / 100;
    const netHotelPayable = Math.max(
      0,
      Math.round((grossBookingValue - commissionAmount - refundsDeducted - additionalCharges) * 100) / 100,
    );
    const outstandingAmount = Math.max(0, Math.round((netHotelPayable - amountPaid) * 100) / 100);
    const status: HotelSettlement['status'] =
      amountPaid <= 0
        ? 'Pending'
        : outstandingAmount === 0
          ? 'Settled'
          : 'Partially Paid';
    return {
      count: matchedBookings.length,
      grossBookingValue,
      commissionAmount,
      refundsDeducted,
      netHotelPayable,
      outstandingAmount,
      status,
    };
  }, [bookings, payments, hotelId, periodStart, periodEnd, commissionPercent, additionalCharges, amountPaid]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!hotelId || !periodStart || !periodEnd) {
      setError('Select a hotel and settlement period.');
      return;
    }
    setSaving(true);
    try {
      await saveHotelSettlement({
        hotelId,
        hotelName: selectedHotel?.name,
        periodStart,
        periodEnd,
        grossBookingValue: computed.grossBookingValue,
        commissionAmount: computed.commissionAmount,
        refundsDeducted: computed.refundsDeducted,
        additionalCharges,
        netHotelPayable: computed.netHotelPayable,
        amountPaid,
        outstandingAmount: computed.outstandingAmount,
        status: computed.status,
        notes: notes.trim() || undefined,
      });
      setNotes('');
      setAmountPaid(0);
      setAdditionalCharges(0);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settlement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif-display text-2xl text-[#101D3A]">Hotel Settlements</h2>
        <p className="text-xs text-[#575F59]">
          Compute commission deductions, refunds, net payable balances, and export partner settlement statements.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5 border border-[#E3DDD0] bg-white p-6">
        {error && (
          <div role="alert" className="border border-[#9B2C2C]/30 bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#9B2C2C]">
            {error}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-[#202622]">Partner Hotel *</label>
            <select
              value={hotelId}
              onChange={(e) => {
                setHotelId(e.target.value);
                const h = hotels.find((x) => x.id === e.target.value);
                if (h?.commissionPercent !== undefined) setCommissionPercent(h.commissionPercent);
              }}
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
            <label className="block text-xs font-medium text-[#202622]">Period Start *</label>
            <input
              type="date"
              required
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#202622]">Period End *</label>
            <input
              type="date"
              required
              min={periodStart || undefined}
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#202622]">Commission %</label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(Number(e.target.value))}
              className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#202622]">Additional Charges</label>
            <input
              type="number"
              min={0}
              value={additionalCharges}
              onChange={(e) => setAdditionalCharges(Number(e.target.value))}
              className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#202622]">Amount Paid to Hotel</label>
            <input
              type="number"
              min={0}
              value={amountPaid}
              onChange={(e) => setAmountPaid(Number(e.target.value))}
              className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#202622]">Settlement Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="UTR reference or adjustment note"
              className="mt-1 w-full border border-[#D9D3C4] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid gap-4 border-t border-[#E3DDD0] pt-4 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <p className="text-[#575F59]">Bookings</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#101D3A]">{computed.count}</p>
          </div>
          <div>
            <p className="text-[#575F59]">Gross Value</p>
            <p className="mt-1 text-base font-semibold tabular-nums">{formatCurrency(computed.grossBookingValue)}</p>
          </div>
          <div>
            <p className="text-[#575F59]">Commission</p>
            <p className="mt-1 text-base font-semibold tabular-nums">{formatCurrency(computed.commissionAmount)}</p>
          </div>
          <div>
            <p className="text-[#575F59]">Refunds</p>
            <p className="mt-1 text-base font-semibold tabular-nums">{formatCurrency(computed.refundsDeducted)}</p>
          </div>
          <div>
            <p className="text-[#575F59]">Net Payable</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#101D3A]">{formatCurrency(computed.netHotelPayable)}</p>
          </div>
          <div>
            <p className="text-[#575F59]">Outstanding</p>
            <p className="mt-1 text-base font-semibold tabular-nums">{formatCurrency(computed.outstandingAmount)}</p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-[#101D3A] px-6 py-2.5 text-xs font-semibold text-[#F7F4ED] hover:bg-[#182B52] disabled:opacity-60"
          >
            {saving ? 'Recording…' : 'Record Settlement'}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto border border-[#E3DDD0] bg-white">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E3DDD0] bg-[#F7F4ED]/60 text-[#575F59]">
              <th className="px-4 py-3 font-semibold">Ref</th>
              <th className="px-4 py-3 font-semibold">Hotel</th>
              <th className="px-4 py-3 font-semibold">Period</th>
              <th className="px-4 py-3 font-semibold text-right">Net Payable</th>
              <th className="px-4 py-3 font-semibold text-right">Paid</th>
              <th className="px-4 py-3 font-semibold text-right">Outstanding</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DDD0]">
            {settlements.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[#575F59]">
                  No hotel settlements recorded yet.
                </td>
              </tr>
            ) : (
              settlements.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-mono text-[#101D3A]">{s.settlementRef}</td>
                  <td className="px-4 py-3 font-medium">{s.hotelName || s.hotelId}</td>
                  <td className="px-4 py-3 text-[#575F59]">
                    {s.periodStart} to {s.periodEnd}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(s.netHotelPayable)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(s.amountPaid)}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatCurrency(s.outstandingAmount)}
                  </td>
                  <td className="px-4 py-3 font-medium">{s.status}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => downloadSettlementStatementPDF(s, settings)}
                      className="inline-flex items-center gap-1 border border-[#E3DDD0] px-2.5 py-1.5 font-semibold text-[#101D3A] hover:border-[#101D3A]"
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
