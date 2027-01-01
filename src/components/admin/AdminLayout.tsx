import React, { useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Building2,
  CalendarCheck2,
  CreditCard,
  FileText,
  Grid,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Link } from '../../lib/router';
import { BRAND_IMAGES } from '../../lib/seedData';
import type { StaffRole } from '../../types/hospitality';

export type AdminSection =
  | 'overview'
  | 'enquiries'
  | 'bookings'
  | 'hotels'
  | 'rooms'
  | 'inventory'
  | 'rates'
  | 'customers'
  | 'payments'
  | 'reports'
  | 'staff'
  | 'content'
  | 'settings';

const NAV_ITEMS: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }>; adminOnly?: boolean }[] = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck2 },
  { id: 'hotels', label: 'Hotel Management', icon: Building2 },
  { id: 'rooms', label: 'Room Management', icon: BedDouble },
  { id: 'inventory', label: 'Room Inventory', icon: Grid },
  { id: 'rates', label: 'B2B Rate Management', icon: Lock },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'payments', label: 'Payment Tracking', icon: CreditCard },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'staff', label: 'Staff & Audit Logs', icon: ShieldCheck, adminOnly: true },
  { id: 'content', label: 'Website Content', icon: FileText, adminOnly: true },
  { id: 'settings', label: 'Settings', icon: Settings, adminOnly: true },
];

interface AdminLayoutProps {
  active: AdminSection;
  onSelect: (section: AdminSection) => void;
  userEmail: string;
  role: StaffRole;
  onSignOut: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  children: React.ReactNode;
}

export function AdminLayout({
  active,
  onSelect,
  userEmail,
  role,
  onSignOut,
  onRefresh,
  refreshing,
  children,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || role === 'admin');
  const activeLabel = visibleItems.find((i) => i.id === active)?.label || 'Dashboard Overview';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#102A23] text-[#F8F7F2]">
      <div className="flex h-16 items-center justify-between border-b border-[#F8F7F2]/10 px-4">
        <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap">
          <img
            src={BRAND_IMAGES.logo}
            alt="C4 Hospitality logo"
            className="h-9 w-auto rounded-[2px] border border-[#D6BD88]/40 object-cover"
          />
          <span className="font-serif-display text-xl text-[#D6BD88]">
            C4 Hospitality
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="text-[#F8F7F2]/70 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Admin sidebar" className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#173D32] text-[#D6BD88]'
                  : 'text-[#F8F7F2]/75 hover:bg-[#173D32]/60 hover:text-[#F8F7F2]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#F8F7F2]/10 p-4 text-xs">
        <p className="truncate font-medium text-[#F8F7F2]">{userEmail}</p>
        <p className="mt-0.5 text-[#D6BD88] capitalize">{role} account</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <Link to="/" className="text-[#F8F7F2]/70 hover:text-[#D6BD88]">
            View Website
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-[#F8F7F2]/70 hover:text-[#F8F7F2]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F2EB] text-[#252A27]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close sidebar overlay"
            className="flex-1 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E5E2D9] bg-white px-5 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar menu"
              className="border border-[#E5E2D9] p-2 text-[#173D32] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-[#5A625D] truncate">
                Admin Portal <span aria-hidden="true">/</span> {activeLabel}
              </p>
              <h1 className="font-serif-display text-2xl font-medium text-[#173D32] leading-none truncate">
                {activeLabel}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="border border-[#E5E2D9] bg-[#F8F7F2] px-4 py-2 text-xs font-semibold text-[#173D32] hover:border-[#173D32] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {refreshing ? 'Refreshing…' : 'Refresh Data'}
          </button>
        </header>

        <main className="flex-1 p-5 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
