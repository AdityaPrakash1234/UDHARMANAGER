"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Store } from "lucide-react";
import { ApiClientError } from "@/services/api";
import { updateShopProfile } from "@/services/shopService";
import type { Shop } from "@/types";

interface ShopProfilePanelProps {
  shop: Shop;
  onUpdated: (shop: Shop) => void;
}

export function ShopProfilePanel({ shop, onUpdated }: ShopProfilePanelProps) {
  const [shopName, setShopName] = useState(shop.shop_name);
  const [ownerName, setOwnerName] = useState(shop.owner_name);
  const [mobileNumber, setMobileNumber] = useState(shop.mobile_number);
  const [address, setAddress] = useState(shop.address);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setShopName(shop.shop_name);
    setOwnerName(shop.owner_name);
    setMobileNumber(shop.mobile_number);
    setAddress(shop.address);
  }, [shop]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const updated = await updateShopProfile({
        shop_name: shopName,
        owner_name: ownerName,
        mobile_number: mobileNumber,
        address,
      });
      onUpdated(updated);
      setSuccess("Shop profile updated successfully.");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not update shop profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl rounded-2xl border border-border bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-charcoal text-brand-green">
          <Store className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-charcoal">Shop Profile</h3>
          <p className="text-xs text-ink-muted">
            Details displayed to your linked customers across their ledgers.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sp-shopname" className="block text-sm font-medium text-charcoal mb-1.5">
              Shop Name
            </label>
            <input
              id="sp-shopname"
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
            />
          </div>
          <div>
            <label htmlFor="sp-owner" className="block text-sm font-medium text-charcoal mb-1.5">
              Owner Name
            </label>
            <input
              id="sp-owner"
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
            />
          </div>
        </div>

        <div>
          <label htmlFor="sp-mobile" className="block text-sm font-medium text-charcoal mb-1.5">
            Shop Contact Number
          </label>
          <input
            id="sp-mobile"
            type="tel"
            required
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value)}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
          />
        </div>

        <div>
          <label htmlFor="sp-address" className="block text-sm font-medium text-charcoal mb-1.5">
            Shop Address
          </label>
          <textarea
            id="sp-address"
            rows={2}
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-brand-green px-5 py-2.5 text-sm font-semibold text-charcoal hover:bg-brand-green-hover disabled:opacity-60 transition"
          >
            {saving ? "Saving..." : "Update Shop Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
