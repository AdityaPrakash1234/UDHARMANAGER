"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Modal } from "@/components/Modal";
import { getTodayISTDateString } from "@/lib/format";
import { ApiClientError } from "@/services/api";
import { editTransaction, softDeleteTransaction } from "@/services/shopService";
import type { PaymentMethod, Transaction } from "@/types";

interface EditTransactionModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function EditTransactionModal({
  transaction,
  onClose,
  onUpdated,
}: EditTransactionModalProps) {
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [description, setDescription] = useState("");
  const [txDate, setTxDate] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (transaction) {
      setAmount(transaction.amount);
      setPaymentMethod(transaction.payment_method || "CASH");
      setDescription(transaction.description || "");
      setTxDate(transaction.transaction_date);
      setReason("");
      setError(null);
    }
  }, [transaction]);

  if (!transaction) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await editTransaction(transaction.id, {
        transaction_type: transaction.transaction_type,
        amount,
        payment_method: transaction.transaction_type === "PAYMENT" ? paymentMethod : undefined,
        description,
        transaction_date: txDate,
        reason,
      });
      onUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not update transaction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(transaction)}
      onClose={onClose}
      title="Edit Transaction"
      subtitle="Original values are preserved in the audit log and the customer will be notified."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="et-amount" className="block text-sm font-medium text-charcoal mb-1.5">
              Amount (₹) *
            </label>
            <input
              id="et-amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
            />
          </div>

          <div>
            <label htmlFor="et-date" className="block text-sm font-medium text-charcoal mb-1.5">
              Transaction Date *
            </label>
            <input
              id="et-date"
              type="date"
              max={getTodayISTDateString()}
              required
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
            />
          </div>
        </div>

        {transaction.transaction_type === "PAYMENT" && (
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
                  className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                    paymentMethod === method
                      ? "border-charcoal bg-brand-green-soft text-charcoal font-semibold"
                      : "border-border bg-white text-ink-muted hover:text-charcoal"
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="et-desc" className="block text-sm font-medium text-charcoal mb-1.5">
            Description
          </label>
          <input
            id="et-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
          />
        </div>

        <div>
          <label htmlFor="et-reason" className="block text-sm font-medium text-charcoal mb-1.5">
            Correction Reason *
          </label>
          <textarea
            id="et-reason"
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this transaction is being corrected"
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
            disabled={submitting}
            className="rounded-xl bg-brand-green px-4 py-2 text-sm font-semibold text-charcoal hover:bg-brand-green-hover disabled:opacity-60 transition"
          >
            {submitting ? "Saving..." : "Save Correction"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

interface DeleteTransactionModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteTransactionModal({
  transaction,
  onClose,
  onDeleted,
}: DeleteTransactionModalProps) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (transaction) {
      setReason("");
      setError(null);
    }
  }, [transaction]);

  if (!transaction) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await softDeleteTransaction(transaction.id, reason);
      onDeleted();
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not delete transaction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(transaction)}
      onClose={onClose}
      title="Remove Transaction"
      subtitle="This transaction will be soft-deleted, excluded from current balances, and preserved in audit history."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-xl border border-border bg-surface-muted p-3.5 text-sm">
          <p className="font-semibold text-charcoal">
            {transaction.transaction_type} · ₹{transaction.amount}
          </p>
          <p className="text-xs text-ink-muted mt-0.5">
            Date: {transaction.transaction_date}
            {transaction.description ? ` · ${transaction.description}` : ""}
          </p>
        </div>

        <div>
          <label htmlFor="dt-reason" className="block text-sm font-medium text-charcoal mb-1.5">
            Mandatory Removal Reason *
          </label>
          <textarea
            id="dt-reason"
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Duplicate entry or recorded against wrong customer"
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
            disabled={submitting}
            className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 transition"
          >
            {submitting ? "Removing..." : "Confirm Removal"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
