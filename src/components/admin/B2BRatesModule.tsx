import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { deleteHotelRate, saveHotelRate } from '../../lib/db';
import { exportRowsToExcel, exportTableToPDF } from '../../lib/exports';
import { calculateStayTariff, formatCurrency } from '../../utils/hospitality';
import type { Hotel, HotelRate, RoomCategory } from '../../types/hospitality';

export function B2BRatesModule({
  hotels,
  rooms,
  rates,
  isAdmin,
  onRefresh,
}: {
  hotels: Hotel[];
  rooms: RoomCategory[];
  rates: HotelRate[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [hotelFilter, setHotelFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editing, setEditing] = useState<Partial<HotelRate> | null>(null);
  const [bulkPct, setBulkPct] = useState('');
  const [notice, setNotice] = useState('');

  // Quick confidential tariff calculator
  const [calcRateId, setCalcRateId] = useState('');
  const [calcIn, setCalcIn] = useState('');
  const [calcOut, setCalcOut] = useState('');
  const [calcRooms, setCalcRooms] = useState(1);
  const [calcExtraBeds, setCalcExtraBeds] = useState(0);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rates.filter((r) => {
      if (hotelFilter !== 'All' && r.hotelId !== hotelFilter) return false;
      if (!q) return true;
      return (
        (r.hotelName || '').toLowerCase().includes(q) ||
        r.roomCategoryName.toLowerCase().includes(q) ||
        r.season.toLowerCase().includes(q) ||
        r.mealPlan.toLowerCase().includes(q)
      );
    });
  }, [rates, hotelFilter, searchQuery]);

  const calcRate = rates.find((r) => r.id === calcRateId);
  const calcResult = calcRate
    ? calculateStayTariff({
        checkIn: calcIn,
        checkOut: calcOut,
        rooms: calcRooms,
        weekdayRate: calcRate.weekdayRate,
        weekendRate: calcRate.weekendRate,
        extraBeds: calcExtraBeds,
        extraBedRate: calcRate.extraBedRate || 0,
        taxPercent: calcRate.taxPercent,
      })
    : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.hotelId || !editing.roomCategoryName) return;
    const h = hotels.find((x) => x.id === editing.hotelId);
    try {
      await saveHotelRate({
        id: editing.id,
        hotelId: editing.hotelId,
        hotelName: h?.name || editing.hotelName,
        roomCategoryId: editing.roomCategoryId,
        roomCategoryName: editing.roomCategoryName,
        season: editing.season || 'Standard',
        validFrom: editing.validFrom || '',
        validUntil: editing.validUntil || '',
        singleRate: editing.singleRate,
        weekdayRate: Number(editing.weekdayRate) || 0,
        weekendRate: Number(editing.weekendRate) || 0,
        tripleRate: editing.tripleRate,
        mealPlan: editing.mealPlan || 'CP',
        extraBedRate: editing.extraBedRate,
        adultSupplement: editing.adultSupplement,
        peakSupplement: editing.peakSupplement,
        galaDinnerSupplement: editing.galaDinnerSupplement,
        childWithBedRate: editing.childWithBedRate,
        childWithoutBedRate: editing.childWithoutBedRate,
        agentMarkupPercent: Number(editing.agentMarkupPercent ?? 10),
        taxPercent: Number(editing.taxPercent) || 0,
        currency: editing.currency || 'INR',
        specialConditions: editing.specialConditions,
        remarks: editing.remarks,
        approvalStatus: editing.approvalStatus || 'approved',
      });
      setNotice('Confidential B2B rate saved (change logged to rate history).');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setNotice(`Error: ${err instanceof Error ? err.message : 'Unable to save B2B rate.'}`);
    }
  };

  const handleBulkUpdate = async () => {
    const pct = Number(bulkPct);
    if (!isAdmin || Number.isNaN(pct) || pct === 0 || filtered.length === 0) return;
    if (!window.confirm(`Apply ${pct > 0 ? '+' : ''}${pct}% adjustment to ${filtered.length} visible B2B rates?`)) return;
    const factor = 1 + pct / 100;
    for (const r of filtered) {
      await saveHotelRate({
        ...r,
        weekdayRate: Math.round(r.weekdayRate * factor),
        weekendRate: Math.round(r.weekendRate * factor),
      });
    }
    setBulkPct('');
    setNotice(`Bulk adjustment of ${pct}% applied to ${filtered.length} rates.`);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#D4B569] bg-[#101D3A] px-5 py-4 text-[#F7F4ED]">
        <div className="flex items-center gap-3">
          <Lock className="h-5 w-5 text-[#D4B569] shrink-0" />
          <p className="text-xs leading-relaxed">
            <strong className="text-[#D4B569]">Confidential B2B Contracts:</strong> Supplier rates stored here are strictly protected by database security rules and are never exposed on the public website or guest vouchers.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              void exportRowsToExcel(
                'c4-confidential-b2b-rates',
                'B2B Rates',
                filtered.map((r) => ({
                  Hotel: r.hotelName || r.hotelId,
                  RoomCategory: r.roomCategoryName,
                  Season: r.season,
                  ValidFrom: r.validFrom,
                  ValidUntil: r.validUntil,
                  MealPlan: r.mealPlan,
                  WeekdayRate: r.weekdayRate,
                  WeekendRate: r.weekendRate,
                  ExtraBed: r.extraBedRate ?? '',
                  ChildWithBed: r.childWithBedRate ?? '',
                  ChildWithoutBed: r.childWithoutBedRate ?? '',
                  TaxPercent: r.taxPercent,
                  Conditions: r.specialConditions ?? '',
                })),
              ).catch((err) => setNotice(`Error: ${err instanceof Error ? err.message : 'Excel export failed.'}`));
            }}
            className="border border-[#D4B569]/60 px-3 py-1.5 text-xs text-[#D4B569]"
          >
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => {
              void exportTableToPDF(
                'c4-confidential-b2b-rates',
                'Confidential B2B Rate Sheet',
                'Internal C4 Hospitality Use Only',
                ['Hotel', 'Room', 'Season', 'Validity', 'Plan', 'Weekday', 'Weekend', 'Tax %'],
                filtered.map((r) => [
                  r.hotelName || r.hotelId,
                  r.roomCategoryName,
                  r.season,
                  `${r.validFrom} to ${r.validUntil}`,
                  r.mealPlan,
                  r.weekdayRate,
                  r.weekendRate,
                  `${r.taxPercent}%`,
                ]),
              ).catch((err) => setNotice(`Error: ${err instanceof Error ? err.message : 'PDF export failed.'}`));
            }}
            className="border border-[#F7F4ED]/40 px-3 py-1.5 text-xs text-[#F7F4ED]"
          >
            Export PDF
          </button>
        </div>
      </div>

      {notice && <div className="border border-[#D4B569] bg-white px-4 py-3 text-sm text-[#182B52]">{notice}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5E2D9] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <select value={hotelFilter} onChange={(e) => setHotelFilter(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs">
            <option value="All">All Hotels</option>
            {hotels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
          <input
            type="search"
            placeholder="Search room, season, meal…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-52 border border-[#D9D5CA] px-3 py-2 text-xs"
          />
          {isAdmin && (
            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder="Bulk % (+/-)"
                value={bulkPct}
                onChange={(e) => setBulkPct(e.target.value)}
                className="w-28 border border-[#D9D5CA] px-2.5 py-2 text-xs tabular-nums"
              />
              <button type="button" onClick={handleBulkUpdate} className="border border-[#182B52] px-3 py-2 text-xs font-semibold text-[#182B52]">
                Apply Bulk
              </button>
            </div>
          )}
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                hotelId: hotels[0]?.id || '',
                roomCategoryName: '',
                season: 'Peak Season',
                validFrom: '',
                validUntil: '',
                weekdayRate: 0,
                weekendRate: 0,
                mealPlan: 'CP',
                taxPercent: 12,
                currency: 'INR',
              })
            }
            className="bg-[#182B52] px-4 py-2 text-xs font-semibold text-[#F7F4ED]"
          >
            Add B2B Rate
          </button>
        )}
      </div>

      {editing && (
        <form onSubmit={handleSave} className="border border-[#182B52] bg-white p-6 space-y-4">
          <h2 className="font-serif-display text-2xl text-[#182B52]">
            {editing.id ? 'Edit B2B Rate' : 'New Confidential B2B Rate'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <select required value={editing.hotelId || ''} onChange={(e) => setEditing({ ...editing, hotelId: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs">
              {hotels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
            <input
              required
              list="rate-room-cats"
              placeholder="Room Category *"
              value={editing.roomCategoryName || ''}
              onChange={(e) => setEditing({ ...editing, roomCategoryName: e.target.value })}
              className="border border-[#D9D5CA] px-3 py-2 text-xs"
            />
            <datalist id="rate-room-cats">
              {rooms.filter((r) => r.hotelId === editing.hotelId).map((r) => (
                <option key={r.id} value={r.name} />
              ))}
            </datalist>
            <input required placeholder="Season *" value={editing.season || ''} onChange={(e) => setEditing({ ...editing, season: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <select value={editing.mealPlan || 'CP'} onChange={(e) => setEditing({ ...editing, mealPlan: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs">
              <option value="EP">EP</option>
              <option value="CP">CP</option>
              <option value="MAP">MAP</option>
              <option value="AP">AP</option>
            </select>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Valid From *</label>
              <input required type="date" value={editing.validFrom || ''} onChange={(e) => setEditing({ ...editing, validFrom: e.target.value })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Valid Until *</label>
              <input required type="date" value={editing.validUntil || ''} onChange={(e) => setEditing({ ...editing, validUntil: e.target.value })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Weekday Rate (INR) *</label>
              <input required type="number" min={0} value={editing.weekdayRate ?? 0} onChange={(e) => setEditing({ ...editing, weekdayRate: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Weekend Rate (INR) *</label>
              <input required type="number" min={0} value={editing.weekendRate ?? 0} onChange={(e) => setEditing({ ...editing, weekendRate: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Single Rate</label>
              <input type="number" min={0} value={editing.singleRate ?? ''} onChange={(e) => setEditing({ ...editing, singleRate: e.target.value ? Number(e.target.value) : undefined })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Triple Rate</label>
              <input type="number" min={0} value={editing.tripleRate ?? ''} onChange={(e) => setEditing({ ...editing, tripleRate: e.target.value ? Number(e.target.value) : undefined })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Extra Bed Rate</label>
              <input type="number" min={0} value={editing.extraBedRate ?? ''} onChange={(e) => setEditing({ ...editing, extraBedRate: e.target.value ? Number(e.target.value) : undefined })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Adult Supplement</label>
              <input type="number" min={0} value={editing.adultSupplement ?? ''} onChange={(e) => setEditing({ ...editing, adultSupplement: e.target.value ? Number(e.target.value) : undefined })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Child With Bed</label>
              <input type="number" min={0} value={editing.childWithBedRate ?? ''} onChange={(e) => setEditing({ ...editing, childWithBedRate: e.target.value ? Number(e.target.value) : undefined })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Child Without Bed</label>
              <input type="number" min={0} value={editing.childWithoutBedRate ?? ''} onChange={(e) => setEditing({ ...editing, childWithoutBedRate: e.target.value ? Number(e.target.value) : undefined })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Peak Supplement</label>
              <input type="number" min={0} value={editing.peakSupplement ?? ''} onChange={(e) => setEditing({ ...editing, peakSupplement: e.target.value ? Number(e.target.value) : undefined })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Gala Dinner Supplement</label>
              <input type="number" min={0} value={editing.galaDinnerSupplement ?? ''} onChange={(e) => setEditing({ ...editing, galaDinnerSupplement: e.target.value ? Number(e.target.value) : undefined })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">B2B Agent Markup %</label>
              <input type="number" min={0} max={200} step="0.5" value={editing.agentMarkupPercent ?? 10} onChange={(e) => setEditing({ ...editing, agentMarkupPercent: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Applicable Tax %</label>
              <input required type="number" min={0} max={100} value={editing.taxPercent ?? 0} onChange={(e) => setEditing({ ...editing, taxPercent: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Approval Status</label>
              <select value={editing.approvalStatus || 'approved'} onChange={(e) => setEditing({ ...editing, approvalStatus: e.target.value as HotelRate['approvalStatus'] })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs">
                <option value="approved">Approved (Active)</option>
                <option value="pending">Pending Review</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input placeholder="Special conditions" value={editing.specialConditions || ''} onChange={(e) => setEditing({ ...editing, specialConditions: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Internal remarks" value={editing.remarks || ''} onChange={(e) => setEditing({ ...editing, remarks: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="bg-[#182B52] px-5 py-2 text-xs font-semibold text-[#F7F4ED]">Save Rate</button>
            <button type="button" onClick={() => setEditing(null)} className="border border-[#E5E2D9] px-5 py-2 text-xs">Cancel</button>
          </div>
        </form>
      )}

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F7F4ED] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Hotel</th>
              <th className="px-4 py-3">Room Category</th>
              <th className="px-4 py-3">Season</th>
              <th className="px-4 py-3">Validity</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3 text-right">Weekday</th>
              <th className="px-4 py-3 text-right">Weekend</th>
              <th className="px-4 py-3 text-right">Tax %</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {filtered.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-[#5A625D]">No confidential B2B rates entered yet.</td></tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium text-[#182B52]">{r.hotelName || r.hotelId}</td>
                  <td className="px-4 py-3">{r.roomCategoryName}</td>
                  <td className="px-4 py-3">{r.season}</td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.validFrom} → {r.validUntil}</td>
                  <td className="px-4 py-3 font-mono">{r.mealPlan}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(r.weekdayRate, r.currency)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(r.weekendRate, r.currency)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{r.taxPercent}%</td>
                  <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                    {isAdmin && (
                      <>
                        <button type="button" onClick={() => setEditing(r)} className="font-semibold text-[#182B52]">Edit</button>
                        <button type="button" onClick={async () => { if (!window.confirm('Delete this B2B rate?')) return; await deleteHotelRate(r.id, `${r.hotelName} - ${r.roomCategoryName}`); await onRefresh(); }} className="text-[#9B2C2C]">Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Quick Internal Tariff Estimator */}
      {rates.length > 0 && (
        <div className="border border-[#E5E2D9] bg-white p-6">
          <h3 className="font-serif-display text-2xl text-[#182B52]">Internal B2B Quote Calculator</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            <select value={calcRateId} onChange={(e) => setCalcRateId(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs sm:col-span-2">
              <option value="">Select Contract Rate…</option>
              {rates.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.hotelName} — {r.roomCategoryName} ({r.season}, {r.mealPlan})
                </option>
              ))}
            </select>
            <input type="date" value={calcIn} onChange={(e) => setCalcIn(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            <input type="date" value={calcOut} onChange={(e) => setCalcOut(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={1} title="Rooms" value={calcRooms} onChange={(e) => setCalcRooms(Number(e.target.value))} className="border border-[#D9D5CA] px-2 py-2 text-xs tabular-nums" />
              <input type="number" min={0} title="Extra Beds" value={calcExtraBeds} onChange={(e) => setCalcExtraBeds(Number(e.target.value))} className="border border-[#D9D5CA] px-2 py-2 text-xs tabular-nums" />
            </div>
          </div>
          {calcResult && calcResult.nights > 0 && (
            <p className="mt-4 text-xs text-[#202622] tabular-nums">
              {calcResult.nights} night(s) ({calcResult.weekdayNights} weekday, {calcResult.weekendNights} weekend) · Room Subtotal: {formatCurrency(calcResult.roomSubtotal)} · Extras: {formatCurrency(calcResult.extrasSubtotal)} · Tax: {formatCurrency(calcResult.taxAmount)} · <strong>Net B2B Total: {formatCurrency(calcResult.grandTotal)}</strong>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
