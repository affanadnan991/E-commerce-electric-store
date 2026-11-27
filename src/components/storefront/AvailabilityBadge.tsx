import { CustomerAvailabilityStatus } from "@/modules/inventory/availability";

interface AvailabilityBadgeProps {
  status: CustomerAvailabilityStatus;
  source?: "CLIENT_PHYSICAL" | "SUPPLIER_VERIFIED" | "PENDING_VERIFICATION" | "NONE";
}

export function AvailabilityBadge({ status, source }: AvailabilityBadgeProps) {
  if (status === "AVAILABLE_TO_ORDER" && source === "CLIENT_PHYSICAL") {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
        In Stock
      </span>
    );
  }

  if (status === "AVAILABLE_TO_ORDER") {
    return (
      <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
        Available to Order
      </span>
    );
  }

  if (status === "AVAILABILITY_PENDING") {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
        Availability Pending
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
      Out of Stock
    </span>
  );
}
