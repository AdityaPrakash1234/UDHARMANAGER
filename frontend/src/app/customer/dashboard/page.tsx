"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  KeyRound,
  Link2,
  LogOut,
  Phone,
  Store,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ChangePasswordModal } from "@/components/ChangePasswordModal";
import {
  CustomerStatusBadge,
  LinkRequestBadge,
  TransactionTypeBadge,
} from "@/components/StatusBadge";
import { NotificationsPanel } from "@/features/shared/NotificationsPanel";
import { useAuth } from "@/hooks/useAuth";
import { formatDateShort, formatINR } from "@/lib/format";
import { ApiClientError } from "@/services/api";
import {
  createLedgerLinkRequest,
  getCustomerMyLedgers,
  listCustomerLinkRequests,
} from "@/services/customerPortalService";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notificationService";
import type { AppNotification, CustomerMyLedgersData, LedgerLinkRequest } from "@/types";

export default function CustomerDashboardPage() {
  const { user, loading: authLoading, signOut } = useAuth("CUSTOMER");
  const [data, setData] = useState<CustomerMyLedgersData | null>(null);
  const [linkRequests, setLinkRequests] = useState<LedgerLinkRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [mobileInput, setMobileInput] = useState("");
  const [requestingLink, setRequestingLink] = useState(false);
  const [linkFeedback, setLinkFeedback] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [changePwOpen, setChangePwOpen] = useState(false);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [ledgersRes, reqRes, notifRes] = await Promise.all([
        getCustomerMyLedgers(),
        listCustomerLinkRequests(),
        listNotifications(1, 25),
      ]);
      setData(ledgersRes);
      setLinkRequests(reqRes);
      setNotifications(notifRes.notifications);
      setUnreadCount(notifRes.meta.unread_count ?? ledgersRes.unread_notifications_count);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not load your dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setMobileInput(user.mobile_number);
      loadAll();
    }
  }, [user, loadAll]);

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkFeedback(null);
    setError(null);
    setRequestingLink(true);
    try {
      const res = await createLedgerLinkRequest(mobileInput);
      setLinkRequests(res.requests);
      setLinkFeedback(
        res.message ||
          (res.created_count > 0
            ? "Link request sent. You will see the shop ledger once the shopkeeper approves."
            : "No new unlinked shop ledgers matched your mobile number.")
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to submit link request.");
    } finally {
      setRequestingLink(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    await loadAll();
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    await loadAll();
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-surface-muted flex items-center justify-center">
        <p className="text-sm font-medium text-ink-muted">Loading customer portal...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-muted">
      <header className="sticky top-0 z-20 border-b border-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <BrandLogo href="/customer/dashboard" showTagline />
          <div className="flex items-center gap-2.5">
            <a
              href="#customer-notifications"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium text-charcoal hover:bg-surface-muted"
            >
              <Bell className="h-4 w-4" />
              <span>Alerts</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-brand-green px-2 py-0.5 text-[11px] font-bold text-charcoal">
                  {unreadCount}
                </span>
              )}
            </a>
            <button
              type="button"
              onClick={() => setChangePwOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium text-charcoal hover:bg-surface-muted"
            >
              <KeyRound className="h-4 w-4" />
              <span className="hidden sm:inline">Change Password</span>
            </button>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-xl bg-charcoal px-3 py-2 text-xs font-semibold text-white hover:bg-charcoal-deep"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {/* Welcome Banner */}
        <section className="rounded-2xl border border-border bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Customer Ledger Overview
              </p>
              <h1 className="mt-1 text-2xl font-bold text-charcoal">
                Welcome, {user.full_name}
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Registered Mobile: {user.mobile_number} &middot; Independent shop-by-shop records
              </p>
            </div>
            <div className="text-xs text-ink-muted rounded-xl bg-surface-muted px-3.5 py-2 border border-border">
              Read-only verified ledger view
            </div>
          </div>

          {/* Combined Outstanding & Combined Advance Separately */}
          {data && (
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-surface-muted p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Combined Outstanding
                </p>
                <p className="mt-2 text-2xl font-bold text-charcoal">
                  {formatINR(data.summary.combined_outstanding)}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Sum of positive balances owed across shops
                </p>
              </div>

              <div className="rounded-2xl border border-brand-green bg-brand-green-soft/60 p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-charcoal/80">
                  Combined Advance
                </p>
                <p className="mt-2 text-2xl font-bold text-charcoal">
                  {formatINR(data.summary.combined_advance)}
                </p>
                <p className="mt-1 text-xs text-charcoal/70">
                  Shown separately &middot; never offset across shops
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-white p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Linked Shops
                </p>
                <p className="mt-2 text-2xl font-bold text-charcoal">
                  {data.summary.linked_shops_count}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Approved shopkeeper connections
                </p>
              </div>
            </div>
          )}
        </section>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Shop Cards */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-charcoal">Your Shop Ledgers</h2>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-ink-muted">
              Loading your shop ledgers...
            </div>
          ) : !data || data.shops.length === 0 ? (
            <div className="rounded-2xl border border-border bg-white p-8 text-center">
              <Store className="mx-auto h-8 w-8 text-ink-muted" />
              <p className="mt-3 text-sm font-semibold text-charcoal">No linked shops yet</p>
              <p className="mt-1 text-xs text-ink-muted max-w-md mx-auto">
                If a shopkeeper has already created a ledger using your mobile number, submit a
                linking request below. Your ledger will appear once approved by the shopkeeper.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.shops.map((shop) => (
                <Link
                  key={shop.shop_customer_id}
                  href={`/customer/ledgers/${shop.shop_customer_id}`}
                  className="group rounded-2xl border border-border bg-white p-5 shadow-sm hover:border-charcoal transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-charcoal group-hover:underline">
                          {shop.shop_name}
                        </h3>
                        <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                          <Phone className="h-3.5 w-3.5" />
                          <span>{shop.shop_mobile_number}</span>
                        </p>
                      </div>
                      <CustomerStatusBadge status={shop.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-surface-muted p-3.5">
                      <div>
                        <p className="text-[11px] uppercase text-ink-muted">Outstanding</p>
                        <p className="mt-0.5 text-base font-bold text-charcoal">
                          {formatINR(shop.outstanding)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase text-ink-muted">Advance</p>
                        <p className="mt-0.5 text-base font-bold text-emerald-700">
                          {formatINR(shop.advance)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs font-semibold text-charcoal">
                    <span>View full shop ledger</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Link Request Workflow */}
        <section className="rounded-2xl border border-border bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-green-soft text-charcoal border border-brand-green shrink-0">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-charcoal">
                Link Existing Shop Ledgers
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Request access to unlinked shop ledgers created with your registered mobile number (
                {user.mobile_number}). Each shopkeeper must manually approve before records become
                visible.
              </p>
            </div>
          </div>

          <form onSubmit={handleRequestLink} className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="tel"
              value={mobileInput}
              onChange={(e) => setMobileInput(e.target.value)}
              required
              aria-label="Your registered mobile number"
              className="w-full sm:max-w-xs rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
            />
            <button
              type="submit"
              disabled={requestingLink}
              className="rounded-xl bg-brand-green px-4 py-2.5 text-sm font-semibold text-charcoal hover:bg-brand-green-hover disabled:opacity-60 transition"
            >
              {requestingLink ? "Checking Shops..." : "Request Ledger Access"}
            </button>
          </form>

          {linkFeedback && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{linkFeedback}</span>
            </div>
          )}

          {linkRequests.length > 0 && (
            <div className="border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-2.5">
                Your Linking Requests
              </p>
              <ul className="divide-y divide-border rounded-xl border border-border">
                {linkRequests.map((req) => (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-charcoal">{req.shop_name}</span>
                      <span className="ml-2 text-xs text-ink-muted">
                        Requested {req.requested_at_ist}
                      </span>
                    </div>
                    <LinkRequestBadge status={req.status} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Recent Activity + Notifications */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-white shadow-sm overflow-hidden">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-charcoal">Recent Activity</h2>
            </div>
            {!data || data.recent_activity.length === 0 ? (
              <div className="p-8 text-center text-sm text-ink-muted">
                No recent transactions across your linked shops.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {data.recent_activity.map((tx) => (
                  <li key={tx.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-charcoal truncate">
                        {tx.shop_name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <TransactionTypeBadge
                          type={tx.transaction_type}
                          paymentMethod={tx.payment_method}
                        />
                        <span className="text-xs text-ink-muted">
                          {formatDateShort(tx.transaction_date)}
                        </span>
                      </div>
                      {tx.description && (
                        <p className="mt-1 text-xs text-ink-muted truncate">{tx.description}</p>
                      )}
                    </div>
                    <span className="text-sm font-bold text-charcoal shrink-0">
                      {formatINR(tx.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="customer-notifications">
            <NotificationsPanel
              notifications={notifications}
              unreadCount={unreadCount}
              loading={loading}
              onMarkRead={handleMarkRead}
              onMarkAllRead={handleMarkAllRead}
            />
          </section>
        </div>
      </main>

      <ChangePasswordModal open={changePwOpen} onClose={() => setChangePwOpen(false)} />
    </div>
  );
}
