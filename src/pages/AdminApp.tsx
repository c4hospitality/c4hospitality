import React, { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getReadableAuthError, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchAllHotelsAdmin,
  fetchAllRoomCategoriesAdmin,
  fetchAuditLogs,
  fetchBookings,
  fetchContactMessages,
  fetchCustomers,
  fetchEnquiries,
  fetchHotelRates,
  fetchHotelSettlements,
  fetchNotifications,
  fetchPartnerEnquiries,
  fetchPayments,
  fetchProfiles,
  fetchQuotations,
  fetchRoomInventory,
  fetchAdminSiteSettings,
  fetchSitePageContent,
  fetchSiteSettings,
  fetchTravelAgents,
  initializeDefaultPortfolio,
} from '../lib/db';
import { BRAND_IMAGES, DEFAULT_PAGE_CONTENT, DEFAULT_SITE_SETTINGS } from '../lib/seedData';
import { Link, updateDocumentSeo } from '../lib/router';
import { AdminLayout, type AdminSection } from '../components/admin/AdminLayout';
import { AdminOverview } from '../components/admin/AdminOverview';
import { EnquiriesModule } from '../components/admin/EnquiriesModule';
import { BookingsModule } from '../components/admin/BookingsModule';
import { QuotationsModule } from '../components/admin/QuotationsModule';
import { B2BPortalAdminModule } from '../components/admin/B2BPortalAdminModule';
import { SettlementsModule } from '../components/admin/SettlementsModule';
import { NotificationsModule } from '../components/admin/NotificationsModule';
import {
  HotelManagementModule,
  RoomInventoryModule,
  RoomManagementModule,
} from '../components/admin/HotelsAndRoomsModules';
import { B2BRatesModule } from '../components/admin/B2BRatesModule';
import {
  CustomersModule,
  PaymentsModule,
} from '../components/admin/CustomersAndPaymentsModules';
import {
  ReportsModule,
  SettingsModule,
  StaffAndAuditModule,
  WebsiteContentModule,
} from '../components/admin/ReportsStaffContentModules';
import type {
  AppNotification,
  AuditLog,
  Booking,
  ContactMessage,
  Customer,
  Enquiry,
  Hotel,
  HotelRate,
  HotelSettlement,
  PartnerEnquiry,
  Payment,
  Quotation,
  RoomCategory,
  RoomInventory,
  SitePageContent,
  SiteSettings,
  StaffProfile,
  StaffRole,
  TravelAgent,
} from '../types/hospitality';

const STAFF_ROLES = new Set<StaffRole>([
  'super_admin',
  'admin',
  'reservation_manager',
  'reservation_executive',
  'sales_manager',
  'accounts_manager',
  'marketing_executive',
  'staff',
]);

