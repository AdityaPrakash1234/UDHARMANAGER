import Link from "next/link";
import { BookOpenCheck } from "lucide-react";

interface BrandLogoProps {
  href?: string;
  showTagline?: boolean;
  dark?: boolean;
}

export function BrandLogo({ href = "/", showTagline = false, dark = false }: BrandLogoProps) {
  return (
    <Link href={href} className="inline-flex items-center gap-3 group focus:outline-none">
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
          dark
            ? "bg-brand-green border-brand-green text-charcoal"
            : "bg-charcoal border-charcoal text-brand-green group-hover:bg-charcoal-deep"
        }`}
      >
        <BookOpenCheck className="h-5 w-5" />
      </span>
      <span className="flex flex-col">
        <span
          className={`text-lg font-bold tracking-tight leading-none ${
            dark ? "text-white" : "text-charcoal"
          }`}
        >
          UDHARMANAGER
        </span>
        {showTagline && (
          <span className={`mt-1 text-xs font-medium ${dark ? "text-white/70" : "text-ink-muted"}`}>
            Simple Khata. Clear Hisab.
          </span>
        )}
      </span>
    </Link>
  );
}
