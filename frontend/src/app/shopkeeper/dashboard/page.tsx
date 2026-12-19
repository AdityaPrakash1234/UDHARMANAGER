"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Clock,
  Edit3,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Search,
  Store,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ChangePasswordModal } from "@/components/ChangePasswordModal";
import { CustomerStatusBadge, LinkRequestBadge, TransactionTypeBadge } from "@/components/StatusBadge";
import { NotificationsPanel } from "@/features/shared/NotificationsPanel";
import { CustomerFormModal } from "@/features/shopkeeper/CustomerFormModal";
import { RecordTransactionModal } from "@/features/shopkeeper/RecordTransactionModal";
import { ShopProfilePanel } from "@/features/shopkeeper/ShopProfilePanel";
import {
  DeleteTransactionModal,
  EditTransactionModal,
} from "@/features/shopkeeper/TransactionActionModals";
import { useAuth } from "@/hooks/useAuth";
import { formatDateShort, formatINR } from "@/lib/format";
import { ApiClientError } from "@/services/api";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notificationService";
import {
  getShopDashboard,
  listShopCustomers,
  listShopLinkRequests,
  listTransactions,
  reviewLinkRequest,
  updateCustomerStatus,
} from "@/services/shopService";
import type {
  AppNotification,
  CustomerStatus,
  LedgerLinkRequest,
  Shop,
  ShopCustomer,
  ShopDashboardData,
  Transaction,
  TransactionType,
} from "@/types";

type ActiveTab =
  | "overview"
  | "customers"
  | "transactions"
  | "followups"
  | "links"
  | "notifications"
  | "profile";

