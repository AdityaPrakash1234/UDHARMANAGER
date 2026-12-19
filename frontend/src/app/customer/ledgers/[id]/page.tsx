"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, ArrowLeft, MapPin, Phone, Shield } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CustomerStatusBadge, TransactionTypeBadge } from "@/components/StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { formatDateShort, formatINR } from "@/lib/format";
import { ApiClientError } from "@/services/api";
import { getCustomerSingleLedger } from "@/services/customerPortalService";
import type { CustomerShopLedgerCard, Transaction } from "@/types";

export default function CustomerSingleLedgerPage() {
  const params = useParams<{ id: string }>();
  const ledgerId = params.id;
  const { user, loading: authLoading } = useAuth("CUSTOMER");

  const [ledger, setLedger] = useState<CustomerShopLedgerCard | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLedger = useCallback(async () => {
    if (!ledgerId) return;
    setError(null);
    try {
      const res = await getCustomerSingleLedger(ledgerId);
      setLedger(res.ledger);
      setTransactions(res.transactions);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not load shop ledger.");
    } finally {
      setLoading(false);
    }
  }, [ledgerId]);

  useEffect(() => {
    if (user) {
      loadLedger();
    }
  }, [user, loadLedger]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-surface-muted flex items-center justify-center">
        <p className="text-sm text-ink-muted">Loading shop ledger...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-muted">
      <header className="border-b border-border bg-white px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/customer/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-charcoal hover:bg-surface-muted"
            >
              <ArrowLeft className="h-4 w-4" />
              My Ledgers
            </Link>
            <BrandLogo href="/customer/dashboard" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted border border-border px-3 py-1 text-xs font-medium text-ink-muted">
            <Shield className="h-3.5 w-3.5" />
            Read-only ledger
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading || !ledger ? (
          <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-ink-muted">
            {error ? "Ledger not accessible." : "Loading shop ledger..."}
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold text-charcoal">{ledger.shop_name}</h1>
                    <CustomerStatusBadge status={ledger.status} />
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">Owner: {ledger.owner_name}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {ledger.shop_mobile_number}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {ledger.shop_address}
                    </span>
                  </div>
                </div>
              </div>

              {ledger.status === "INACTIVE" && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                  Your profile at this shop is currently marked Inactive. Historical records remain
                  available here.
                </div>
              )}

              <div className="mt-6 grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-surface-muted p-4">
                  <p className="text-xs text-ink-muted">Total Udhar</p>
                  <p className="mt-1 text-lg font-bold text-charcoal">
                    {formatINR(ledger.total_udhar)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-muted p-4">
                  <p className="text-xs text-ink-muted">Total Payments</p>
                  <p className="mt-1 text-lg font-bold text-charcoal">
                    {formatINR(ledger.total_payments)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-white p-4">
                  <p className="text-xs text-ink-muted">Outstanding</p>
                  <p className="mt-1 text-lg font-bold text-charcoal">
                    {formatINR(ledger.outstanding)}
                  </p>
                </div>
                <div className="rounded-xl border border-brand-green bg-brand-green-soft/60 p-4">
                  <p className="text-xs text-charcoal/80">Advance</p>
                  <p className="mt-1 text-lg font-bold text-charcoal">
                    {formatINR(ledger.advance)}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-white shadow-sm overflow-hidden">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold text-charcoal">Transaction History</h2>
              </div>

              {transactions.length === 0 ? (
                <div className="p-8 text-center text-sm text-ink-muted">
                  No transactions recorded yet in this shop ledger.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-surface-muted text-xs uppercase text-ink-muted">
                      <tr>
                        <th className="px-5 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 font-medium">Type &amp; Method</th>
                        <th className="px-4 py-3 font-medium">Description</th>
                        <th className="px-5 py-3 font-medium text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-surface-muted/40">
                          <td className="px-5 py-3.5 text-xs text-ink-muted">
                            <p className="font-medium text-charcoal">
                              {formatDateShort(tx.transaction_date)}
                            </p>
                            <p className="text-[11px]">{tx.created_at_ist}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <TransactionTypeBadge
                              type={tx.transaction_type}
                              paymentMethod={tx.payment_method}
                            />
                          </td>
                          <td className="px-4 py-3.5 text-sm text-charcoal/90">
                            {tx.description || "—"}
                          </td>
                          <td className="px-5 py-3.5 text-right font-bold text-charcoal">
                            {formatINR(tx.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
