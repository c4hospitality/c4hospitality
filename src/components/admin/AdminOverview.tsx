import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeDashboardMetrics, formatCurrency } from '../../utils/hospitality';
import type { Booking, Enquiry, Hotel } from '../../types/hospitality';
import type { AdminSection } from './AdminLayout';

interface AdminOverviewProps {
  enquiries: Enquiry[];
  bookings: Booking[];
  hotels: Hotel[];
  isAdmin: boolean;
  onInitializePortfolio: () => Promise<void>;
  initializing: boolean;
  onNavigate: (section: AdminSection) => void;
}

export function AdminOverview({
  enquiries,
  bookings,
  hotels,
  isAdmin,
  onInitializePortfolio,
  initializing,
  onNavigate,
}: AdminOverviewProps) {
  const bookingMetrics = useMemo(() => computeDashboardMetrics(bookings), [bookings]);

  const totalEnquiries = enquiries.length;
  const newEnquiries = enquiries.filter((e) => e.status === 'New').length;
  const pendingEnquiries = enquiries.filter((e) =>
    ['New', 'Contacted', 'Quotation Sent', 'Follow-up Required'].includes(e.status),
  ).length;

  const hotelPerformance = useMemo(() => {
    const map = new Map<string, { hotel: string; enquiries: number; bookings: number; value: number }>();
    for (const h of hotels) {
      map.set(h.id, { hotel: h.name, enquiries: 0, bookings: 0, value: 0 });
    }
    for (const e of enquiries) {
      const entry = map.get(e.hotelId) || { hotel: e.hotelName, enquiries: 0, bookings: 0, value: 0 };
      entry.enquiries += 1;
      map.set(e.hotelId, entry);
    }
    for (const b of bookings) {
      if (b.bookingStatus === 'Cancelled') continue;
      const entry = map.get(b.hotelId) || { hotel: b.hotelName, enquiries: 0, bookings: 0, value: 0 };
      entry.bookings += 1;
      entry.value += b.totalAmount || 0;
      map.set(b.hotelId, entry);
    }
    return Array.from(map.values());
  }, [hotels, enquiries, bookings]);

  const convertedEnquiries = enquiries.filter((e) => e.status === 'Converted').length;
  const conversionRate = totalEnquiries > 0 ? Math.round((convertedEnquiries / totalEnquiries) * 100) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const todayCheckIns = bookings.filter((b) => b.bookingStatus !== 'Cancelled' && b.checkIn === today).length;
  const advanceCollected = bookings
    .filter((b) => b.bookingStatus !== 'Cancelled')
    .reduce((sum, b) => sum + (b.advanceReceived || 0), 0);

  const kpis = [
    { label: 'Total Enquiries', value: String(totalEnquiries), onClick: () => onNavigate('enquiries') },
    { label: 'New Enquiries', value: String(newEnquiries), onClick: () => onNavigate('enquiries') },
    { label: 'Pending Enquiries', value: String(pendingEnquiries), onClick: () => onNavigate('enquiries') },
    { label: 'Enquiry Conversion', value: `${conversionRate}%`, onClick: () => onNavigate('reports') },
    { label: 'Confirmed Bookings', value: String(bookingMetrics.confirmed), onClick: () => onNavigate('bookings') },
    { label: 'Cancelled Bookings', value: String(bookingMetrics.cancelled), onClick: () => onNavigate('bookings') },
    { label: "Today's Check-ins", value: String(todayCheckIns), onClick: () => onNavigate('bookings') },
    { label: 'Upcoming Check-ins', value: String(bookingMetrics.upcomingCheckIns), onClick: () => onNavigate('bookings') },
    { label: 'Upcoming Check-outs', value: String(bookingMetrics.upcomingCheckOuts), onClick: () => onNavigate('bookings') },
    { label: 'Total Booking Value', value: formatCurrency(bookingMetrics.totalBookingValue), onClick: () => onNavigate('reports') },
    { label: 'Advance Collected', value: formatCurrency(advanceCollected), onClick: () => onNavigate('payments') },
    { label: 'Outstanding Payments', value: formatCurrency(bookingMetrics.outstandingPayments), onClick: () => onNavigate('payments') },
  ];

  return (
    <div className="space-y-8">
      {isAdmin && hotels.length === 0 && (
        <div className="flex flex-col justify-between gap-4 border border-[#D4B569] bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif-display text-2xl text-[#182B52]">
              Initialize Your Hotel Portfolio
            </h2>
            <p className="mt-1 text-sm text-[#5A625D]">
              Seed the 3 initial properties (Greenos Hotel, Kisa Residency, Lha Hotel) and editable default site content into your database so guest enquiries can save immediately.
            </p>
          </div>
          <button
            type="button"
            disabled={initializing}
            onClick={onInitializePortfolio}
            className="bg-[#182B52] px-5 py-2.5 text-xs font-semibold text-[#F7F4ED] hover:bg-[#101D3A] disabled:opacity-60 whitespace-nowrap"
          >
            {initializing ? 'Initializing…' : 'Initialize 3 Hotels'}
          </button>
        </div>
      )}

      {/* KPI Strip derived strictly from live Supabase records */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className="border border-[#E5E2D9] bg-white p-5 text-left transition-colors hover:border-[#182B52]"
          >
            <p className="text-xs text-[#5A625D]">{kpi.label}</p>
            <p className="mt-2 font-mono text-2xl font-medium text-[#182B52] tabular-nums">
              {kpi.value}
            </p>
          </button>
        ))}
      </div>

      {/* Hotel-wise performance chart + table */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 border border-[#E5E2D9] bg-white p-6">
          <h2 className="font-serif-display text-2xl text-[#182B52]">
            Hotel-Wise Booking Performance
          </h2>
          <p className="mt-1 text-xs text-[#5A625D]">
            Derived directly from saved enquiries and active bookings.
          </p>
          {hotelPerformance.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#5A625D]">
              No hotel records yet. Initialize the portfolio or add a hotel in Hotel Management.
            </p>
          ) : (
            <div className="mt-6 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hotelPerformance} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E2D9" />
                  <XAxis dataKey="hotel" tick={{ fontSize: 11, fill: '#5A625D' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5A625D' }} />
                  <Tooltip />
                  <Bar dataKey="enquiries" name="Enquiries" fill="#D4B569" />
                  <Bar dataKey="bookings" name="Bookings" fill="#182B52" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 border border-[#E5E2D9] bg-white p-6">
          <h2 className="font-serif-display text-2xl text-[#182B52]">Recent Enquiries</h2>
          {enquiries.length === 0 ? (
            <p className="py-10 text-sm text-[#5A625D]">
              No enquiries received yet. Enquiries submitted from the public website will appear here in real time.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#E5E2D9] border-t border-[#E5E2D9]">
              {enquiries.slice(0, 6).map((enq) => (
                <div key={enq.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-[#202622] truncate">{enq.customerName}</p>
                    <p className="text-[#5A625D] truncate">
                      {enq.hotelName} · {enq.checkIn}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-[11px] text-[#8F763B]">{enq.referenceNumber}</p>
                    <p className="text-[#5A625D]">{enq.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate('enquiries')}
            className="mt-4 text-xs font-semibold text-[#182B52] border-b border-[#D4B569] pb-0.5"
          >
            Manage All Enquiries
          </button>
        </div>
      </div>

      {/* Hotel Revenue Summary Table */}
      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E2D9] bg-[#F7F4ED] text-xs font-semibold text-[#5A625D]">
            <tr>
              <th className="px-5 py-3">Hotel</th>
              <th className="px-5 py-3 text-right">Enquiries</th>
              <th className="px-5 py-3 text-right">Active Bookings</th>
              <th className="px-5 py-3 text-right">Total Booking Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {hotelPerformance.map((row) => (
              <tr key={row.hotel} className="hover:bg-[#F7F4ED]/60">
                <td className="px-5 py-3 font-medium text-[#182B52]">{row.hotel}</td>
                <td className="px-5 py-3 text-right font-mono tabular-nums">{row.enquiries}</td>
                <td className="px-5 py-3 text-right font-mono tabular-nums">{row.bookings}</td>
                <td className="px-5 py-3 text-right font-mono tabular-nums">{formatCurrency(row.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
