"use client";

import { useEffect, useState } from "react";
import { GitCompareArrows } from "lucide-react";

export interface CompareItemRef {
  id: string;
  name: string;
  slug: string;
}

const STORAGE_KEY = "vg_compare_items";
const MAX_COMPARE = 4;

export function readCompareList(): CompareItemRef[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CompareItemRef[];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

export function writeCompareList(items: CompareItemRef[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_COMPARE)));
    window.dispatchEvent(new Event("vg-compare-updated"));
  } catch {
    // Ignore storage errors
  }
}

export function CompareToggleButton({
  productId,
  productName,
  productSlug,
}: {
  productId: string;
  productName: string;
  productSlug: string;
}) {
  const [selected, setSelected] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSelected(readCompareList().some((item) => item.id === productId));
    };
    sync();
    window.addEventListener("vg-compare-updated", sync);
    return () => window.removeEventListener("vg-compare-updated", sync);
  }, [productId]);

  function toggle() {
    const current = readCompareList();
    if (current.some((item) => item.id === productId)) {
      writeCompareList(current.filter((item) => item.id !== productId));
      return;
    }
    if (current.length >= MAX_COMPARE) {
      writeCompareList([...current.slice(1), { id: productId, name: productName, slug: productSlug }]);
      return;
    }
    writeCompareList([...current, { id: productId, name: productName, slug: productSlug }]);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`inline-flex min-h-[32px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition ${
        selected
          ? "bg-blue-50 font-semibold text-brand-primary"
          : "text-brand-ink-muted hover:bg-slate-100 hover:text-brand-ink"
      }`}
    >
      <GitCompareArrows className="h-3.5 w-3.5" />
      <span>{selected ? "Added to Compare ✓" : "Compare Specs"}</span>
    </button>
  );
}
