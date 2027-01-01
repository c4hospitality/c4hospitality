import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  fetchAllHotelsAdmin,
  fetchAllRoomCategoriesAdmin,
  fetchAuditLogs,
  fetchBookings,
  fetchCustomers,
  fetchEnquiries,
  fetchHotelRates,
  fetchPayments,
  fetchProfiles,
  fetchRoomInventory,
  fetchSitePageContent,
  fetchSiteSettings,
  initializeDefaultPortfolio,
} from '../lib/db';
import { BRAND_IMAGES, DEFAULT_PAGE_CONTENT, DEFAULT_SITE_SETTINGS } from '../lib/seedData';
import { Link, updateDocumentSeo } from '../lib/router';
import { AdminLayout, type AdminSection } from '../components/admin/AdminLayout';
import { AdminOverview } from '../components/admin/AdminOverview';
import { EnquiriesModule } from '../components/admin/EnquiriesModule';
import { BookingsModule } from '../components/admin/BookingsModule';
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
  AuditLog,
  Booking,
  Customer,
  Enquiry,
  Hotel,
  HotelRate,
  Payment,
  RoomCategory,
  RoomInventory,
  SitePageContent,
  SiteSettings,
  StaffProfile,
  StaffRole,
} from '../types/hospitality';

export function AdminApp({ onPublicDataChanged }: { onPublicDataChanged: () => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [authError, setAuthError] = useState('');
  const [active, setActive] = useState<AdminSection>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [initializing, setInitializing] = useState(false);

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [rooms, setRooms] = useState<RoomCategory[]>([]);
  const [inventory, setInventory] = useState<RoomInventory[]>([]);
  const [rates, setRates] = useState<HotelRate[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [content, setContent] = useState<SitePageContent>(DEFAULT_PAGE_CONTENT);

  useEffect(() => {
    updateDocumentSeo({
      title: 'Admin CRM – C4 Hospitality',
      description: 'Protected administration and reservation CRM portal for authorized C4 Hospitality staff.',
      path: '/admin',
    });
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      if (!nextUser) {
        setRole(null);
        setAuthReady(true);
        return;
      }
      if (!nextUser.emailVerified) {
        setRole(null);
        setAuthError('A verified email account is required for C4 Hospitality admin access.');
        setAuthReady(true);
        return;
      }
      if (nextUser.email === BOOTSTRAP_ADMIN_EMAIL) {
        setRole('admin');
        setAuthReady(true);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'profiles', nextUser.uid));
        if (snap.exists() && snap.data().isActive === true) {
          setRole(snap.data().role as StaffRole);
        } else {
          setRole(null);
          setAuthError('This account is not authorized to access the C4 Hospitality admin panel.');
        }
      } catch {
        setRole(null);
        setAuthError('Unable to verify staff permissions for this account.');
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshAll = useCallback(async () => {
    if (!role) return;
    setLoadingData(true);
    try {
      const [h, r, inv, rt, enq, bk, cust, pay, st, cnt] = await Promise.all([
        fetchAllHotelsAdmin(),
        fetchAllRoomCategoriesAdmin(),
        fetchRoomInventory(),
        fetchHotelRates(),
        fetchEnquiries(),
        fetchBookings(),
        fetchCustomers(),
        fetchPayments(),
        fetchSiteSettings(),
        fetchSitePageContent(),
      ]);
      setHotels(h);
      setRooms(r);
      setInventory(inv);
      setRates(rt);
      setEnquiries(enq);
      setBookings(bk);
      setCustomers(cust);
      setPayments(pay);
      setSettings(st);
      setContent(cnt);
      if (role === 'admin') {
        const [prof, logs] = await Promise.all([fetchProfiles(), fetchAuditLogs()]);
        setStaff(prof);
        setAuditLogs(logs);
      }
      onPublicDataChanged();
    } catch (err) {
      console.error('Admin data load error:', err);
    } finally {
      setLoadingData(false);
    }
  }, [role, onPublicDataChanged]);

  useEffect(() => {
    if (authReady && role) {
      refreshAll();
    }
  }, [authReady, role, refreshAll]);

  const handleInitPortfolio = async () => {
    setInitializing(true);
    try {
      await initializeDefaultPortfolio();
      await refreshAll();
    } finally {
      setInitializing(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F7F2] text-sm text-[#5A625D]">
        Verifying session…
      </div>
    );
  }

  if (!user || !role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#102A23] px-6 text-[#F8F7F2]">
        <div className="w-full max-w-md border border-[#D6BD88]/30 bg-[#173D32] p-8 sm:p-10">
          <img
            src={BRAND_IMAGES.logo}
            alt="C4 Hospitality logo"
            className="h-24 w-auto rounded-[2px] border border-[#D6BD88]/40 object-cover"
          />
          <h1 className="mt-5 font-serif-display text-4xl text-[#F8F7F2]">
            C4 Hospitality Admin
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#F8F7F2]/75">
            Protected CRM for reservation enquiries, bookings, hotel management, and confidential B2B contract rates. Authorized personnel only.
          </p>

          {authError && (
            <div role="alert" className="mt-5 border border-[#D6BD88]/50 bg-[#102A23] px-4 py-3 text-xs text-[#D6BD88]">
              {authError}
            </div>
          )}

          <div className="mt-7 space-y-3">
            {!user ? (
              <button
                type="button"
                onClick={() => signInWithGoogle().catch((e) => setAuthError(e.message))}
                className="w-full bg-[#D6BD88] px-5 py-3 text-sm font-semibold text-[#102A23] transition-colors hover:bg-[#e2cea1]"
              >
                Sign In With Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signOutUser()}
                className="w-full border border-[#F8F7F2]/40 px-5 py-3 text-sm font-semibold text-[#F8F7F2] hover:border-[#D6BD88]"
              >
                Sign Out &amp; Switch Account
              </button>
            )}
            <Link
              to="/"
              className="block text-center text-xs text-[#F8F7F2]/70 hover:text-[#D6BD88] pt-2"
            >
              Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = role === 'admin';

  return (
    <AdminLayout
      active={active}
      onSelect={setActive}
      userEmail={user.email || ''}
      role={role}
      onSignOut={() => signOutUser()}
      onRefresh={refreshAll}
      refreshing={loadingData}
    >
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
          staff={staff}
          isAdmin={isAdmin}
          onRefresh={refreshAll}
        />
      )}
      {active === 'bookings' && (
        <BookingsModule
          bookings={bookings}
          hotels={hotels}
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
      {active === 'customers' && (
        <CustomersModule
          customers={customers}
          enquiries={enquiries}
          bookings={bookings}
          onRefresh={refreshAll}
        />
      )}
      {active === 'payments' && (
        <PaymentsModule bookings={bookings} payments={payments} onRefresh={refreshAll} />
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
