import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-surface-muted px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-white p-6 sm:p-10 shadow-sm">
        <BrandLogo href="/" showTagline />
        <h1 className="mt-6 text-2xl font-bold text-charcoal">Privacy Policy</h1>
        <p className="mt-2 text-sm text-ink-muted">
          UDHARMANAGER is a digital ledger platform designed exclusively for shopkeeper and
          customer khata management.
        </p>
        <div className="mt-6 space-y-4 text-sm text-charcoal leading-relaxed">
          <section>
            <h2 className="font-semibold">1. Information We Collect</h2>
            <p className="mt-1 text-ink-muted">
              We collect only essential account details (full name, mobile number, and shop details
              for shopkeepers) along with ledger transactions recorded by shopkeepers. We do not
              collect Aadhaar numbers or sensitive government identity documents.
            </p>
          </section>
          <section>
            <h2 className="font-semibold">2. Ledger Access &amp; Consent</h2>
            <p className="mt-1 text-ink-muted">
              Customer accounts never automatically receive access to shop ledgers based solely on
              a matching mobile number. Access is granted only after a customer submits a linking
              request and the shopkeeper explicitly approves it.
            </p>
          </section>
          <section>
            <h2 className="font-semibold">3. Data Isolation &amp; Security</h2>
            <p className="mt-1 text-ink-muted">
              Each shop maintains an independent customer ledger. Passwords are stored using
              one-way bcrypt hashing and are never visible in plain text.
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