export function AdminApp({ onPublicDataChanged }: { onPublicDataChanged: () => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  const [active, setActive] = useState<AdminSection>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [initializing, setInitializing] = useState(false);

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [rooms, setRooms] = useState<RoomCategory[]>([]);
  const [inventory, setInventory] = useState<RoomInventory[]>([]);
  const [rates, setRates] = useState<HotelRate[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [settlements, setSettlements] = useState<HotelSettlement[]>([]);
  const [travelAgents, setTravelAgents] = useState<TravelAgent[]>([]);
  const [partnerEnquiries, setPartnerEnquiries] = useState<PartnerEnquiry[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [content, setContent] = useState<SitePageContent>(DEFAULT_PAGE_CONTENT);

  useEffect(() => {
    updateDocumentSeo({
      title: 'Admin ERP – C4 Hospitality',
      description: 'Protected administration and reservation ERP portal for authorized C4 Hospitality staff.',
      path: '/admin',
    });
  }, []);

  const verifyUserRole = useCallback(async (nextUser: User | null) => {
    setUser(nextUser);
    setAuthError('');
    if (!nextUser || !supabase) {
      setRole(null);
      setAuthReady(true);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role_code, is_active')
        .eq('id', nextUser.id)
        .maybeSingle();

      if (error) {
        setRole(null);
        setAuthError('Unable to verify staff permissions. Confirm Supabase SQL migrations have been applied.');
      } else if (data && data.is_active === true && STAFF_ROLES.has(data.role_code as StaffRole)) {
        setRole(data.role_code as StaffRole);
      } else {
        setRole(null);
        setAuthError('This account is not authorized as active C4 Hospitality staff.');
      }
    } catch {
      setRole(null);
      setAuthError('Unable to verify staff permissions for this account.');
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) verifyUserRole(data.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) verifyUserRole(session?.user ?? null);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [verifyUserRole]);

  const isAdmin = role === 'admin' || role === 'super_admin';

  const refreshAll = useCallback(async () => {
    if (!role) return;
    setLoadingData(true);
    setLoadError('');
    try {
      const [h, r, inv, rt, enq, qts, bk, cust, pay, stl, agents, partners, msgs, notifs, st, cnt] =
        await Promise.all([
          fetchAllHotelsAdmin(),
          fetchAllRoomCategoriesAdmin(),
          fetchRoomInventory(),
          fetchHotelRates(),
          fetchEnquiries(),
          fetchQuotations(),
          fetchBookings(),
          fetchCustomers(),
          fetchPayments(),
          fetchHotelSettlements(),
          fetchTravelAgents(),
          fetchPartnerEnquiries(),
          fetchContactMessages(),
          fetchNotifications(),
          isAdmin ? fetchAdminSiteSettings() : fetchSiteSettings(),
          fetchSitePageContent(),
        ]);
      setHotels(h);
      setRooms(r);
      setInventory(inv);
      setRates(rt);
      setEnquiries(enq);
      setQuotations(qts);
      setBookings(bk);
      setCustomers(cust);
      setPayments(pay);
      setSettlements(stl);
      setTravelAgents(agents);
      setPartnerEnquiries(partners);
      setContactMessages(msgs);
      setNotifications(notifs);
      setSettings(st);
      setContent(cnt);
      if (isAdmin) {
        const [prof, logs] = await Promise.all([fetchProfiles(), fetchAuditLogs()]);
        setStaff(prof);
        setAuditLogs(logs);
      }
      onPublicDataChanged();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load ERP data.';
      setLoadError(message);
    } finally {
      setLoadingData(false);
    }
  }, [role, isAdmin, onPublicDataChanged]);

  useEffect(() => {
    if (authReady && role) {
      refreshAll();
    }
  }, [authReady, role, refreshAll]);

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSigningIn(true);
    setAuthError('');
    setAuthNotice('');
    try {
      if (resetMode) {
        const { error } = await supabase.auth.resetPasswordForEmail(emailInput.trim(), {
          redirectTo: `${window.location.origin}/admin`,
        });
        if (error) throw error;
        setAuthNotice('Password reset link sent. Please check your inbox.');
        setResetMode(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: emailInput.trim(),
          password: passwordInput,
        });
        if (error) throw error;
      }
    } catch (err) {
      setAuthError(getReadableAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setRole(null);
    setUser(null);
  };

  const handleInitPortfolio = async () => {
    setInitializing(true);
    try {
      await initializeDefaultPortfolio();
      await refreshAll();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to initialize portfolio.');
    } finally {
      setInitializing(false);
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#101D3A] px-6 text-[#F7F4ED]">
        <div className="w-full max-w-xl border border-[#D4B569]/35 bg-[#182B52] p-8 sm:p-10">
          <img
            src={BRAND_IMAGES.logo}
            alt="C4 Hospitality logo"
            className="h-28 w-28 object-contain drop-shadow-[0_6px_22px_rgba(212,181,105,0.28)]"
          />
          <h1 className="mt-5 font-serif-display text-4xl text-[#F7F4ED]">
            Connect Supabase to Activate Admin ERP
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#F7F4ED]/80">
            This application uses Supabase PostgreSQL, Authentication, Storage, and Row Level Security. Configure your environment variables and run the SQL migrations before signing in.
          </p>
          <ol className="mt-6 space-y-2 border-t border-[#F7F4ED]/15 pt-5 text-xs leading-relaxed text-[#F7F4ED]/85">
            <li>1. Add <code className="font-mono text-[#D4B569]">VITE_SUPABASE_URL</code> and <code className="font-mono text-[#D4B569]">VITE_SUPABASE_ANON_KEY</code> to your environment.</li>
            <li>2. Run the SQL migration files in <code className="font-mono text-[#D4B569]">supabase/migrations/</code> in order (01 through 05).</li>
            <li>3. Create your admin user in Supabase Auth and assign <code className="font-mono text-[#D4B569]">super_admin</code> in <code className="font-mono text-[#D4B569]">public.profiles</code>.</li>
          </ol>
          <p className="mt-5 text-xs text-[#D4B569]">
            See SUPABASE_SETUP.md in the project root for full setup instructions.
          </p>
          <div className="mt-7">
            <Link
              to="/"
              className="inline-flex items-center bg-[#D4B569] px-5 py-2.5 text-xs font-semibold text-[#101D3A] hover:bg-[#d5b982]"
            >
              Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F4ED] text-sm text-[#575F59]">
        Verifying Supabase session…
      </div>
    );
  }

  if (!user || !role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#101D3A] px-6 text-[#F7F4ED]">
        <div className="w-full max-w-md border border-[#D4B569]/30 bg-[#182B52] p-8 sm:p-10">
          <img
            src={BRAND_IMAGES.logo}
            alt="C4 Hospitality logo"
            className="h-28 w-28 object-contain drop-shadow-[0_6px_22px_rgba(212,181,105,0.28)]"
          />
          <h1 className="mt-5 font-serif-display text-4xl text-[#F7F4ED]">
            C4 Hospitality Admin
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#F7F4ED]/80">
            Protected ERP for enquiries, quotations, bookings, settlements, and confidential B2B contract rates. Authorized staff only.
          </p>

          {authError && (
            <div role="alert" className="mt-5 border border-[#D4B569]/50 bg-[#101D3A] px-4 py-3 text-xs text-[#D4B569]">
              {authError}
            </div>
          )}
          {authNotice && (
            <div role="status" className="mt-5 border border-[#F7F4ED]/30 bg-[#101D3A] px-4 py-3 text-xs text-[#F7F4ED]">
              {authNotice}
            </div>
          )}

          {!user ? (
            <form onSubmit={handlePasswordSignIn} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-[#F7F4ED]/85">
                  Staff Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@c4hospitality.com"
                  className="mt-1.5 w-full border border-[#F7F4ED]/25 bg-[#101D3A] px-3.5 py-2.5 text-sm text-[#F7F4ED] placeholder:text-[#F7F4ED]/40 focus:border-[#D4B569] focus:outline-none"
                />
              </div>

              {!resetMode && (
                <div>
                  <label htmlFor="admin-password" className="block text-xs font-medium text-[#F7F4ED]/85">
                    Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="mt-1.5 w-full border border-[#F7F4ED]/25 bg-[#101D3A] px-3.5 py-2.5 text-sm text-[#F7F4ED] focus:border-[#D4B569] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="w-full bg-[#D4B569] px-5 py-3 text-sm font-semibold text-[#101D3A] transition-colors hover:bg-[#e0c67e] disabled:opacity-60"
              >
                {signingIn
                  ? 'Please wait…'
                  : resetMode
                    ? 'Send Password Reset Email'
                    : 'Sign In'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setResetMode((prev) => !prev);
                  setAuthError('');
                  setAuthNotice('');
                }}
                className="w-full text-center text-xs text-[#F7F4ED]/70 hover:text-[#D4B569]"
              >
                {resetMode ? 'Back to Sign In' : 'Forgot password?'}
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-3">
              <p className="text-xs text-[#F7F4ED]/75">Signed in as {user.email}</p>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full border border-[#F7F4ED]/40 px-5 py-3 text-sm font-semibold text-[#F7F4ED] hover:border-[#D4B569]"
              >
                Sign Out &amp; Switch Account
              </button>
            </div>
          )}

          <Link
            to="/"
            className="mt-6 block text-center text-xs text-[#F7F4ED]/70 hover:text-[#D4B569]"
          >
            Return to Public Website
          </Link>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AdminLayout
      active={active}
      onSelect={setActive}
      userEmail={user.email || ''}
      role={role}
      unreadCount={unreadCount}
      onSignOut={handleSignOut}
      onRefresh={refreshAll}
      refreshing={loadingData}
    >
      {loadError && (
        <div role="alert" className="mb-6 border border-[#9B2C2C]/30 bg-[#FEF2F2] px-4 py-3 text-xs text-[#9B2C2C]">
          {loadError}
        </div>
      )}

      {active === 'overview' && (
        <AdminOverview
          enquiries={enquiries}
          bookings={bookings}
          hotels={hotels}
          isAdmin={isAdmin}
          onInitializePortfolio={handleInitPortfolio}
          initializing={initializing}
          onNavigate={setActive}
        />
      )}
      {active === 'enquiries' && (
        <EnquiriesModule
          enquiries={enquiries}
          bookings={bookings}
          hotels={hotels}
          rooms={rooms}
          rates={rates}
          staff={staff}
          isAdmin={isAdmin}
          onRefresh={refreshAll}
        />
      )}
      {active === 'quotations' && (
        <QuotationsModule
          quotations={quotations}
          enquiries={enquiries}
          hotels={hotels}
          settings={settings}
          onRefresh={refreshAll}
        />
      )}
      {active === 'bookings' && (
        <BookingsModule
          bookings={bookings}
          hotels={hotels}
          rooms={rooms}
          rates={rates}
          settings={settings}
          isAdmin={isAdmin}
          onRefresh={refreshAll}
        />
      )}
      {active === 'hotels' && (
        <HotelManagementModule
          hotels={hotels}
          isAdmin={isAdmin}
          onInitializePortfolio={handleInitPortfolio}
          onRefresh={refreshAll}
        />
      )}
      {active === 'rooms' && (
        <RoomManagementModule
          hotels={hotels}
          rooms={rooms}
          isAdmin={isAdmin}
          onRefresh={refreshAll}
        />
      )}
      {active === 'inventory' && (
        <RoomInventoryModule
          hotels={hotels}
          rooms={rooms}
          inventory={inventory}
          onRefresh={refreshAll}
        />
      )}
      {active === 'rates' && (
        <B2BRatesModule
          hotels={hotels}
          rooms={rooms}
          rates={rates}
          isAdmin={isAdmin}
          onRefresh={refreshAll}
        />
      )}
      {active === 'b2b' && (
        <B2BPortalAdminModule
          travelAgents={travelAgents}
          partnerEnquiries={partnerEnquiries}
          contactMessages={contactMessages}
          onRefresh={refreshAll}
        />
      )}
      {active === 'customers' && (
        <CustomersModule
          customers={customers}
          enquiries={enquiries}
          bookings={bookings}
          onRefresh={refreshAll}
        />
      )}
      {active === 'payments' && (
        <PaymentsModule
          bookings={bookings}
          payments={payments}
          settings={settings}
          onRefresh={refreshAll}
        />
      )}
      {active === 'settlements' && (
        <SettlementsModule
          hotels={hotels}
          bookings={bookings}
          payments={payments}
          settlements={settlements}
          settings={settings}
          onRefresh={refreshAll}
        />
      )}
      {active === 'notifications' && (
        <NotificationsModule notifications={notifications} onRefresh={refreshAll} />
      )}
      {active === 'reports' && (
        <ReportsModule enquiries={enquiries} bookings={bookings} rates={rates} />
      )}
      {active === 'staff' && isAdmin && (
        <StaffAndAuditModule staff={staff} auditLogs={auditLogs} onRefresh={refreshAll} />
      )}
      {active === 'content' && isAdmin && (
        <WebsiteContentModule content={content} onSaved={refreshAll} />
      )}
      {active === 'settings' && isAdmin && (
        <SettingsModule settings={settings} onSaved={refreshAll} />
      )}
    </AdminLayout>
  );
}
