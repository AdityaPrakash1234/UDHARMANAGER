"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Edit3,
  History,
  Trash2,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CustomerStatusBadge, TransactionTypeBadge } from "@/components/StatusBadge";
import { CustomerFormModal } from "@/features/shopkeeper/CustomerFormModal";
import { RecordTransactionModal } from "@/features/shopkeeper/RecordTransactionModal";
import {
  DeleteTransactionModal,
  EditTransactionModal,
} from "@/features/shopkeeper/TransactionActionModals";
import { useAuth } from "@/hooks/useAuth";
import { formatDateShort, formatINR } from "@/lib/format";
import { ApiClientError } from "@/services/api";
import { getCustomerLedger, updateCustomerStatus } from "@/services/shopService";
import type { CustomerStatus, ShopCustomer, Transaction, TransactionType } from "@/types";

export default function ShopkeeperCustomerLedgerPage() {
  const params = useParams<{ id: string }>();
  const customerId = params.id;
  const { user, loading: authLoading } = useAuth("SHOPKEEPER");

  const [customer, setCustomer] = useState<ShopCustomer | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [includeDeleted, setIncludeDeleted] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editCustomerOpen, setEditCustomerOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<TransactionType>("UDHAR");
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  const loadLedger = useCallback(async () => {
    if (!customerId) return;
    setError(null);
    try {
      const data = await getCustomerLedger(customerId, includeDeleted);
      setCustomer(data.customer);
      setTransactions(data.transactions);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not load customer ledger.");
    } finally {
      setLoading(false);
    }
  }, [customerId, includeDeleted]);

  useEffect(() => {
    if (user) {
      loadLedger();
    }
  }, [user, loadLedger]);

  const handleToggleStatus = async () => {
    if (!customer) return;
    try {
      const nextStatus: CustomerStatus = customer.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await updateCustomerStatus(customer.id, nextStatus);
      await loadLedger();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not update status.");
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-surface-muted flex items-center justify-center">
        <p className="text-sm text-ink-muted">Loading ledger...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-muted">
      <header className="border-b border-border bg-white px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/shopkeeper/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-charcoal hover:bg-surface-muted"
            >
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Link>
            <BrandLogo href="/shopkeeper/dashboard" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading || !customer ? (
          <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-ink-muted">
            {error ? "Unable to display ledger." : "Loading customer ledger..."}
          </div>
        ) : (
          <>
            {/* Customer Summary Header */}
            <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold text-charcoal">{customer.customer_name}</h1>
                    <CustomerStatusBadge status={customer.status} />
                    {customer.is_linked && (
                      <span className="rounded-full bg-charcoal px-2.5 py-0.5 text-xs font-medium text-brand-green">
                        Linked Account
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">Mobile: {customer.mobile_number}</p>
                  {(customer.address || customer.identification_details) && (
                    <p className="mt-1 text-xs text-ink-muted">
                      {customer.address ? `Address: ${customer.address}` : ""}
                      {customer.address && customer.identification_details ? " · " : ""}
                      {customer.identification_details ? `Ref: ${customer.identification_details}` : ""}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditCustomerOpen(true)}
                    className="rounded-xl border border-border px-3.5 py-2 text-xs font-medium text-charcoal hover:bg-surface-muted"
                  >
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleStatus}
                    className="rounded-xl border border-border px-3.5 py-2 text-xs font-medium text-charcoal hover:bg-surface-muted"
                  >
                    {customer.status === "ACTIVE" ? "Mark Inactive" : "Reactivate"}
                  </button>
                  {customer.status === "ACTIVE" && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setTxModalType("UDHAR");
                          setTxModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-charcoal px-3.5 py-2 text-xs font-semibold text-white hover:bg-charcoal-deep"
                      >
                        <ArrowUpRight className="h-4 w-4 text-brand-green" />
                        Record Udhar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTxModalType("PAYMENT");
                          setTxModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-green px-3.5 py-2 text-xs font-semibold text-charcoal hover:bg-brand-green-hover"
                      >
                        <ArrowDownLeft className="h-4 w-4" />
                        Record Payment
                      </button>
                    </>
                  )}
                </div>
              </div>

              {customer.status === "INACTIVE" && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                  This customer is marked Inactive. New transactions are disabled, while historical
                  entries and balances remain preserved.
                </div>
              )}

              <div className="mt-6 grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-surface-muted p-4">
                  <p className="text-xs text-ink-muted">Total Valid Udhar</p>
                  <p className="mt-1 text-lg font-bold text-charcoal">
                    {formatINR(customer.total_udhar)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-muted p-4">
                  <p className="text-xs text-ink-muted">Total Valid Payments</p>
                  <p className="mt-1 text-lg font-bold text-charcoal">
                    {formatINR(customer.total_payments)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-white p-4">
                  <p className="text-xs text-ink-muted">Outstanding Balance</p>
                  <p className="mt-1 text-lg font-bold text-charcoal">
                    {formatINR(customer.outstanding)}
                  </p>
                </div>
                <div className="rounded-xl border border-brand-green bg-brand-green-soft/60 p-4">
                  <p className="text-xs text-charcoal/80">Advance Balance</p>
                  <p className="mt-1 text-lg font-bold text-charcoal">
                    {formatINR(customer.advance)}
                  </p>
                </div>
              </div>
            </div>

            {/* Transaction History */}
            <div className="rounded-2xl border border-border bg-white shadow-sm overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold text-charcoal">Transaction History</h2>
                <label className="flex items-center gap-2 text-xs font-medium text-charcoal cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDeleted}
                    onChange={(e) => setIncludeDeleted(e.target.checked)}
                    className="h-4 w-4 rounded border-border"
                  />
                  <span>Show removed entries</span>
                </label>
              </div>

              {transactions.length === 0 ? (
                <div className="p-8 text-center text-sm text-ink-muted">
                  No transactions recorded for this customer yet.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className={`p-5 ${tx.is_deleted ? "bg-neutral-50 opacity-75" : ""}`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <TransactionTypeBadge
                              type={tx.transaction_type}
                              paymentMethod={tx.payment_method}
                            />
                            <span className="text-xs text-ink-muted">
                              Tx Date: {formatDateShort(tx.transaction_date)}
                            </span>
                            <span className="text-xs text-ink-muted">
                              · Recorded: {tx.created_at_ist}
                            </span>
                            {tx.is_deleted && (
                              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                                Removed {tx.deleted_at_ist ? `(${tx.deleted_at_ist})` : ""}
                              </span>
                            )}
                          </div>
                          {tx.description && (
                            <p className="text-sm text-charcoal">{tx.description}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={`text-lg font-bold text-charcoal ${
                              tx.is_deleted ? "line-through" : ""
                            }`}
                          >
                            {formatINR(tx.amount)}
                          </span>
                          {!tx.is_deleted && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingTx(tx)}
                                className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-charcoal hover:bg-surface-muted"
                                aria-label="Edit transaction"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingTx(tx)}
                                className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-red-600 hover:bg-red-50"
                                aria-label="Remove transaction"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {tx.audit_logs && tx.audit_logs.length > 0 && (
                        <div className="mt-3 rounded-xl border border-border bg-surface-muted px-3.5 py-2.5 space-y-1.5">
                          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal">
                            <History className="h-3.5 w-3.5" />
                            Audit History
                          </p>
                          {tx.audit_logs.map((log) => (
                            <div key={log.id} className="text-xs text-ink-muted">
                              <strong className="text-charcoal">{log.action}</strong> ({log.created_at_ist})
                              {" — "}Reason: {log.reason}
                              {log.old_values && (
                                <span className="block text-[11px]">
                                  Previous: {String(log.old_values.transaction_type)} ₹
                                  {String(log.old_values.amount)} on{" "}
                                  {String(log.old_values.transaction_date)}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <CustomerFormModal
        open={editCustomerOpen}
        onClose={() => setEditCustomerOpen(false)}
        onSaved={() => loadLedger()}
        editingCustomer={customer}
      />

      {customer && (
        <RecordTransactionModal
          open={txModalOpen}
          onClose={() => setTxModalOpen(false)}
          onCreated={() => loadLedger()}
          customers={[customer]}
          initialType={txModalType}
          presetCustomerId={customer.id}
        />
      )}

      <EditTransactionModal
        transaction={editingTx}
        onClose={() => setEditingTx(null)}
        onUpdated={() => loadLedger()}
      />

      <DeleteTransactionModal
        transaction={deletingTx}
        onClose={() => setDeletingTx(null)}
        onDeleted={() => loadLedger()}
      />
    </div>
  );
}
