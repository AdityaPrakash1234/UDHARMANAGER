"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Modal } from "@/components/Modal";
import { getTodayISTDateString } from "@/lib/format";
import { ApiClientError } from "@/services/api";
import { createTransaction } from "@/services/shopService";
import type { PaymentMethod, ShopCustomer, TransactionType } from "@/types";

interface RecordTransactionModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  customers: ShopCustomer[];
  initialType: TransactionType;
  presetCustomerId?: string;
}

export function RecordTransactionModal({
  open,
  onClose,
  onCreated,
  customers,
  initialType,
  presetCustomerId,
}: RecordTransactionModalProps) {
  const activeCustomers = customers.filter((c) => c.status === "ACTIVE");
  const [txType, setTxType] = useState<TransactionType>(initialType);
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [description, setDescription] = useState("");
  const [txDate, setTxDate] = useState(getTodayISTDateString());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTxType(initialType);
      setCustomerId(presetCustomerId || activeCustomers[0]?.id || "");
      setAmount("");
      setPaymentMethod("CASH");
      setDescription("");
      setTxDate(getTodayISTDateString());
      setError(null);
    }
  }, [open, initialType, presetCustomerId, customers.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!customerId) {
      setError("Please select an active customer.");
      return;
    }
    setSubmitting(true);
    try {
      await createTransaction({
        shop_customer_id: customerId,
        transaction_type: txType,
        amount,
        payment_method: txType === "PAYMENT" ? paymentMethod : undefined,
        description: description || undefined,
        transaction_date: txDate,
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not record transaction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={txType === "UDHAR" ? "Record Udhar" : "Record Payment"}
      subtitle={
        txType === "UDHAR"
          ? "Add credit given to an active customer."
          : "Record Cash or UPI payment received from a customer."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-muted p-1">
          <button
            type="button"
            onClick={() => setTxType("UDHAR")}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              txType === "UDHAR"
                ? "bg-charcoal text-white shadow-sm"
                : "text-ink-muted hover:text-charcoal"
            }`}
          >
            Udhar (Credit)
          </button>
          <button
            type="button"
            onClick={() => setTxType("PAYMENT")}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              txType === "PAYMENT"
                ? "bg-brand-green text-charcoal shadow-sm"
                : "text-ink-muted hover:text-charcoal"
            }`}
          >
            Payment Received
          </button>
        </div>

        <div>
          <label htmlFor="rt-customer" className="block text-sm font-medium text-charcoal mb-1.5">
            Active Customer *
          </label>
          {activeCustomers.length === 0 ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              No active customers available. Please add or activate a customer first.
            </p>
          ) : (
            <select
              id="rt-customer"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              required
              disabled={Boolean(presetCustomerId)}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60 disabled:bg-surface-muted"
            >
              <option value="">Select customer...</option>
              {activeCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.customer_name} ({c.mobile_number})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rt-amount" className="block text-sm font-medium text-charcoal mb-1.5">
              Amount (₹) *
            </label>
            <input
              id="rt-amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
            />
          </div>

          <div>
            <label htmlFor="rt-date" className="block text-sm font-medium text-charcoal mb-1.5">
              Transaction Date *
            </label>
            <input
              id="rt-date"
              type="date"
              max={getTodayISTDateString()}
              required
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
            />
          </div>
        </div>

        {txType === "PAYMENT" && (
          <div>
            <label className="block text-sm font-medium text-charcoal mb-1.5">
              Payment Method *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["CASH", "UPI"] as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                    paymentMethod === method
                      ? "border-charcoal bg-brand-green-soft text-charcoal font-semibold"
                      : "border-border bg-white text-ink-muted hover:text-charcoal"
                  }`}
                >
                  {method === "CASH" ? "Cash" : "UPI"}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="rt-desc" className="block text-sm font-medium text-charcoal mb-1.5">
            Description (Optional)
          </label>
          <input
            id="rt-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              txType === "UDHAR" ? "e.g. Monthly groceries, atta & oil" : "e.g. Partial settlement"
            }
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-charcoal hover:bg-surface-muted transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || activeCustomers.length === 0}
            className="rounded-xl bg-brand-green px-4 py-2 text-sm font-semibold text-charcoal hover:bg-brand-green-hover disabled:opacity-60 transition"
          >
            {submitting
              ? "Recording..."
              : txType === "UDHAR"
                ? "Save Udhar"
                : "Save Payment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
