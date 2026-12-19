"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Modal } from "@/components/Modal";
import { ApiClientError } from "@/services/api";
import { createCustomer, updateCustomer } from "@/services/shopService";
import type { ShopCustomer } from "@/types";

interface CustomerFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (customer: ShopCustomer) => void;
  editingCustomer?: ShopCustomer | null;
}

export function CustomerFormModal({
  open,
  onClose,
  onSaved,
  editingCustomer,
}: CustomerFormModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [address, setAddress] = useState("");
  const [referenceDetails, setReferenceDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCustomerName(editingCustomer?.customer_name || "");
      setMobileNumber(editingCustomer?.mobile_number || "");
      setAddress(editingCustomer?.address || "");
      setReferenceDetails(editingCustomer?.identification_details || "");
      setError(null);
    }
  }, [open, editingCustomer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const saved = editingCustomer
        ? await updateCustomer(editingCustomer.id, {
            customer_name: customerName,
            mobile_number: mobileNumber,
            address,
            identification_details: referenceDetails,
          })
        : await createCustomer({
            customer_name: customerName,
            mobile_number: mobileNumber,
            address,
            identification_details: referenceDetails,
          });
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not save customer.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCustomer ? "Edit Customer Profile" : "Add New Customer"}
      subtitle={
        editingCustomer
          ? "Update customer contact details for this shop ledger."
          : "Create a customer ledger profile in your shop."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="cf-name" className="block text-sm font-medium text-charcoal mb-1.5">
            Customer Name *
          </label>
          <input
            id="cf-name"
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Rahul Kumar"
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
          />
        </div>

        <div>
          <label htmlFor="cf-mobile" className="block text-sm font-medium text-charcoal mb-1.5">
            Mobile Number *
          </label>
          <input
            id="cf-mobile"
            type="tel"
            required
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
          />
        </div>

        <div>
          <label htmlFor="cf-address" className="block text-sm font-medium text-charcoal mb-1.5">
            Address (Optional)
          </label>
          <input
            id="cf-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Locality or house number"
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
          />
        </div>

        <div>
          <label htmlFor="cf-ref" className="block text-sm font-medium text-charcoal mb-1.5">
            Reference Note (Optional)
          </label>
          <input
            id="cf-ref"
            type="text"
            value={referenceDetails}
            onChange={(e) => setReferenceDetails(e.target.value)}
            placeholder="Non-sensitive landmark or note (do not enter Aadhaar)"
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
            {submitting ? "Saving..." : editingCustomer ? "Save Changes" : "Add Customer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
