import type { CustomerStatus, LinkRequestStatus, PaymentMethod, TransactionType } from "@/types";

export function CustomerStatusBadge({ status }: { status: CustomerStatus }) {
  if (status === "ACTIVE") {
    return (
      <span className="inline-flex items-center rounded-full bg-brand-green-soft px-2.5 py-0.5 text-xs font-semibold text-charcoal">
        Active
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs font-semibold text-neutral-700">
      Inactive
    </span>
  );
}

export function TransactionTypeBadge({
  type,
  paymentMethod,
}: {
  type: TransactionType;
  paymentMethod?: PaymentMethod | null;
}) {
  if (type === "UDHAR") {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        Udhar
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-brand-green-soft border border-brand-green px-2.5 py-0.5 text-xs font-semibold text-charcoal">
      Payment{paymentMethod ? ` · ${paymentMethod}` : ""}
    </span>
  );
}

export function LinkRequestBadge({ status }: { status: LinkRequestStatus }) {
  const styles: Record<LinkRequestStatus, string> = {
    PENDING: "bg-amber-50 border border-amber-200 text-amber-800",
    APPROVED: "bg-brand-green-soft border border-brand-green text-charcoal",
    REJECTED: "bg-red-50 border border-red-200 text-red-700",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}
