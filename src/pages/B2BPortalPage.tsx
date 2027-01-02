import React, { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { ArrowRight, Briefcase, CheckCircle2, FileDown, FileSpreadsheet, Lock, LogOut, Search } from 'lucide-react';
import { getReadableAuthError, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchAgentAuthorizedRates,
  fetchAgentOwnBookings,
  fetchAgentOwnEnquiries,
  submitTravelAgentApplication,
} from '../lib/db';
import { downloadBookingVoucherPDF, exportRowsToExcel, exportTableToPDF } from '../lib/exports';
import { travelAgentApplicationSchema } from '../lib/validation';
import { trackEvent } from '../lib/analytics';
import { Link, updateDocumentSeo } from '../lib/router';
import { formatCurrency, isConfiguredContactValue } from '../utils/hospitality';
import type {
  AgentAuthorizedRate,
  Booking,
  Enquiry,
  Hotel,
  SiteSettings,
} from '../types/hospitality';

interface B2BPortalPageProps {
  hotels: Hotel[];
  settings: SiteSettings;
}

export function B2BPortalPage({ hotels, settings }: B2BPortalPageProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [rates, setRates] = useState<AgentAuthorizedRate[]>([]);
  const [agentBookings, setAgentBookings] = useState<Booking[]>([]);
  const [agentEnquiries, setAgentEnquiries] = useState<Enquiry[]>([]);
  const [ratesLoading, setRatesLoading] = useState(false);
  const [ratesError, setRatesError] = useState('');
  const [hotelFilter, setHotelFilter] = useState('');
  const [rateSearch, setRateSearch] = useState('');
  const [exportNotice, setExportNotice] = useState('');
  const [exporting, setExporting] = useState(false);

  // Agency application form
  const [agencyName, setAgencyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [appEmail, setAppEmail] = useState('');
  const [city, setCity] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [website, setWebsite] = useState('');
  const [notes, setNotes] = useState('');
  const [appError, setAppError] = useState('');
  const [appSubmitting, setAppSubmitting] = useState(false);
  const [appSubmitted, setAppSubmitted] = useState(false);

  useEffect(() => {
    updateDocumentSeo({
      title: 'B2B Travel Agent Portal – C4 Hospitality',
      description:
        'Partner portal for approved travel agencies and tour operators working with C4 Hospitality across Sikkim, Darjeeling, and Northeast India.',
      path: '/b2b',
    });
  }, []);

  const loadRates = useCallback(async () => {
    if (!supabase) return;
    setRatesLoading(true);
    setRatesError('');
    try {
      const [rateRows, bookingRows, enquiryRows] = await Promise.all([
        fetchAgentAuthorizedRates(),
        fetchAgentOwnBookings().catch(() => [] as Booking[]),
        fetchAgentOwnEnquiries().catch(() => [] as Enquiry[]),
      ]);
      setRates(rateRows);
      setAgentBookings(bookingRows);
      setAgentEnquiries(enquiryRows);
    } catch (err) {
      setRatesError(
        err instanceof Error
          ? err.message
          : 'Authorized rates are only available to approved B2B travel agency accounts.',
      );
      setRates([]);
      setAgentBookings([]);
      setAgentEnquiries([]);
    } finally {
      setRatesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      setAuthReady(true);
      if (data.session?.user) loadRates();
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      if (session?.user) {
        loadRates();
      } else {
        setRates([]);
      }
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadRates]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSigningIn(true);
    setAuthError('');
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
    } catch (err) {
      setAuthError(getReadableAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setRates([]);
  };

  const handleApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setAppError('');
    const parsed = travelAgentApplicationSchema.safeParse({
      agencyName,
      contactPerson,
      phone,
      email: appEmail,
      city: city || undefined,
      gstNumber: gstNumber || undefined,
      website: website || undefined,
      notes: notes || undefined,
    });
    if (!parsed.success) {
      setAppError(parsed.error.issues[0]?.message || 'Please check the application fields.');
      return;
    }
    setAppSubmitting(true);
    try {
      await submitTravelAgentApplication(parsed.data);
      trackEvent('b2b_agent_application', { city: parsed.data.city || 'unspecified' });
      setAppSubmitted(true);
    } catch (err) {
      setAppError(
        err instanceof Error
          ? err.message
          : 'Unable to submit agency application at this moment.',
      );
    } finally {
      setAppSubmitting(false);
    }
  };

  const visibleRates = rates.filter((r) => {
    if (hotelFilter && r.hotelId !== hotelFilter) return false;
    if (!rateSearch.trim()) return true;
    const q = rateSearch.trim().toLowerCase();
    return (
      (r.hotelName || '').toLowerCase().includes(q) ||
      r.roomCategoryName.toLowerCase().includes(q) ||
      r.season.toLowerCase().includes(q) ||
      r.mealPlan.toLowerCase().includes(q)
    );
  });

  const handleExportAuthorizedPdf = async () => {
    if (visibleRates.length === 0) return;
    setExporting(true);
    setExportNotice('');
    try {
      await exportTableToPDF(
        'c4-authorized-partner-rates',
        'Authorized B2B Partner Rates',
        user?.email ? `Prepared for ${user.email}` : 'Approved Agent Rates',
        ['Property', 'Room Category', 'Season', 'Validity', 'Meal', 'Weekday', 'Weekend', 'Extra Bed', 'Tax %'],
        visibleRates.map((r) => [
          r.hotelName || r.hotelId,
          r.roomCategoryName,
          r.season,
          `${r.validFrom} to ${r.validUntil}`,
          r.mealPlan,
          formatCurrency(r.agentWeekdayRate),
          formatCurrency(r.agentWeekendRate),
          r.agentExtraBedRate ? formatCurrency(r.agentExtraBedRate) : '—',
          `${r.taxPercent}%`,
        ]),
      );
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'Unable to export PDF right now.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportAuthorizedExcel = async () => {
    if (visibleRates.length === 0) return;
    setExporting(true);
    setExportNotice('');
    try {
      await exportRowsToExcel(
        'c4-authorized-partner-rates',
        'Authorized Rates',
        visibleRates.map((r) => ({
          Property: r.hotelName || r.hotelId,
          RoomCategory: r.roomCategoryName,
          Season: r.season,
          ValidFrom: r.validFrom,
          ValidUntil: r.validUntil,
          MealPlan: r.mealPlan,
          WeekdayRate: r.agentWeekdayRate,
          WeekendRate: r.agentWeekendRate,
          ExtraBedRate: r.agentExtraBedRate ?? '',
          TaxPercent: r.taxPercent,
        })),
      );
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'Unable to export Excel right now.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadVoucher = async (booking: Booking) => {
    setExportNotice('');
    try {
      await downloadBookingVoucherPDF(booking, settings);
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'Unable to download voucher PDF right now.');
    }
  };

  return (
    <div>
      <section className="bg-[#101D3A] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1360px] px-6 py-20 lg:px-10">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#D4B569]">
            Trade Partnerships · B2B Distribution
          </p>
          <h1 className="mt-3 font-serif-display text-5xl font-medium lg:text-6xl">
            Travel Agent Portal
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#F7F4ED]/80">
            Approved travel agencies and tour operators can sign in to view authorized partner tariffs and submit reservation requests. Confidential supplier rates remain strictly internal to C4 Hospitality.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1360px] px-6 py-16 lg:px-10">
        {!isSupabaseConfigured && (
          <div className="mb-10 border border-[#D4B569]/50 bg-white p-6 text-sm text-[#202622]">
            <p className="font-semibold text-[#101D3A]">Backend connection pending</p>
            <p className="mt-1 text-xs leading-relaxed text-[#575F59]">
              Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in your hosting environment variables (then rebuild and redeploy) and run the SQL migrations in{' '}
              <code className="font-mono">supabase/migrations/</code> to activate agent sign-in and live partner rate access.
              {isConfiguredContactValue(settings.email) || isConfiguredContactValue(settings.phone) ? (
                <>
                  {' '}
                  For immediate trade queries, contact{' '}
                  {[
                    isConfiguredContactValue(settings.email) ? settings.email : null,
                    isConfiguredContactValue(settings.phone) ? settings.phone : null,
                  ]
                    .filter(Boolean)
                    .join(' or ')}
                  .
                </>
              ) : (
                <>
                  {' '}
                  For immediate trade queries, please use our{' '}
                  <Link to="/contact" className="font-medium text-[#101D3A] underline">
                    Contact page
                  </Link>
                  .
                </>
              )}
            </p>
          </div>
        )}

        {user && authReady ? (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border border-[#E3DDD0] bg-white p-6">
              <div>
                <p className="text-xs text-[#575F59]">Signed in to B2B Portal</p>
                <p className="font-serif-display text-2xl text-[#101D3A]">{user.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  to="/enquire"
                  className="bg-[#101D3A] px-5 py-2.5 text-xs font-semibold text-[#F7F4ED] hover:bg-[#182B52]"
                >
                  Submit Reservation Request
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 border border-[#E3DDD0] px-4 py-2.5 text-xs font-semibold text-[#101D3A] hover:border-[#101D3A]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            <div className="border border-[#E3DDD0] bg-white p-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E3DDD0] pb-4">
                <div>
                  <h2 className="font-serif-display text-3xl text-[#101D3A]">
                    Authorized Partner Rates
                  </h2>
                  <p className="mt-1 text-xs text-[#575F59]">
                    Displays net authorized agent tariffs only. All reservations are subject to live availability verification.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#575F59]" />
                    <input
                      type="search"
                      value={rateSearch}
                      onChange={(e) => setRateSearch(e.target.value)}
                      placeholder="Filter room, season, meal…"
                      className="w-48 border border-[#D9D3C4] bg-[#F7F4ED]/60 py-2 pl-8 pr-3 text-xs text-[#202622] focus:border-[#101D3A] focus:outline-none"
                    />
                  </div>
                  <select
                    value={hotelFilter}
                    onChange={(e) => setHotelFilter(e.target.value)}
                    className="border border-[#D9D3C4] bg-[#F7F4ED]/60 px-3 py-2 text-xs text-[#202622]"
                  >
                    <option value="">All Properties</option>
                    {hotels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                  {visibleRates.length > 0 && (
                    <>
                      <button
                        type="button"
                        disabled={exporting}
                        onClick={handleExportAuthorizedExcel}
                        className="inline-flex items-center gap-1.5 border border-[#E3DDD0] px-3 py-2 text-xs font-semibold text-[#101D3A] hover:border-[#101D3A] disabled:opacity-60"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        Excel
                      </button>
                      <button
                        type="button"
                        disabled={exporting}
                        onClick={handleExportAuthorizedPdf}
                        className="inline-flex items-center gap-1.5 bg-[#101D3A] px-3 py-2 text-xs font-semibold text-[#F7F4ED] hover:bg-[#182B52] disabled:opacity-60"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        Rate Sheet PDF
                      </button>
                    </>
                  )}
                </div>
              </div>

              {exportNotice && (
                <div role="alert" className="mt-4 border border-[#D4B569]/60 bg-[#F7F4ED] px-4 py-2.5 text-xs text-[#101D3A]">
                  {exportNotice}
                </div>
              )}

              {ratesLoading ? (
                <p className="py-10 text-sm text-[#575F59]">Loading authorized rates…</p>
              ) : ratesError ? (
                <div className="py-8 text-sm text-[#575F59]">
                  <p>{ratesError}</p>
                  <p className="mt-2 text-xs">
                    If you recently applied, your agency profile may still be awaiting approval by our sales team.
                  </p>
                </div>
              ) : visibleRates.length === 0 ? (
                <p className="py-10 text-sm text-[#575F59]">
                  No approved partner rates are currently published for your account.{' '}
                  {isConfiguredContactValue(settings.email) ? (
                    <>Please reach out to {settings.email} for a custom quotation.</>
                  ) : (
                    <>
                      Please submit a request via our{' '}
                      <Link to="/enquire" className="font-medium text-[#101D3A] underline">
                        Reservation Enquiry page
                      </Link>{' '}
                      for a custom quotation.
                    </>
                  )}
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E3DDD0] text-[#575F59]">
                        <th className="py-3 pr-4 font-semibold">Property</th>
                        <th className="py-3 pr-4 font-semibold">Room Category</th>
                        <th className="py-3 pr-4 font-semibold">Season / Validity</th>
                        <th className="py-3 pr-4 font-semibold">Meal</th>
                        <th className="py-3 pr-4 font-semibold text-right">Weekday</th>
                        <th className="py-3 pr-4 font-semibold text-right">Weekend</th>
                        <th className="py-3 pr-4 font-semibold text-right">Extra Bed</th>
                        <th className="py-3 pr-4 font-semibold text-right">Tax</th>
                        <th className="py-3 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3DDD0]">
                      {visibleRates.map((r) => (
                        <tr key={r.id}>
                          <td className="py-3 pr-4 font-medium text-[#101D3A]">{r.hotelName}</td>
                          <td className="py-3 pr-4">{r.roomCategoryName}</td>
                          <td className="py-3 pr-4 text-[#575F59]">
                            {r.season} · {r.validFrom} to {r.validUntil}
                          </td>
                          <td className="py-3 pr-4">{r.mealPlan}</td>
                          <td className="py-3 pr-4 text-right tabular-nums">
                            {formatCurrency(r.agentWeekdayRate)}
                          </td>
                          <td className="py-3 pr-4 text-right tabular-nums">
                            {formatCurrency(r.agentWeekendRate)}
                          </td>
                          <td className="py-3 pr-4 text-right tabular-nums">
                            {r.agentExtraBedRate ? formatCurrency(r.agentExtraBedRate) : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right tabular-nums">{r.taxPercent}%</td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <Link
                              to={`/enquire?hotel=${encodeURIComponent(r.hotelId)}&room=${encodeURIComponent(r.roomCategoryName)}`}
                              className="inline-flex items-center gap-1 font-semibold text-[#101D3A] hover:text-[#182B52] hover:underline"
                            >
                              Enquire
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="grid gap-8 lg:grid-cols-2">
              <div className="border border-[#E3DDD0] bg-white p-6">
                <h2 className="font-serif-display text-2xl text-[#101D3A]">My Agency Bookings</h2>
                {agentBookings.length === 0 ? (
                  <p className="mt-4 text-xs text-[#575F59]">No confirmed bookings are currently linked to your agency profile.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E3DDD0] text-[#575F59]">
                        <tr>
                          <th className="py-2 pr-3 font-semibold">Ref</th>
                          <th className="py-2 pr-3 font-semibold">Guest / Property</th>
                          <th className="py-2 pr-3 font-semibold">Stay</th>
                          <th className="py-2 pr-3 font-semibold">Status</th>
                          <th className="py-2 text-right font-semibold">Voucher</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E3DDD0]">
                        {agentBookings.map((b) => (
                          <tr key={b.id}>
                            <td className="py-2.5 pr-3 font-mono text-[#101D3A]">{b.bookingRef}</td>
                            <td className="py-2.5 pr-3">
                              {b.customerName}
                              <span className="block text-[11px] text-[#575F59]">{b.hotelName}</span>
                            </td>
                            <td className="py-2.5 pr-3 tabular-nums whitespace-nowrap">{b.checkIn}</td>
                            <td className="py-2.5 pr-3">{b.bookingStatus}</td>
                            <td className="py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => void handleDownloadVoucher(b)}
                                className="inline-flex items-center gap-1 font-semibold text-[#101D3A] hover:underline"
                              >
                                <FileDown className="h-3.5 w-3.5" />
                                PDF
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="border border-[#E3DDD0] bg-white p-6">
                <h2 className="font-serif-display text-2xl text-[#101D3A]">My Agency Enquiries</h2>
                {agentEnquiries.length === 0 ? (
                  <p className="mt-4 text-xs text-[#575F59]">No reservation enquiries are linked to your agency profile yet.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E3DDD0] text-[#575F59]">
                        <tr>
                          <th className="py-2 pr-3 font-semibold">Ref</th>
                          <th className="py-2 pr-3 font-semibold">Guest / Property</th>
                          <th className="py-2 pr-3 font-semibold">Check-in</th>
                          <th className="py-2 text-right font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E3DDD0]">
                        {agentEnquiries.map((e) => (
                          <tr key={e.id}>
                            <td className="py-2.5 pr-3 font-mono text-[#101D3A]">{e.referenceNumber}</td>
                            <td className="py-2.5 pr-3">
                              {e.customerName}
                              <span className="block text-[11px] text-[#575F59]">{e.hotelName}</span>
                            </td>
                            <td className="py-2.5 pr-3 tabular-nums whitespace-nowrap">{e.checkIn}</td>
                            <td className="py-2.5 text-right">{e.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Existing Agent Login */}
            <div className="lg:col-span-5">
              <div className="border border-[#E3DDD0] bg-[#101D3A] p-8 text-[#F7F4ED]">
                <Lock className="h-6 w-6 text-[#D4B569]" strokeWidth={1.5} />
                <h2 className="mt-4 font-serif-display text-3xl">Partner Sign In</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#F7F4ED]/75">
                  Sign in with your approved travel agency credentials to access authorized B2B partner tariffs.
                </p>

                {authError && (
                  <div role="alert" className="mt-4 border border-[#D4B569]/50 bg-[#182B52] px-3.5 py-2.5 text-xs text-[#D4B569]">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleSignIn} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="b2b-email" className="block text-xs font-medium text-[#F7F4ED]/85">
                      Agency Email
                    </label>
                    <input
                      id="b2b-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 w-full border border-[#F7F4ED]/25 bg-[#182B52] px-3.5 py-2.5 text-sm text-[#F7F4ED] focus:border-[#D4B569] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="b2b-pass" className="block text-xs font-medium text-[#F7F4ED]/85">
                      Password
                    </label>
                    <input
                      id="b2b-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1.5 w-full border border-[#F7F4ED]/25 bg-[#182B52] px-3.5 py-2.5 text-sm text-[#F7F4ED] focus:border-[#D4B569] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={signingIn || !isSupabaseConfigured}
                    className="w-full bg-[#D4B569] px-5 py-3 text-sm font-semibold text-[#101D3A] hover:bg-[#e0c67e] disabled:opacity-60"
                  >
                    {signingIn ? 'Signing in…' : 'Sign In'}
                  </button>
                </form>
              </div>
            </div>

            {/* Agency Registration Request */}
            <div className="lg:col-span-7">
              {appSubmitted ? (
                <div className="border border-[#E3DDD0] bg-white p-10">
                  <CheckCircle2 className="h-9 w-9 text-[#101D3A]" strokeWidth={1.5} />
                  <h2 className="mt-4 font-serif-display text-3xl text-[#101D3A]">
                    Agency Application Received
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#575F59]">
                    Thank you for applying on behalf of {agencyName}. Our sales and distribution team will review your agency credentials and notify you once your B2B partner access is approved.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleApplication}
                  noValidate
                  className="space-y-5 border border-[#E3DDD0] bg-white p-8"
                >
                  <div className="flex items-start gap-3 border-b border-[#E3DDD0] pb-4">
                    <Briefcase className="mt-1 h-5 w-5 shrink-0 text-[#101D3A]" strokeWidth={1.5} />
                    <div>
                      <h2 className="font-serif-display text-3xl text-[#101D3A]">
                        Apply for Travel Agent Access
                      </h2>
                      <p className="mt-1 text-xs text-[#575F59]">
                        Submit your agency details for verification. Approved agencies receive dedicated B2B rates and quotation support.
                      </p>
                    </div>
                  </div>

                  {appError && (
                    <div role="alert" className="border border-[#9B2C2C]/30 bg-[#FEF2F2] px-4 py-3 text-xs text-[#9B2C2C]">
                      {appError}
                    </div>
                  )}

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ag-name" className="block text-xs font-medium text-[#202622]">Agency Name *</label>
                      <input
                        id="ag-name"
                        type="text"
                        required
                        value={agencyName}
                        onChange={(e) => setAgencyName(e.target.value)}
                        className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ag-contact" className="block text-xs font-medium text-[#202622]">Contact Person *</label>
                      <input
                        id="ag-contact"
                        type="text"
                        required
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ag-phone" className="block text-xs font-medium text-[#202622]">Phone Number *</label>
                      <input
                        id="ag-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ag-email" className="block text-xs font-medium text-[#202622]">Business Email *</label>
                      <input
                        id="ag-email"
                        type="email"
                        required
                        value={appEmail}
                        onChange={(e) => setAppEmail(e.target.value)}
                        className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ag-city" className="block text-xs font-medium text-[#202622]">City / State</label>
                      <input
                        id="ag-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ag-gst" className="block text-xs font-medium text-[#202622]">GST / Registration No.</label>
                      <input
                        id="ag-gst"
                        type="text"
                        value={gstNumber}
                        onChange={(e) => setGstNumber(e.target.value)}
                        className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ag-web" className="block text-xs font-medium text-[#202622]">Agency Website</label>
                    <input
                      id="ag-web"
                      type="text"
                      placeholder="https://"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="ag-notes" className="block text-xs font-medium text-[#202622]">Destinations &amp; Expected Volume</label>
                    <textarea
                      id="ag-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={appSubmitting || !isSupabaseConfigured}
                    className="bg-[#101D3A] px-7 py-3 text-sm font-semibold text-[#F7F4ED] hover:bg-[#182B52] disabled:opacity-60"
                  >
                    {appSubmitting ? 'Submitting Application…' : 'Submit B2B Application'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
