import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ImageLightboxProvider } from './components/ImageLightbox';
import { PublicLayout } from './components/PublicLayout';
import { RouterProvider, useRouter } from './lib/router';
import {
  fetchPublicHotels,
  fetchSitePageContent,
  fetchSiteSettings,
} from './lib/db';
import {
  DEFAULT_PAGE_CONTENT,
  DEFAULT_SITE_SETTINGS,
  INITIAL_HOTELS,
} from './lib/seedData';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { HotelsPage } from './pages/HotelsPage';
import { HotelDetailPage } from './pages/HotelDetailPage';
import { ServicesPage } from './pages/ServicesPage';
import { EnquirePage } from './pages/EnquirePage';
import { PartnerPage } from './pages/PartnerPage';
import { ContactPage } from './pages/ContactPage';
import {
  CancellationPolicyPage,
  CookiePolicyPage,
  NotFoundPage,
  PrivacyPage,
  TermsPage,
} from './pages/LegalPages';
import type { Hotel, SitePageContent, SiteSettings } from './types/hospitality';

const B2BPortalPage = lazy(() =>
  import('./pages/B2BPortalPage').then((m) => ({ default: m.B2BPortalPage })),
);
const AdminApp = lazy(() =>
  import('./pages/AdminApp').then((m) => ({ default: m.AdminApp })),
);

function RouteLoader({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={`flex min-h-[55vh] flex-col items-center justify-center px-6 py-20 text-center ${
        dark ? 'min-h-screen bg-[#123C32] text-[#F7F4ED]' : 'bg-[#F7F4ED] text-[#123C32]'
      }`}
    >
      <span
        className={`h-8 w-8 animate-spin rounded-full border-2 border-t-transparent ${
          dark ? 'border-[#C6A66B]' : 'border-[#123C32]'
        }`}
        aria-hidden="true"
      />
      <p className="mt-4 font-serif-display text-xl tracking-wide">Loading C4 Hospitality…</p>
    </div>
  );
}

function AppRoutes() {
  const { path } = useRouter();
  const [hotels, setHotels] = useState<Hotel[]>(INITIAL_HOTELS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [content, setContent] = useState<SitePageContent>(DEFAULT_PAGE_CONTENT);

  const loadPublicData = useCallback(async () => {
    const [h, s, c] = await Promise.all([
      fetchPublicHotels(),
      fetchSiteSettings(),
      fetchSitePageContent(),
    ]);
    setHotels(h);
    setSettings(s);
    setContent(c);
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  // Protected Admin ERP route (separate layout & lazy-loaded chunk from public website)
  if (path === '/admin' || path.startsWith('/admin/')) {
    return (
      <Suspense fallback={<RouteLoader dark />}>
        <AdminApp onPublicDataChanged={loadPublicData} />
      </Suspense>
    );
  }

  let pageNode: React.ReactNode;
  if (path === '/' || path === '') {
    pageNode = <HomePage hotels={hotels} settings={settings} content={content} />;
  } else if (path === '/about') {
    pageNode = <AboutPage settings={settings} content={content} />;
  } else if (path === '/hotels') {
    pageNode = <HotelsPage hotels={hotels} />;
  } else if (path.startsWith('/hotels/')) {
    const slug = decodeURIComponent(path.replace('/hotels/', '').replace(/\/$/, ''));
    const hotel = hotels.find((h) => h.slug === slug || h.id === slug) ?? null;
    pageNode = <HotelDetailPage hotel={hotel} settings={settings} />;
  } else if (path === '/services') {
    pageNode = <ServicesPage content={content} />;
  } else if (path === '/enquire') {
    pageNode = <EnquirePage hotels={hotels} settings={settings} />;
  } else if (path === '/partner') {
    pageNode = <PartnerPage />;
  } else if (path === '/b2b') {
    pageNode = (
      <Suspense fallback={<RouteLoader />}>
        <B2BPortalPage hotels={hotels} settings={settings} />
      </Suspense>
    );
  } else if (path === '/contact') {
    pageNode = <ContactPage settings={settings} />;
  } else if (path === '/privacy') {
    pageNode = <PrivacyPage content={content} settings={settings} />;
  } else if (path === '/terms') {
    pageNode = <TermsPage content={content} settings={settings} />;
  } else if (path === '/cancellation') {
    pageNode = <CancellationPolicyPage content={content} settings={settings} />;
  } else if (path === '/cookies') {
    pageNode = <CookiePolicyPage content={content} settings={settings} />;
  } else {
    pageNode = <NotFoundPage />;
  }

  return (
    <PublicLayout settings={settings} hotels={hotels}>
      {pageNode}
    </PublicLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ImageLightboxProvider>
        <RouterProvider>
          <AppRoutes />
        </RouterProvider>
      </ImageLightboxProvider>
    </ErrorBoundary>
  );
}
