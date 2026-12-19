import type { Metadata } from "next";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "UDHARMANAGER — Simple Khata. Clear Hisab.",
  description:
    "Digital udhar ledger management for small shopkeepers and transparent financial records for customers.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans bg-surface-muted text-charcoal antialiased">{children}</body>
    </html>
  );
}