export default function ShopkeeperDashboardPage() {
  const { user, loading: authLoading, signOut } = useAuth("SHOPKEEPER");
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [dashboard, setDashboard] = useState<ShopDashboardData | null>(null);
  const [customers, setCustomers] = useState<ShopCustomer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [linkRequests, setLinkRequests] = useState<LedgerLinkRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<CustomerStatus | "">("");
  const [includeDeletedTx, setIncludeDeletedTx] = useState(false);
  const [txTypeFilter, setTxTypeFilter] = useState<TransactionType | "">("");

  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<ShopCustomer | null>(null);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<TransactionType>("UDHAR");
  const [presetCustomerId, setPresetCustomerId] = useState<string | undefined>(undefined);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [changePwOpen, setChangePwOpen] = useState(false);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [dashRes, custRes, txRes, linkRes, notifRes] = await Promise.all([
        getShopDashboard(),
        listShopCustomers({ search: searchTerm, status: statusFilter, limit: 100 }),
        listTransactions({
          include_deleted: includeDeletedTx,
          transaction_type: txTypeFilter,
          limit: 50,
        }),
        listShopLinkRequests(),
        listNotifications(1, 30),
      ]);
      setDashboard(dashRes);
      setCustomers(custRes.customers);
      setTransactions(txRes.transactions);
      setLinkRequests(linkRes);
      setNotifications(notifRes.notifications);
      setUnreadNotifCount(notifRes.meta.unread_count ?? dashRes.unread_notifications_count);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load dashboard data.");
    } finally {
      setLoadingData(false);
    }
  }, [searchTerm, statusFilter, includeDeletedTx, txTypeFilter]);

  useEffect(() => {
    if (user) {
      loadAll();
    }
  }, [user, loadAll]);

  const openRecordTx = (type: TransactionType, customerId?: string) => {
    setTxModalType(type);
    setPresetCustomerId(customerId);
    setTxModalOpen(true);
  };

  const handleToggleCustomerStatus = async (cust: ShopCustomer) => {
    try {
      const nextStatus: CustomerStatus = cust.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await updateCustomerStatus(cust.id, nextStatus);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not update customer status.");
    }
  };

  const handleReviewLink = async (id: string, action: "APPROVE" | "REJECT") => {
    try {
      await reviewLinkRequest(id, action);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not review link request.");
    }
  };

  const handleMarkNotifRead = async (id: string) => {
    await markNotificationRead(id);
    await loadAll();
  };

  const handleMarkAllNotifRead = async () => {
    await markAllNotificationsRead();
    await loadAll();
  };

  const handleShopUpdated = (updatedShop: Shop) => {
    if (dashboard) {
      setDashboard({ ...dashboard, shop: updatedShop });
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-surface-muted flex items-center justify-center">
        <p className="text-sm font-medium text-ink-muted">Loading shopkeeper workspace...</p>
      </div>
    );
  }

  const pendingLinkCount = dashboard?.pending_link_requests_count ?? 0;
  const followupsCount = dashboard?.pending_followups.length ?? 0;

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "overview", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "customers", label: "Customers", icon: <Users className="h-4 w-4" /> },
    { id: "transactions", label: "Transactions", icon: <Receipt className="h-4 w-4" /> },
    {
      id: "followups",
      label: "Pending Follow-ups",
      icon: <Clock className="h-4 w-4" />,
      badge: followupsCount,
    },
    {
      id: "links",
      label: "Link Requests",
      icon: <Link2 className="h-4 w-4" />,
      badge: pendingLinkCount,
    },
    {
      id: "notifications",
      label: "Notifications",
      icon: <Bell className="h-4 w-4" />,
      badge: unreadNotifCount,
    },
    { id: "profile", label: "Shop Profile", icon: <Store className="h-4 w-4" /> },
  ];

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-charcoal text-white">
      <div>
        <div className="border-b border-white/10 px-5 py-5">
          <BrandLogo href="/shopkeeper/dashboard" dark />
          <div className="mt-4 rounded-xl bg-charcoal-deep p-3 border border-white/10">
            <p className="text-xs text-white/60">Active Shop</p>
            <p className="mt-0.5 text-sm font-semibold text-white truncate">
              {dashboard?.shop.shop_name || user.shop?.shop_name || "Your Shop"}
            </p>
            <p className="text-xs text-white/70 truncate">{user.full_name}</p>
          </div>
        </div>

        <nav className="space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-brand-green text-charcoal font-semibold"
                    : "text-white/80 hover:bg-charcoal-deep hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      active ? "bg-charcoal text-white" : "bg-brand-green text-charcoal"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-3 space-y-1">
        <button
          type="button"
          onClick={() => setChangePwOpen(true)}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white/80 hover:bg-charcoal-deep hover:text-white transition"
        >
          <KeyRound className="h-4 w-4" />
          <span>Change Password</span>
        </button>
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white/80 hover:bg-red-500/20 hover:text-red-200 transition"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-muted flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-72 max-w-full h-full z-10">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-white/80 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-white px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation"
                className="rounded-lg border border-border p-2 text-charcoal lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-charcoal">
                  {navItems.find((i) => i.id === activeTab)?.label || "Dashboard"}
                </h1>
                <p className="text-xs text-ink-muted">
                  {dashboard?.shop.shop_name || user.shop?.shop_name} &middot; Simple Khata. Clear Hisab.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingCustomer(null);
                  setCustomerModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3 py-2 text-xs sm:text-sm font-medium text-charcoal hover:bg-surface-muted transition"
              >
                <UserPlus className="h-4 w-4" />
                <span>Add Customer</span>
              </button>
              <button
                type="button"
                onClick={() => openRecordTx("UDHAR")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-charcoal px-3 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-charcoal-deep transition"
              >
                <ArrowUpRight className="h-4 w-4 text-brand-green" />
                <span>Record Udhar</span>
              </button>
              <button
                type="button"
                onClick={() => openRecordTx("PAYMENT")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-green px-3 py-2 text-xs sm:text-sm font-semibold text-charcoal hover:bg-brand-green-hover transition"
              >
                <ArrowDownLeft className="h-4 w-4" />
                <span>Record Payment</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loadingData && !dashboard ? (
            <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-ink-muted">
              Loading shop data...
            </div>
          ) : (
            <>
              {activeTab === "overview" && dashboard && (
                <div className="space-y-6">
                  {/* Four Summary Cards */}
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
                      <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                        Total Outstanding
                      </p>
                      <p className="mt-2 text-2xl font-bold text-charcoal">
                        {formatINR(dashboard.summary.total_outstanding)}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        Customer advances held: {formatINR(dashboard.summary.total_advance)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
                      <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                        Total Customers
                      </p>
                      <p className="mt-2 text-2xl font-bold text-charcoal">
                        {dashboard.summary.total_customers}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        Active profiles ({dashboard.summary.total_customer_records} total)
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
                      <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                        Today&apos;s Udhar
                      </p>
                      <p className="mt-2 text-2xl font-bold text-charcoal">
                        {formatINR(dashboard.summary.todays_udhar)}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        Date: {formatDateShort(dashboard.summary.today_date)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-brand-green bg-brand-green-soft/60 p-5 shadow-sm">
                      <p className="text-xs font-medium uppercase tracking-wide text-charcoal/80">
                        Today&apos;s Collection
                      </p>
                      <p className="mt-2 text-2xl font-bold text-charcoal">
                        {formatINR(dashboard.summary.todays_collection)}
                      </p>
                      <p className="mt-1 text-xs text-charcoal/70">
                        Cash &amp; UPI payments today
                      </p>
                    </div>
                  </div>

                  {/* Quick Actions + Pending Link Requests Banner */}
                  <div className="grid gap-4 lg:grid-cols-3">
                    <div className="lg:col-span-2 rounded-2xl border border-border bg-white shadow-sm overflow-hidden">
                      <div className="flex items-center justify-between border-b border-border px-5 py-4">
                        <h2 className="text-base font-semibold text-charcoal">Recent Transactions</h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab("transactions")}
                          className="text-xs font-semibold text-charcoal hover:underline"
                        >
                          View all
                        </button>
                      </div>

                      {dashboard.recent_transactions.length === 0 ? (
                        <div className="p-8 text-center text-sm text-ink-muted">
                          No transactions recorded yet. Use &ldquo;Record Udhar&rdquo; or &ldquo;Record
                          Payment&rdquo; above to get started.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-surface-muted text-xs uppercase text-ink-muted">
                              <tr>
                                <th className="px-5 py-3 font-medium">Customer</th>
                                <th className="px-4 py-3 font-medium">Type</th>
                                <th className="px-4 py-3 font-medium">Date</th>
                                <th className="px-4 py-3 font-medium text-right">Amount</th>
                                <th className="px-4 py-3 font-medium text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {dashboard.recent_transactions.map((tx) => (
                                <tr key={tx.id} className="hover:bg-surface-muted/50">
                                  <td className="px-5 py-3">
                                    <Link
                                      href={`/shopkeeper/customers/${tx.shop_customer_id}`}
                                      className="font-medium text-charcoal hover:underline"
                                    >
                                      {tx.customer_name}
                                    </Link>
                                    {tx.description && (
                                      <p className="text-xs text-ink-muted truncate max-w-[200px]">
                                        {tx.description}
                                      </p>
                                    )}
                                  </td>
                                  <td className="px-4 py-3">
                                    <TransactionTypeBadge
                                      type={tx.transaction_type}
                                      paymentMethod={tx.payment_method}
                                    />
                                  </td>
                                  <td className="px-4 py-3 text-xs text-ink-muted">
                                    {formatDateShort(tx.transaction_date)}
                                  </td>
                                  <td className="px-4 py-3 text-right font-semibold text-charcoal">
                                    {formatINR(tx.amount)}
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setEditingTx(tx)}
                                        aria-label="Edit transaction"
                                        className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-charcoal"
                                      >
                                        <Edit3 className="h-4 w-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDeletingTx(tx)}
                                        aria-label="Remove transaction"
                                        className="rounded-lg p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-600"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Pending Follow-ups Preview */}
                    <div className="rounded-2xl border border-border bg-white shadow-sm flex flex-col">
                      <div className="flex items-center justify-between border-b border-border px-5 py-4">
                        <h2 className="text-base font-semibold text-charcoal">Pending Follow-ups</h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab("followups")}
                          className="text-xs font-semibold text-charcoal hover:underline"
                        >
                          See all ({dashboard.pending_followups.length})
                        </button>
                      </div>
                      <div className="flex-1 divide-y divide-border">
                        {dashboard.pending_followups.length === 0 ? (
                          <div className="p-6 text-center text-sm text-ink-muted">
                            All customer balances are settled.
                          </div>
                        ) : (
                          dashboard.pending_followups.slice(0, 6).map((item) => (
                            <Link
                              key={item.id}
                              href={`/shopkeeper/customers/${item.id}`}
                              className="flex items-center justify-between px-5 py-3.5 hover:bg-surface-muted/60 transition"
                            >
                              <div className="min-w-0 pr-3">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium text-charcoal truncate">
                                    {item.customer_name}
                                  </p>
                                  {item.status === "INACTIVE" && (
                                    <CustomerStatusBadge status="INACTIVE" />
                                  )}
                                </div>
                                <p className="text-xs text-ink-muted">{item.mobile_number}</p>
                              </div>
                              <span className="text-sm font-bold text-charcoal shrink-0">
                                {formatINR(item.outstanding)}
                              </span>
                            </Link>
                          ))
                        )}
                      </div>
                      {pendingLinkCount > 0 && (
                        <div className="border-t border-border bg-brand-green-soft/60 px-5 py-3 flex items-center justify-between">
                          <span className="text-xs font-semibold text-charcoal">
                            {pendingLinkCount} pending customer link request(s)
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveTab("links")}
                            className="text-xs font-bold text-charcoal underline"
                          >
                            Review
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "customers" && (
                <div className="space-y-4">
                  <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search by customer name or mobile number..."
                        className="w-full rounded-xl border border-border bg-white pl-10 pr-3.5 py-2 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {(["", "ACTIVE", "INACTIVE"] as (CustomerStatus | "")[]).map((st) => (
                        <button
                          key={st || "ALL"}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition ${
                            statusFilter === st
                              ? "border-charcoal bg-charcoal text-white"
                              : "border-border bg-white text-ink-muted hover:text-charcoal"
                          }`}
                        >
                          {st === "" ? "All" : st === "ACTIVE" ? "Active" : "Inactive"}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCustomer(null);
                          setCustomerModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-green px-3.5 py-1.5 text-xs font-semibold text-charcoal hover:bg-brand-green-hover"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        New Customer
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-white shadow-sm overflow-hidden">
                    {customers.length === 0 ? (
                      <div className="p-8 text-center text-sm text-ink-muted">
                        No customers match your search. Add a customer to start tracking their khata.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-surface-muted text-xs uppercase text-ink-muted">
                            <tr>
                              <th className="px-5 py-3 font-medium">Customer</th>
                              <th className="px-4 py-3 font-medium">Status</th>
                              <th className="px-4 py-3 font-medium text-right">Outstanding</th>
                              <th className="px-4 py-3 font-medium text-right">Advance</th>
                              <th className="px-4 py-3 font-medium text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {customers.map((c) => (
                              <tr key={c.id} className="hover:bg-surface-muted/50">
                                <td className="px-5 py-3.5">
                                  <Link
                                    href={`/shopkeeper/customers/${c.id}`}
                                    className="font-semibold text-charcoal hover:underline inline-flex items-center gap-1.5"
                                  >
                                    <span>{c.customer_name}</span>
                                    <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
                                  </Link>
                                  <p className="text-xs text-ink-muted">
                                    {c.mobile_number}
                                    {c.is_linked ? " · Linked to customer account" : ""}
                                  </p>
                                </td>
                                <td className="px-4 py-3.5">
                                  <CustomerStatusBadge status={c.status} />
                                </td>
                                <td className="px-4 py-3.5 text-right font-semibold text-charcoal">
                                  {formatINR(c.outstanding)}
                                </td>
                                <td className="px-4 py-3.5 text-right font-medium text-emerald-700">
                                  {formatINR(c.advance)}
                                </td>
                                <td className="px-4 py-3.5 text-right">
                                  <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                    {c.status === "ACTIVE" && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => openRecordTx("UDHAR", c.id)}
                                          className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-charcoal hover:bg-surface-muted"
                                        >
                                          + Udhar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => openRecordTx("PAYMENT", c.id)}
                                          className="rounded-lg bg-brand-green px-2.5 py-1 text-xs font-semibold text-charcoal hover:bg-brand-green-hover"
                                        >
                                          + Payment
                                        </button>
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingCustomer(c);
                                        setCustomerModalOpen(true);
                                      }}
                                      className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-charcoal hover:bg-surface-muted"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleCustomerStatus(c)}
                                      className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-ink-muted hover:text-charcoal hover:bg-surface-muted"
                                    >
                                      {c.status === "ACTIVE" ? "Mark Inactive" : "Reactivate"}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "transactions" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {(["", "UDHAR", "PAYMENT"] as (TransactionType | "")[]).map((tp) => (
                        <button
                          key={tp || "ALL"}
                          type="button"
                          onClick={() => setTxTypeFilter(tp)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition ${
                            txTypeFilter === tp
                              ? "border-charcoal bg-charcoal text-white"
                              : "border-border bg-white text-ink-muted hover:text-charcoal"
                          }`}
                        >
                          {tp === "" ? "All Types" : tp === "UDHAR" ? "Udhar" : "Payments"}
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center gap-2 text-xs font-medium text-charcoal cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeDeletedTx}
                        onChange={(e) => setIncludeDeletedTx(e.target.checked)}
                        className="h-4 w-4 rounded border-border"
                      />
                      <span>Include soft-deleted entries</span>
                    </label>
                  </div>

                  <div className="rounded-2xl border border-border bg-white shadow-sm overflow-hidden">
                    {transactions.length === 0 ? (
                      <div className="p-8 text-center text-sm text-ink-muted">
                        No transactions found for the selected filter.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-surface-muted text-xs uppercase text-ink-muted">
                            <tr>
                              <th className="px-5 py-3 font-medium">Customer</th>
                              <th className="px-4 py-3 font-medium">Type</th>
                              <th className="px-4 py-3 font-medium">Description</th>
                              <th className="px-4 py-3 font-medium">Date</th>
                              <th className="px-4 py-3 font-medium text-right">Amount</th>
                              <th className="px-4 py-3 font-medium text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {transactions.map((tx) => (
                              <tr
                                key={tx.id}
                                className={tx.is_deleted ? "bg-neutral-50 opacity-70" : "hover:bg-surface-muted/40"}
                              >
                                <td className="px-5 py-3.5">
                                  <Link
                                    href={`/shopkeeper/customers/${tx.shop_customer_id}`}
                                    className="font-medium text-charcoal hover:underline"
                                  >
                                    {tx.customer_name}
                                  </Link>
                                  <p className="text-xs text-ink-muted">{tx.customer_mobile_number}</p>
                                </td>
                                <td className="px-4 py-3.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <TransactionTypeBadge
                                      type={tx.transaction_type}
                                      paymentMethod={tx.payment_method}
                                    />
                                    {tx.is_deleted && (
                                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                                        Removed
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-4 py-3.5 text-xs text-charcoal/90 max-w-xs">
                                  <p>{tx.description || "—"}</p>
                                  {tx.audit_logs && tx.audit_logs.length > 0 && (
                                    <p className="mt-1 text-[11px] text-ink-muted">
                                      Audit: {tx.audit_logs[tx.audit_logs.length - 1].action} —{" "}
                                      {tx.audit_logs[tx.audit_logs.length - 1].reason}
                                    </p>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-xs text-ink-muted">
                                  <p>{formatDateShort(tx.transaction_date)}</p>
                                  <p className="text-[11px]">{tx.created_at_ist}</p>
                                </td>
                                <td className="px-4 py-3.5 text-right font-semibold text-charcoal">
                                  <span className={tx.is_deleted ? "line-through" : ""}>
                                    {formatINR(tx.amount)}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-right">
                                  {!tx.is_deleted ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setEditingTx(tx)}
                                        className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-charcoal"
                                        aria-label="Edit transaction"
                                      >
                                        <Edit3 className="h-4 w-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDeletingTx(tx)}
                                        className="rounded-lg p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-600"
                                        aria-label="Delete transaction"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-ink-muted">Archived</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "followups" && dashboard && (
                <div className="rounded-2xl border border-border bg-white shadow-sm overflow-hidden">
                  <div className="border-b border-border px-5 py-4">
                    <h2 className="text-base font-semibold text-charcoal">
                      Pending Follow-ups (Positive Outstanding Balances)
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Automatically generated from customer ledgers, including inactive customers with
                      unpaid balances.
                    </p>
                  </div>
                  {dashboard.pending_followups.length === 0 ? (
                    <div className="p-8 text-center text-sm text-ink-muted">
                      No customers currently have a pending outstanding balance.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-surface-muted text-xs uppercase text-ink-muted">
                          <tr>
                            <th className="px-5 py-3 font-medium">Customer</th>
                            <th className="px-4 py-3 font-medium">Mobile</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 font-medium text-right">Total Udhar</th>
                            <th className="px-4 py-3 font-medium text-right">Payments</th>
                            <th className="px-4 py-3 font-medium text-right">Outstanding</th>
                            <th className="px-4 py-3 font-medium text-right">Ledger</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {dashboard.pending_followups.map((f) => (
                            <tr key={f.id} className="hover:bg-surface-muted/40">
                              <td className="px-5 py-3.5 font-semibold text-charcoal">
                                {f.customer_name}
                              </td>
                              <td className="px-4 py-3.5 text-ink-muted">{f.mobile_number}</td>
                              <td className="px-4 py-3.5">
                                <CustomerStatusBadge status={f.status} />
                              </td>
                              <td className="px-4 py-3.5 text-right text-ink-muted">
                                {formatINR(f.total_udhar)}
                              </td>
                              <td className="px-4 py-3.5 text-right text-ink-muted">
                                {formatINR(f.total_payments)}
                              </td>
                              <td className="px-4 py-3.5 text-right font-bold text-charcoal">
                                {formatINR(f.outstanding)}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <Link
                                  href={`/shopkeeper/customers/${f.id}`}
                                  className="rounded-lg border border-border px-3 py-1 text-xs font-medium text-charcoal hover:bg-surface-muted"
                                >
                                  Open Ledger
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "links" && (
                <div className="rounded-2xl border border-border bg-white shadow-sm overflow-hidden">
                  <div className="border-b border-border px-5 py-4">
                    <h2 className="text-base font-semibold text-charcoal">
                      Customer Account Linking Requests
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Customers who registered with a matching mobile number must be approved before
                      they can view your shop&apos;s ledger.
                    </p>
                  </div>
                  {linkRequests.length === 0 ? (
                    <div className="p-8 text-center text-sm text-ink-muted">
                      No customer linking requests have been submitted yet.
                    </div>
                  ) : (
                    <ul className="divide-y divide-border">
                      {linkRequests.map((req) => (
                        <li
                          key={req.id}
                          className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-charcoal">
                                {req.customer_account_name}
                              </span>
                              <span className="text-xs text-ink-muted">
                                ({req.customer_account_mobile})
                              </span>
                              <LinkRequestBadge status={req.status} />
                            </div>
                            <p className="text-xs text-ink-muted">
                              Matching shop profile:{" "}
                              <strong className="text-charcoal">{req.shop_customer_name}</strong>{" "}
                              &middot; Requested {req.requested_at_ist}
                            </p>
                          </div>

                          {req.status === "PENDING" ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleReviewLink(req.id, "REJECT")}
                                className="rounded-xl border border-border px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 transition"
                              >
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReviewLink(req.id, "APPROVE")}
                                className="rounded-xl bg-brand-green px-3.5 py-1.5 text-xs font-semibold text-charcoal hover:bg-brand-green-hover transition"
                              >
                                Approve Link
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-ink-muted">
                              Reviewed {req.reviewed_at_ist}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === "notifications" && (
                <NotificationsPanel
                  notifications={notifications}
                  unreadCount={unreadNotifCount}
                  loading={loadingData}
                  onMarkRead={handleMarkNotifRead}
                  onMarkAllRead={handleMarkAllNotifRead}
                />
              )}

              {activeTab === "profile" && dashboard && (
                <ShopProfilePanel shop={dashboard.shop} onUpdated={handleShopUpdated} />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <CustomerFormModal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        onSaved={() => loadAll()}
        editingCustomer={editingCustomer}
      />

      <RecordTransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onCreated={() => loadAll()}
        customers={customers}
        initialType={txModalType}
        presetCustomerId={presetCustomerId}
      />

      <EditTransactionModal
        transaction={editingTx}
        onClose={() => setEditingTx(null)}
        onUpdated={() => loadAll()}
      />

      <DeleteTransactionModal
        transaction={deletingTx}
        onClose={() => setDeletingTx(null)}
        onDeleted={() => loadAll()}
      />

      <ChangePasswordModal open={changePwOpen} onClose={() => setChangePwOpen(false)} />
    </div>
  );
}
