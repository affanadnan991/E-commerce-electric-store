"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GitCompareArrows, X } from "lucide-react";
import {
  CompareItemRef,
  readCompareList,
  writeCompareList,
} from "./CompareToggleButton";

export function CompareFloatingBar() {
  const [items, setItems] = useState<CompareItemRef[]>([]);

  useEffect(() => {
    const sync = () => setItems(readCompareList());
    sync();
    window.addEventListener("vg-compare-updated", sync);
    return () => window.removeEventListener("vg-compare-updated", sync);
  }, []);

  if (items.length === 0) return null;

  const idsParam = items.map((i) => encodeURIComponent(i.id)).join(",");

  return (
    <div className="fixed bottom-16 right-4 z-30 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-[#d926a9]/40 bg-[#1b1b21]/95 px-4 py-2.5 text-xs text-white shadow-2xl backdrop-blur md:bottom-5">
      <GitCompareArrows className="h-4 w-4 shrink-0 text-[#f472b6]" />
      <Link
        href={`/compare?ids=${idsParam}`}
        className="font-semibold hover:text-[#f472b6]"
      >
        Compare {items.length} {items.length === 1 ? "Product" : "Products"} →
      </Link>
      <button
        type="button"
        onClick={() => writeCompareList([])}
        aria-label="Clear compare list"
        className="ml-1 flex h-6 w-6 items-center justify-center rounded-full text-gray-400 hover:bg-white/10 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
