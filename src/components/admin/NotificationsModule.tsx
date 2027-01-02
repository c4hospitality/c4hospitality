import React from 'react';
import { Bell, Check } from 'lucide-react';
import { formatTimestamp, markNotificationRead } from '../../lib/db';
import type { AppNotification } from '../../types/hospitality';

interface NotificationsModuleProps {
  notifications: AppNotification[];
  onRefresh: () => void;
}

export function NotificationsModule({ notifications, onRefresh }: NotificationsModuleProps) {
  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif-display text-2xl text-[#101D3A]">Notifications</h2>
        <p className="text-xs text-[#575F59]">
          Internal alerts for new enquiries, bookings, payments, partner applications, and follow-ups.
        </p>
      </div>

      <div className="divide-y divide-[#E3DDD0] border border-[#E3DDD0] bg-white">
        {notifications.length === 0 ? (
          <div className="px-6 py-12 text-center text-xs text-[#575F59]">
            <Bell className="mx-auto mb-3 h-6 w-6 text-[#D4B569]" strokeWidth={1.5} />
            You are all caught up. No notifications recorded yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-4 p-5 text-xs ${
                n.isRead ? 'bg-white' : 'bg-[#F7F4ED]/70'
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase tracking-wider text-[#8F763B]">
                  {n.category.replace(/_/g, ' ')} · {formatTimestamp(n.createdAt)}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#101D3A]">{n.title}</p>
                <p className="mt-1 text-[#575F59] leading-relaxed">{n.message}</p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(n.id)}
                  className="inline-flex items-center gap-1 border border-[#E3DDD0] bg-white px-3 py-1.5 font-semibold text-[#101D3A] hover:border-[#101D3A] shrink-0"
                >
                  <Check className="h-3.5 w-3.5" />
                  Mark Read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
