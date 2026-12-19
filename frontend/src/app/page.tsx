import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  ShieldCheck,
  Store,
  UserCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-surface-muted flex flex-col">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <BrandLogo href="/" showTagline />
          <nav className="flex items-center gap-3">
            <Link
              href="/customer/login"
              className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-charcoal hover:bg-surface-muted transition"
            >
              Customer Sign In
            </Link>
            <Link
              href="/shopkeeper/login"
              className="rounded-xl bg-brand-green px-4 py-2 text-sm font-semibold text-charcoal hover:bg-brand-green-hover transition"
            >
              Shopkeeper Sign In
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1 text-xs font-semibold text-charcoal">
              Digital Ledger Platform for Local Retailers
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-charcoal sm:text-5xl">
              Simple Khata. Clear Hisab.
            </h1>
            <p className="mt-4 text-base text-ink-muted sm:text-lg">
              UDHARMANAGER helps shopkeepers record customer credit, partial payments, and advances
              with exact balance calculations—while giving customers transparent, read-only access
              to their shop-wise records.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-white p-7 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-charcoal text-brand-green">
                  <Store className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-xl font-bold text-charcoal">For Shopkeepers</h2>
                <p className="mt-1.5 text-sm text-ink-muted">
                  Manage your shop&apos;s customer credit book, record Cash or UPI payments, track
                  outstanding &amp; advance balances, and follow up accurately.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-charcoal">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-charcoal shrink-0" />
                    <span>Instant Udhar &amp; partial payment recording</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-charcoal shrink-0" />
                    <span>Full edit &amp; soft-delete audit trail with reasons</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-charcoal shrink-0" />
                    <span>Approve customer ledger linking requests safely</span>
                  </li>
                </ul>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/shopkeeper/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-green px-5 py-2.5 text-sm font-semibold text-charcoal hover:bg-brand-green-hover transition"
                >
                  Create Shopkeeper Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/shopkeeper/login"
                  className="inline-flex items-center rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-charcoal hover:bg-surface-muted transition"
                >
                  Sign In
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-white p-7 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-green-soft text-charcoal border border-brand-green">
                  <UserCheck className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-xl font-bold text-charcoal">For Customers</h2>
                <p className="mt-1.5 text-sm text-ink-muted">
                  View your verified hisab across multiple local shops in one place, with clear
                  shop-by-shop totals and instant change notifications.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-charcoal">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-charcoal shrink-0" />
                    <span>Simple 30-second registration with mobile number</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-charcoal shrink-0" />
                    <span>Separate outstanding and advance view per shop</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-charcoal shrink-0" />
                    <span>In-app alerts whenever a transaction is added or edited</span>
                  </li>
                </ul>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/customer/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-charcoal px-5 py-2.5 text-sm font-semibold text-white hover:bg-charcoal-deep transition"
                >
                  Create Customer Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/customer/login"
                  className="inline-flex items-center rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-charcoal hover:bg-surface-muted transition"
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-white p-5">
              <FileSpreadsheet className="h-5 w-5 text-charcoal mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-charcoal">Exact Ledger Engine</h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Every balance uses fixed-precision decimal math with non-destructive soft deletes
                  and strict shop-to-shop isolation.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-white p-5">
              <ShieldCheck className="h-5 w-5 text-charcoal mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-charcoal">Consent-Based Linking</h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Customers can access a shop&apos;s ledger only after submitting a linking request
                  and receiving explicit shopkeeper approval.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-white py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-ink-muted sm:flex-row sm:px-6">
          <p>UDHARMANAGER — Simple Khata. Clear Hisab.</p>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:text-charcoal">
              Terms &amp; Conditions
            </Link>
            <Link href="/privacy" className="hover:text-charcoal">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
