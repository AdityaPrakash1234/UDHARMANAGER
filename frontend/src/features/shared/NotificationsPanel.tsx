"use client";

import { Check, CheckCheck, Bell } from "lucide-react";
import { formatDateShort, formatINR } from "@/lib/format";
import type { AppNotification } from "@/types";

interface NotificationsPanelProps {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function NotificationsPanel({
  notifications,
  unreadCount,
  loading,
  onMarkRead,
  onMarkAllRead,
}: NotificationsPanelProps) {
  return (
    <div className="rounded-2xl border border-border bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Bell className="h-5 w-5 text-charcoal" />
          <h3 className="text-base font-semibold text-charcoal">Notifications</h3>
          {unreadCount > 0 && (
            <span className="rounded-full bg-brand-green px-2.5 py-0.5 text-xs font-semibold text-charcoal">
              {unreadCount} unread
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-charcoal hover:bg-surface-muted transition"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-6 text-sm text-ink-muted">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="p-8 text-center text-sm text-ink-muted">
          No notifications yet. Activity updates will appear here.
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between ${
                n.is_read ? "bg-white" : "bg-brand-green-soft/45"
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {!n.is_read && (
                    <span className="h-2 w-2 rounded-full bg-charcoal" aria-label="Unread" />
                  )}
                  <span className="text-sm font-semibold text-charcoal">{n.title}</span>
                  {n.shop_name && (
                    <span className="rounded-md bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-muted">
                      {n.shop_name}
                    </span>
                  )}
                </div>
                <p className="text-sm text-charcoal/90">{n.event_description}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                  {n.transaction_type && <span>Type: {n.transaction_type}</span>}
                  {n.amount && <span>Amount: {formatINR(n.amount)}</span>}
                  {n.transaction_date && <span>Tx Date: {formatDateShort(n.transaction_date)}</span>}
                  {n.created_at_ist && <span>{n.created_at_ist}</span>}
                </div>
              </div>
              {!n.is_read && (
                <button
                  type="button"
                  onClick={() => onMarkRead(n.id)}
                  className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-border bg-white px-2.5 py-1 text-xs font-medium text-charcoal hover:bg-surface-muted transition"
                >
                  <Check className="h-3.5 w-3.5" />
                  Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
