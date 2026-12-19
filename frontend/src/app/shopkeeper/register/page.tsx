"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Info } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { PasswordInput } from "@/components/PasswordInput";
import { ApiClientError } from "@/services/api";
import { registerShopkeeper } from "@/services/authService";

export default function ShopkeeperRegisterPage() {
  const router = useRouter();
  const [ownerFullName, setOwnerFullName] = useState("");
  const [username, setUsername] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [shopName, setShopName] = useState("");
  const [shopAddress, setShopAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await registerShopkeeper({
        owner_full_name: ownerFullName,
        username,
        mobile_number: mobileNumber,
        shop_name: shopName,
        shop_address: shopAddress,
        password,
        confirm_password: confirmPassword,
        accepted_terms: acceptedTerms,
      });
      router.push("/shopkeeper/dashboard");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not create shopkeeper account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Shopkeeper Account"
      title="Create Shopkeeper Account"
      subtitle="Set up your digital khata to track customer credit, payments, and balances."
      footerText="Already have an account?"
      footerLinkLabel="Sign in"
      footerLinkHref="/shopkeeper/login"
      alternateRoleLabel="Looking to view your personal udhar? Register as Customer"
      alternateRoleHref="/customer/register"
      maxWidthClass="max-w-xl"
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
            <label htmlFor="sk-owner" className="block text-sm font-medium text-charcoal mb-1.5">
              Owner Full Name
            </label>
            <input
              id="sk-owner"
              type="text"
              required
              value={ownerFullName}
              onChange={(e) => setOwnerFullName(e.target.value)}
              placeholder="e.g. Ramesh Gupta"
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-ink-muted/70 focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60 transition"
            />
          </div>

          <div>
            <label htmlFor="sk-username" className="block text-sm font-medium text-charcoal mb-1.5">
              Username
            </label>
            <input
              id="sk-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. ramesh_kirana"
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-ink-muted/70 focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60 transition"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sk-mobile" className="block text-sm font-medium text-charcoal mb-1.5">
              Mobile Number
            </label>
            <input
              id="sk-mobile"
              type="tel"
              required
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-ink-muted/70 focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60 transition"
            />
          </div>

          <div>
            <label htmlFor="sk-shopname" className="block text-sm font-medium text-charcoal mb-1.5">
              Shop Name
            </label>
            <input
              id="sk-shopname"
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Gupta Kirana Store"
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-ink-muted/70 focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60 transition"
            />
          </div>
        </div>

        <div>
          <label htmlFor="sk-address" className="block text-sm font-medium text-charcoal mb-1.5">
            Shop Address
          </label>
          <input
            id="sk-address"
            type="text"
            required
            value={shopAddress}
            onChange={(e) => setShopAddress(e.target.value)}
            placeholder="Shop number, market, city"
            className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-ink-muted/70 focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60 transition"
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-surface-muted px-3 py-2 text-xs text-ink-muted">
          <Info className="h-4 w-4 shrink-0 text-charcoal" />
          <span>One shopkeeper account manages one dedicated shop profile.</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordInput
            id="sk-password"
            label="Create Password"
            value={password}
            onChange={setPassword}
            placeholder="Min 8 chars, letter & number"
            autoComplete="new-password"
          />

          <PasswordInput
            id="sk-confirm"
            label="Confirm Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Re-enter password"
            autoComplete="new-password"
          />
        </div>

        <label className="flex items-start gap-2.5 text-xs text-ink-muted cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border text-charcoal focus:ring-brand-green"
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="font-medium text-charcoal underline">
              Terms and Conditions
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="font-medium text-charcoal underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-brand-green px-4 py-2.5 text-sm font-semibold text-charcoal hover:bg-brand-green-hover disabled:opacity-60 transition"
        >
          {submitting ? "Creating Shopkeeper Account..." : "Create Shopkeeper Account"}
        </button>
      </form>
    </AuthShell>
  );
}
