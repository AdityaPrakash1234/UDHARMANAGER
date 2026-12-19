import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-surface-muted px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-white p-6 sm:p-10 shadow-sm">
        <BrandLogo href="/" showTagline />
        <h1 className="mt-6 text-2xl font-bold text-charcoal">Terms &amp; Conditions</h1>
        <p className="mt-2 text-sm text-ink-muted">
          By creating an account on UDHARMANAGER, you agree to the following terms of use.
        </p>
        <div className="mt-6 space-y-4 text-sm text-charcoal leading-relaxed">
          <section>
            <h2 className="font-semibold">1. Digital Record Keeping Only</h2>
            <p className="mt-1 text-ink-muted">
              UDHARMANAGER provides digital ledger tracking for credit (Udhar) and payment entries.
              It does not process online money transfers, issue loans, or provide credit scoring.
            </p>
          </section>
          <section>
            <h2 className="font-semibold">2. Shopkeeper &amp; Customer Roles</h2>
            <p className="mt-1 text-ink-muted">
              Shopkeepers are responsible for accurately recording, editing, and soft-deleting
              entries with clear correction reasons. Customers have read-only access to their
              approved shop ledgers.
            </p>
          </section>
          <section>
            <h2 className="font-semibold">3. Account Credentials</h2>
            <p className="mt-1 text-ink-muted">
              Keep your mobile number and password secure. Use the Change Password option inside
              your dashboard whenever needed.
            </p>
          </section>
        </div>
        <div className="mt-8 border-t border-border pt-5">
          <Link href="/" className="text-sm font-semibold text-charcoal hover:underline">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
