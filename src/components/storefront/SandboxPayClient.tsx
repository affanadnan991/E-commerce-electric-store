"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, ShieldAlert, XCircle } from "lucide-react";
import { formatPkr } from "@/config/brand.config";

interface SandboxPayClientProps {
  transactionId: string;
  orderNumber: string;
  amountPkr: number;
}

export function SandboxPayClient({
  transactionId,
  orderNumber,
  amountPkr,
}: SandboxPayClientProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function completePayment(outcome: "SUCCEEDED" | "FAILED") {
    if (!transactionId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/sandbox/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId, outcome }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        confirmationToken?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Payment verification failed.");
        return;
      }
      const tokenQuery = data.confirmationToken
        ? `?t=${encodeURIComponent(data.confirmationToken)}`
        : "";
      router.push(
        `/orders/confirmation/${encodeURIComponent(orderNumber)}${tokenQuery}`
      );
      router.refresh();
    } catch {
      setError("Network error while contacting payment verifier.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-primary">
          <ShieldAlert className="h-4 w-4" />
          <span>P0 Sandbox Payment Gateway</span>
        </div>

        <h1 className="mt-2 text-xl font-bold text-brand-ink">
          Complete Online Payment
        </h1>
        <p className="mt-1 text-sm text-brand-ink-muted">
          Order <span className="font-mono font-semibold">{orderNumber}</span> · Amount{" "}
          <span className="font-bold text-brand-ink">{formatPkr(amountPkr)}</span>
        </p>

        <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-brand-ink-muted">
          This sandbox routes your action through an HMAC-SHA256 signed server webhook. Orders are marked <strong>PAID</strong> only after backend verification succeeds.
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => completePayment("SUCCEEDED")}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{busy ? "Verifying..." : "Simulate Successful Payment"}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => completePayment("FAILED")}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
          >
            <XCircle className="h-4 w-4" />
            <span>Simulate Failed Payment</span>
          </button>
        </div>
      </div>
    </div>
  );
}
