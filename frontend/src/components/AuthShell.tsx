import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

interface AuthShellProps {
  title: string;
  subtitle: string;
  badge?: string;
  children: React.ReactNode;
  footerText: string;
  footerLinkLabel: string;
  footerLinkHref: string;
  alternateRoleLabel?: string;
  alternateRoleHref?: string;
  maxWidthClass?: string;
}

export function AuthShell({
  title,
  subtitle,
  badge,
  children,
  footerText,
  footerLinkLabel,
  footerLinkHref,
  alternateRoleLabel,
  alternateRoleHref,
  maxWidthClass = "max-w-md",
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-surface-muted flex flex-col justify-between px-4 py-8 sm:px-6">
      <div className="flex justify-center">
        <BrandLogo href="/" showTagline />
      </div>

      <main className="my-8 flex items-center justify-center">
        <div
          className={`w-full ${maxWidthClass} rounded-2xl border border-border bg-white p-6 sm:p-8 shadow-sm`}
        >
          {badge && (
            <span className="inline-flex items-center rounded-full bg-brand-green-soft px-3 py-1 text-xs font-semibold text-charcoal mb-3">
              {badge}
            </span>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-charcoal">{title}</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>

          <div className="mt-6">{children}</div>

          <div className="mt-6 border-t border-border pt-5 text-center text-sm text-ink-muted">
            <span>{footerText} </span>
            <Link
              href={footerLinkHref}
              className="font-semibold text-charcoal underline decoration-brand-green decoration-2 underline-offset-4 hover:text-charcoal-deep"
            >
              {footerLinkLabel}
            </Link>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-ink-muted space-y-1">
        {alternateRoleLabel && alternateRoleHref && (
          <p>
            <Link href={alternateRoleHref} className="font-medium text-charcoal hover:underline">
              {alternateRoleLabel}
            </Link>
          </p>
        )}
        <p>UDHARMANAGER &middot; Digital Khata &amp; Transparent Customer Records</p>
      </footer>
    </div>
  );
}
