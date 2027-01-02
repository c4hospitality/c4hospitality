import React, { useEffect, useState } from 'react';
import {
  formatTimestamp,
  saveProfile,
  saveSitePageContent,
  saveSiteSettings,
} from '../../lib/db';
import { exportRowsToExcel, exportTableToPDF } from '../../lib/exports';
import { formatCurrency } from '../../utils/hospitality';
import type {
  AuditLog,
  Booking,
  Enquiry,
  HotelRate,
  SitePageContent,
  SiteSettings,
  StaffProfile,
  StaffRole,
} from '../../types/hospitality';

export function ReportsModule({
  enquiries,
  bookings,
  rates,
}: {
  enquiries: Enquiry[];
  bookings: Booking[];
  rates: HotelRate[];
}) {
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);

  const reports = [
    {
      title: 'Daily Booking Report',
      description: `Bookings created or checking in today (${today}).`,
      rows: bookings.filter((b) => b.checkIn === today || formatTimestamp(b.createdAt) === today),
      runExcel: () =>
        exportRowsToExcel(
          `c4-daily-bookings-${today}`,
          'Daily Bookings',
          bookings.map((b) => ({ Ref: b.bookingRef, Guest: b.customerName, Hotel: b.hotelName, CheckIn: b.checkIn, CheckOut: b.checkOut, Total: b.totalAmount, Balance: b.balanceAmount, Status: b.bookingStatus })),
        ),
      runPdf: () =>
        exportTableToPDF(
          `c4-daily-bookings-${today}`,
          'Daily Booking Report',
          today,
          ['Ref', 'Guest', 'Hotel', 'Check-in', 'Check-out', 'Total', 'Balance', 'Status'],
          bookings.map((b) => [b.bookingRef, b.customerName, b.hotelName, b.checkIn, b.checkOut, b.totalAmount, b.balanceAmount, b.bookingStatus]),
        ),
    },
    {
      title: 'Monthly Booking Report',
      description: `All bookings for ${month}.`,
      rows: bookings.filter((b) => b.checkIn.startsWith(month)),
      runExcel: () =>
        exportRowsToExcel(
          `c4-monthly-bookings-${month}`,
          'Monthly Bookings',
          bookings.map((b) => ({ Ref: b.bookingRef, Guest: b.customerName, Hotel: b.hotelName, CheckIn: b.checkIn, Rooms: b.rooms, Total: b.totalAmount, Paid: b.advanceReceived, Balance: b.balanceAmount, Status: b.bookingStatus })),
        ),
      runPdf: () =>
        exportTableToPDF(
          `c4-monthly-bookings-${month}`,
          'Monthly Booking Report',
          month,
          ['Ref', 'Guest', 'Hotel', 'Check-in', 'Rooms', 'Total', 'Paid', 'Status'],
          bookings.map((b) => [b.bookingRef, b.customerName, b.hotelName, b.checkIn, b.rooms, b.totalAmount, b.advanceReceived, b.bookingStatus]),
        ),
    },
    {
      title: 'Enquiry Conversion Report',
      description: `Converted: ${enquiries.filter((e) => e.status === 'Converted').length} of ${enquiries.length} enquiries.`,
      rows: enquiries,
      runExcel: () =>
        exportRowsToExcel(
          'c4-enquiry-conversion',
          'Enquiries',
          enquiries.map((e) => ({ Ref: e.referenceNumber, Customer: e.customerName, Hotel: e.hotelName, CheckIn: e.checkIn, Status: e.status, Assigned: e.assignedStaffName || '' })),
        ),
      runPdf: () =>
        exportTableToPDF(
          'c4-enquiry-conversion',
          'Enquiry Conversion Report',
          `${enquiries.length} Total`,
          ['Ref', 'Customer', 'Hotel', 'Check-in', 'Status', 'Assigned'],
          enquiries.map((e) => [e.referenceNumber, e.customerName, e.hotelName, e.checkIn, e.status, e.assignedStaffName || '—']),
        ),
    },
    {
      title: 'Revenue & Outstanding Payments Report',
      description: `Outstanding: ${formatCurrency(bookings.filter((b) => b.bookingStatus !== 'Cancelled').reduce((s, b) => s + Math.max(0, b.balanceAmount), 0))}.`,
      rows: bookings.filter((b) => b.balanceAmount > 0 && b.bookingStatus !== 'Cancelled'),
      runExcel: () =>
        exportRowsToExcel(
          'c4-outstanding-payments',
          'Outstanding',
          bookings.filter((b) => b.balanceAmount > 0 && b.bookingStatus !== 'Cancelled').map((b) => ({ Ref: b.bookingRef, Guest: b.customerName, Phone: b.customerPhone, Hotel: b.hotelName, Total: b.totalAmount, Paid: b.advanceReceived, Balance: b.balanceAmount })),
        ),
      runPdf: () =>
        exportTableToPDF(
          'c4-outstanding-payments',
          'Outstanding Payment Report',
          'Active Balances',
          ['Ref', 'Guest', 'Phone', 'Hotel', 'Total', 'Paid', 'Balance'],
          bookings.filter((b) => b.balanceAmount > 0 && b.bookingStatus !== 'Cancelled').map((b) => [b.bookingRef, b.customerName, b.customerPhone, b.hotelName, b.totalAmount, b.advanceReceived, b.balanceAmount]),
        ),
    },
    {
      title: 'Cancellation Report',
      description: `${bookings.filter((b) => b.bookingStatus === 'Cancelled').length} cancelled booking(s).`,
      rows: bookings.filter((b) => b.bookingStatus === 'Cancelled'),
      runExcel: () =>
        exportRowsToExcel(
          'c4-cancellations',
          'Cancellations',
          bookings.filter((b) => b.bookingStatus === 'Cancelled').map((b) => ({ Ref: b.bookingRef, Guest: b.customerName, Hotel: b.hotelName, CheckIn: b.checkIn, Total: b.totalAmount })),
        ),
      runPdf: () =>
        exportTableToPDF(
          'c4-cancellations',
          'Cancellation Report',
          'Cancelled Bookings',
          ['Ref', 'Guest', 'Hotel', 'Check-in', 'Total'],
          bookings.filter((b) => b.bookingStatus === 'Cancelled').map((b) => [b.bookingRef, b.customerName, b.hotelName, b.checkIn, b.totalAmount]),
        ),
    },
    {
      title: 'Confidential B2B Rate Report',
      description: `${rates.length} active supplier contract rate(s).`,
      rows: rates,
      runExcel: () =>
        exportRowsToExcel(
          'c4-b2b-rate-report',
          'B2B Rates',
          rates.map((r) => ({ Hotel: r.hotelName || r.hotelId, Room: r.roomCategoryName, Season: r.season, From: r.validFrom, Until: r.validUntil, Weekday: r.weekdayRate, Weekend: r.weekendRate, Tax: r.taxPercent })),
        ),
      runPdf: () =>
        exportTableToPDF(
          'c4-b2b-rate-report',
          'Confidential B2B Rate Report',
          'Internal Only',
          ['Hotel', 'Room', 'Season', 'Valid From', 'Valid Until', 'Weekday', 'Weekend'],
          rates.map((r) => [r.hotelName || r.hotelId, r.roomCategoryName, r.season, r.validFrom, r.validUntil, r.weekdayRate, r.weekendRate]),
        ),
    },
  ];

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {reports.map((rep) => (
        <div key={rep.title} className="border border-[#E5E2D9] bg-white p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-serif-display text-2xl text-[#182B52]">{rep.title}</h2>
            <p className="mt-1.5 text-xs text-[#5A625D]">{rep.description}</p>
            <p className="mt-3 font-mono text-lg text-[#202622] tabular-nums">{rep.rows.length} matching records</p>
          </div>
          <div className="flex flex-wrap gap-3 border-t border-[#E5E2D9] pt-4">
            <button type="button" onClick={rep.runExcel} className="bg-[#182B52] px-4 py-2 text-xs font-semibold text-[#F7F4ED]">
              Export Excel (.xlsx)
            </button>
            <button type="button" onClick={rep.runPdf} className="border border-[#182B52] px-4 py-2 text-xs font-semibold text-[#182B52]">
              Export PDF
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function StaffAndAuditModule({
  staff,
  auditLogs,
  onRefresh,
}: {
  staff: StaffProfile[];
  auditLogs: AuditLog[];
  onRefresh: () => Promise<void>;
}) {
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<StaffRole>('reservation_executive');
  const [isActive, setIsActive] = useState(true);
  const [notice, setNotice] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid.trim() || !email.trim() || !displayName.trim()) return;
    try {
      await saveProfile({ uid: uid.trim(), email, displayName, role, isActive });
      setNotice('Staff profile saved.');
      setUid('');
      setEmail('');
      setDisplayName('');
      await onRefresh();
    } catch (err) {
      setNotice(`Error: ${err instanceof Error ? err.message : 'Unable to save staff profile.'}`);
    }
  };

  return (
    <div className="space-y-8">
      {notice && <div className="border border-[#D4B569] bg-white px-4 py-3 text-sm text-[#182B52]">{notice}</div>}

      <form onSubmit={handleSave} className="border border-[#E5E2D9] bg-white p-6 space-y-4">
        <h2 className="font-serif-display text-2xl text-[#182B52]">Authorize Staff Member</h2>
        <p className="text-xs text-[#5A625D]">
          Grant role-based access using the user&apos;s Supabase Auth User ID (UUID) and verified email address.
        </p>
        <div className="grid gap-4 sm:grid-cols-4">
          <input required placeholder="Supabase Auth User ID (UUID) *" value={uid} onChange={(e) => setUid(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs font-mono" />
          <input required type="email" placeholder="Verified Email *" value={email} onChange={(e) => setEmail(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
          <input required placeholder="Display Name *" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
          <select value={role} onChange={(e) => setRole(e.target.value as StaffRole)} className="border border-[#D9D5CA] px-3 py-2 text-xs">
            <option value="super_admin">Super Admin</option>
            <option value="admin">Administrator</option>
            <option value="reservation_manager">Reservation Manager</option>
            <option value="reservation_executive">Reservation Executive</option>
            <option value="sales_manager">Sales Manager</option>
            <option value="accounts_manager">Accounts Manager</option>
            <option value="marketing_executive">Marketing Executive</option>
            <option value="hotel_partner">Hotel Partner</option>
            <option value="travel_agent">Travel Agent (B2B)</option>
          </select>
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Active account
          </label>
          <button type="submit" className="bg-[#182B52] px-5 py-2 text-xs font-semibold text-[#F7F4ED]">Save Staff Access</button>
        </div>
      </form>

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F7F4ED] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {staff.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-[#5A625D]">Only the primary bootstrap administrator currently has access.</td></tr>
            ) : (
              staff.map((s) => (
                <tr key={s.uid}>
                  <td className="px-4 py-3 font-medium">{s.displayName}</td>
                  <td className="px-4 py-3">{s.email}</td>
                  <td className="px-4 py-3 capitalize">{s.role}</td>
                  <td className="px-4 py-3">{s.isActive ? 'Active' : 'Suspended'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <div className="border-b border-[#E5E2D9] px-5 py-4">
          <h3 className="font-serif-display text-2xl text-[#182B52]">Immutable Audit Logs</h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F7F4ED] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {auditLogs.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-[#5A625D]">No audit log entries yet.</td></tr>
            ) : (
              auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 tabular-nums font-mono">{formatTimestamp(log.createdAt)}</td>
                  <td className="px-4 py-3">{log.actorEmail}</td>
                  <td className="px-4 py-3 font-mono">{log.action}</td>
                  <td className="px-4 py-3">{log.summary}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function WebsiteContentModule({
  content,
  onSaved,
}: {
  content: SitePageContent;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<SitePageContent>(content);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSitePageContent(form);
      setNotice('Website content saved and published.');
      await onSaved();
    } catch (err) {
      setNotice(`Error: ${err instanceof Error ? err.message : 'Unable to save content.'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="border border-[#E5E2D9] bg-white p-6 space-y-5">
      {notice && <div className="border border-[#D4B569] bg-[#F7F4ED] px-4 py-3 text-sm text-[#182B52]">{notice}</div>}
      <h2 className="font-serif-display text-2xl text-[#182B52]">Editable Website Content</h2>
      {(
        [
          ['heroHeadline', 'Homepage Hero Headline', 2],
          ['heroSubheadline', 'Homepage Hero Subheadline', 2],
          ['aboutIntro', 'About Introduction', 4],
          ['visionText', 'Vision Statement', 3],
          ['missionText', 'Mission Statement', 3],
          ['philosophyText', 'Business Philosophy', 3],
          ['servicesIntro', 'Services Introduction', 2],
          ['privacyPolicyText', 'Privacy Policy', 4],
          ['termsText', 'Terms & Conditions', 4],
          ['cancellationPolicyText', 'Cancellation Policy', 4],
          ['cookiePolicyText', 'Cookie Policy', 4],
        ] as [keyof SitePageContent, string, number][]
      ).map(([key, label, rows]) => (
        <div key={key}>
          <label className="block text-xs font-medium text-[#202622]">{label}</label>
          <textarea
            rows={rows}
            value={(form[key] as string) || ''}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            className="mt-1.5 w-full border border-[#D9D5CA] px-3 py-2 text-xs"
          />
        </div>
      ))}
      <button type="submit" disabled={saving} className="bg-[#182B52] px-6 py-2.5 text-xs font-semibold text-[#F7F4ED]">
        {saving ? 'Publishing…' : 'Save & Publish Content'}
      </button>
    </form>
  );
}

export function SettingsModule({
  settings,
  onSaved,
}: {
  settings: SiteSettings;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSiteSettings(form);
      setNotice('Official contact details & settings updated.');
      await onSaved();
    } catch (err) {
      setNotice(`Error: ${err instanceof Error ? err.message : 'Unable to save settings.'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="border border-[#E5E2D9] bg-white p-6 space-y-5">
      {notice && <div className="border border-[#D4B569] bg-[#F7F4ED] px-4 py-3 text-sm text-[#182B52]">{notice}</div>}
      <h2 className="font-serif-display text-2xl text-[#182B52]">Official Contact Details &amp; Settings</h2>
      <p className="text-xs text-[#5A625D]">
        Replace placeholders with your official C4 Hospitality contact details. Adding an official WhatsApp number activates direct WhatsApp enquiry buttons across the website.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ['companyName', 'Company Name'],
            ['tagline', 'Tagline'],
            ['supportingLine', 'Supporting Line'],
            ['phone', 'Official Business Phone'],
            ['whatsappNumber', 'Official WhatsApp Number (with country code)'],
            ['email', 'Official Email Address'],
            ['notificationEmail', 'Admin Notification Email'],
            ['businessHours', 'Reservation Desk Hours'],
            ['instagramUrl', 'Instagram URL (optional)'],
            ['facebookUrl', 'Facebook URL (optional)'],
            ['linkedinUrl', 'LinkedIn URL (optional)'],
          ] as [keyof SiteSettings, string][]
        ).map(([key, label]) => (
          <div key={key}>
            <label className="block text-xs font-medium text-[#202622]">{label}</label>
            <input
              value={(form[key] as string) || ''}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs"
            />
          </div>
        ))}
        <div>
          <label className="block text-xs font-medium text-[#202622]">Default Hotel Commission (%)</label>
          <input
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={form.defaultCommissionPercent ?? 15}
            onChange={(e) => setForm({ ...form, defaultCommissionPercent: Number(e.target.value) })}
            className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-[#202622]">Registered Office Address</label>
        <textarea
          rows={2}
          value={form.officeAddress}
          onChange={(e) => setForm({ ...form, officeAddress: e.target.value })}
          className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[#202622]">Booking Policy Summary (shown on PDF vouchers)</label>
          <textarea
            rows={3}
            value={form.bookingPolicySummary}
            onChange={(e) => setForm({ ...form, bookingPolicySummary: e.target.value })}
            className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#202622]">Cancellation Policy Summary (PDF quotations &amp; hotel pages)</label>
          <textarea
            rows={3}
            value={form.cancellationPolicySummary || ''}
            onChange={(e) => setForm({ ...form, cancellationPolicySummary: e.target.value })}
            className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-[#202622]">Payment Terms Summary (PDF quotations)</label>
        <textarea
          rows={2}
          value={form.paymentTermsSummary || ''}
          onChange={(e) => setForm({ ...form, paymentTermsSummary: e.target.value })}
          className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs"
        />
      </div>
      <button type="submit" disabled={saving} className="bg-[#182B52] px-6 py-2.5 text-xs font-semibold text-[#F7F4ED]">
        {saving ? 'Saving…' : 'Save Settings'}
      </button>
    </form>
  );
}
