"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Info } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { PasswordInput } from "@/components/PasswordInput";
import { ApiClientError } from "@/services/api";
import { loginCustomer } from "@/services/authService";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotMsg, setShowForgotMsg] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await loginCustomer({ mobile_number: mobileNumber, password });
      router.push("/customer/dashboard");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Customer Portal"
      title="Customer Sign In"
      subtitle="Sign in with your mobile number to view your shop-wise ledgers."
      footerText="New to UDHARMANAGER?"
      footerLinkLabel="Create Account"
      footerLinkHref="/customer/register"
      alternateRoleLabel="Are you a shopkeeper? Go to Shopkeeper Sign In"
      alternateRoleHref="/shopkeeper/login"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="cust-login-mobile" className="block text-sm font-medium text-charcoal mb-1.5">
            Mobile Number
          </label>
          <input
            id="cust-login-mobile"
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
          id="cust-login-password"
          label="Password"
          value={password}
          onChange={setPassword}
          placeholder="Enter your password"
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowForgotMsg((prev) => !prev)}
            className="text-xs font-medium text-ink-muted hover:text-charcoal underline underline-offset-2"
          >
            Forgot password?
          </button>
        </div>

        {showForgotMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-muted px-3.5 py-2.5 text-xs text-charcoal">
            <Info className="h-4 w-4 mt-0.5 shrink-0" />
            <span>
              Self-service password reset via OTP/SMS is unavailable in this version. If you are
              already signed in on another session, use Change Password from your dashboard.
            </span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-brand-green px-4 py-2.5 text-sm font-semibold text-charcoal hover:bg-brand-green-hover disabled:opacity-60 transition"
        >
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </AuthShell>
  );
}
