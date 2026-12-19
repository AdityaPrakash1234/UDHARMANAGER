"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Info } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { PasswordInput } from "@/components/PasswordInput";
import { ApiClientError } from "@/services/api";
import { loginShopkeeper } from "@/services/authService";

export default function ShopkeeperLoginPage() {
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
      await loginShopkeeper({ mobile_number: mobileNumber, password });
      router.push("/shopkeeper/dashboard");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Shopkeeper Portal"
      title="Shopkeeper Sign In"
      subtitle="Sign in with your registered mobile number to manage your shop khata."
      footerText="Don't have a shopkeeper account?"
      footerLinkLabel="Create Shopkeeper Account"
      footerLinkHref="/shopkeeper/register"
      alternateRoleLabel="Are you a customer? Go to Customer Sign In"
      alternateRoleHref="/customer/login"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="sk-login-mobile" className="block text-sm font-medium text-charcoal mb-1.5">
            Mobile Number
          </label>
          <input
            id="sk-login-mobile"
            type="tel"
            required
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value)}
            placeholder="10-digit registered mobile number"
            autoComplete="tel"
            className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-ink-muted/70 focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-brand-green/60 transition"
          />
        </div>

        <PasswordInput
          id="sk-login-password"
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
              Self-service password reset via OTP/SMS is unavailable in this version. Use Change
              Password from inside your shopkeeper dashboard if you are signed in elsewhere.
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
