"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { PasswordInput } from "@/components/PasswordInput";
import { ApiClientError } from "@/services/api";
import { registerCustomer } from "@/services/authService";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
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
      await registerCustomer({
        full_name: fullName,
        mobile_number: mobileNumber,
        password,
        confirm_password: confirmPassword,
        accepted_terms: acceptedTerms,
      });
      router.push("/customer/dashboard");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Customer Account"
      title="Create Account"
      subtitle="View your udhar and payment records transparently across your local shops."
      footerText="Already have an account?"
      footerLinkLabel="Sign in"
      footerLinkHref="/customer/login"
      alternateRoleLabel="Are you a shopkeeper? Register your shop"
      alternateRoleHref="/shopkeeper/register"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="cust-fullname" className="block text-sm font-medium text-charcoal mb-1.5">
            Full Name
          </label>
          <input
            id="cust-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Rahul Kumar"
            autoComplete="name"
            className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-ink-muted/70 focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60 transition"
          />
        </div>

        <div>
          <label htmlFor="cust-mobile" className="block text-sm font-medium text-charcoal mb-1.5">
            Mobile Number
          </label>
          <input
            id="cust-mobile"
            type="tel"
            required
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value)}
            placeholder="10-digit mobile number"
            autoComplete="tel"
            className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-ink-muted/70 focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60 transition"
          />
        </div>

        <PasswordInput
          id="cust-password"
          label="Create Password"
          value={password}
          onChange={setPassword}
          placeholder="Minimum 8 chars with letter & number"
          autoComplete="new-password"
        />

        <PasswordInput
          id="cust-confirm"
          label="Confirm Password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter your password"
          autoComplete="new-password"
        />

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
          {submitting ? "Creating Account..." : "Create Account"}
        </button>
      </form>
    </AuthShell>
  );
}
