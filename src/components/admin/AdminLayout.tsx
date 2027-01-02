import React, { useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Bell,
  Briefcase,
  Building2,
  CalendarCheck2,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Grid,
  Inbox,
  Landmark,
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
  | 'quotations'
  | 'bookings'
  | 'hotels'
  | 'rooms'
  | 'inventory'
  | 'rates'
  | 'b2b'
  | 'customers'
  | 'payments'
  | 'settlements'
  | 'notifications'
  | 'reports'
  | 'staff'
  | 'content'
  | 'settings';

const NAV_ITEMS: {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}[] = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'quotations', label: 'Quotations', icon: FileSpreadsheet },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck2 },
  { id: 'hotels', label: 'Hotel Management', icon: Building2 },
  { id: 'rooms', label: 'Room Management', icon: BedDouble },
  { id: 'inventory', label: 'Room Inventory', icon: Grid },
  { id: 'rates', label: 'B2B Rate Management', icon: Lock },
  { id: 'b2b', label: 'Agents & Partners', icon: Briefcase },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'payments', label: 'Payment Tracking', icon: CreditCard },
  { id: 'settlements', label: 'Hotel Settlements', icon: Landmark },
  { id: 'notifications', label: 'Notifications', icon: Bell },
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
  unreadCount?: number;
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
  unreadCount = 0,
  onSignOut,
  onRefresh,
  refreshing,
  children,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAdmin = role === 'admin' || role === 'super_admin';
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const activeLabel = visibleItems.find((i) => i.id === active)?.label || 'Dashboard Overview';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#101D3A] text-[#F7F4ED]">
      <div className="flex h-20 items-center justify-between border-b border-[#F7F4ED]/10 px-4">
        <Link to="/" className="group flex items-center gap-3 whitespace-nowrap">
          <img
            src={BRAND_IMAGES.logo}
            alt="C4 Hospitality logo"
            className="h-14 w-14 shrink-0 object-contain drop-shadow-[0_2px_10px_rgba(212,181,105,0.25)] transition-transform duration-300 group-hover:scale-105"
          />
          <span className="flex flex-col leading-none">
            <span className="font-serif-display text-xl font-semibold text-[#D4B569]">
              C4 Hospitality
            </span>
            <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.18em] text-[#F7F4ED]/65">
              Admin ERP
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="text-[#F7F4ED]/70 lg:hidden"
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
              className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#182B52] text-[#D4B569]'
                  : 'text-[#F7F4ED]/80 hover:bg-[#182B52]/60 hover:text-[#F7F4ED]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'notifications' && unreadCount > 0 && (
                <span className="ml-2 font-mono text-[10px] font-semibold text-[#D4B569] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#F7F4ED]/10 p-4 text-xs">
        <p className="truncate font-medium text-[#F7F4ED]">{userEmail}</p>
        <p className="mt-0.5 text-[#D4B569] capitalize">{role.replace(/_/g, ' ')}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <Link to="/" className="text-[#F7F4ED]/70 hover:text-[#D4B569]">
            View Website
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-[#F7F4ED]/70 hover:text-[#F7F4ED]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F4ED] text-[#202622]">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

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
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E3DDD0] bg-white px-5 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar menu"
              className="border border-[#E3DDD0] p-2 text-[#101D3A] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-[#575F59] truncate">
                Admin ERP <span aria-hidden="true">/</span> {activeLabel}
              </p>
              <h1 className="font-serif-display text-2xl font-medium text-[#101D3A] leading-none truncate">
                {activeLabel}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="border border-[#E3DDD0] bg-[#F7F4ED] px-4 py-2 text-xs font-semibold text-[#101D3A] hover:border-[#101D3A] disabled:opacity-60 whitespace-nowrap shrink-0"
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
