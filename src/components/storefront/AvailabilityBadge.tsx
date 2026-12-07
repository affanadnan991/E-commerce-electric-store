import { CustomerAvailabilityStatus } from "@/modules/inventory/availability";

interface AvailabilityBadgeProps {
  status: CustomerAvailabilityStatus;
  source?: "CLIENT_PHYSICAL" | "SUPPLIER_VERIFIED" | "PENDING_VERIFICATION" | "NONE";
}

export function AvailabilityBadge({ status }: AvailabilityBadgeProps) {
  if (status === "AVAILABLE_TO_ORDER") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#d926a9]/15 px-3 py-0.5 text-[11px] font-semibold text-[#f472b6] ring-1 ring-inset ring-[#d926a9]/40">
        Available to Order
      </span>
    );
  }

  if (status === "AVAILABILITY_PENDING") {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-500/15 px-3 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-inset ring-amber-400/35">
        Cash on Delivery Available
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-0.5 text-[11px] font-semibold text-gray-300 ring-1 ring-inset ring-white/15">
      Out of Stock
    </span>
  );
}
