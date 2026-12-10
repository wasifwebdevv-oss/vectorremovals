"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";

interface TestPayButtonProps {
  referenceCode: string;
  deposit: number;
  paymentType?: "deposit" | "balance";
  successHref: string;
}

export function TestPayButton({
  referenceCode,
  deposit,
  paymentType = "deposit",
  successHref,
}: TestPayButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSimulatePay() {
    setBusy(true);
    try {
      await fetch("/api/stripe/test-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceCode,
          depositGbp: deposit,
          paymentType,
        }),
      });
    } catch {
      // Proceed to confirmation URL even if test-complete fails silently
    } finally {
      router.push(successHref);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void handleSimulatePay()}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-orange px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm hover:bg-brand-orange-hover transition-colors disabled:opacity-70"
    >
      {busy ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <CheckCircle2 className="h-5 w-5" />
      )}
      <span>
        {busy
          ? "Processing Test Payment…"
          : paymentType === "balance"
          ? `Pay £${deposit.toFixed(2)} (Simulate Balance Payment)`
          : `Pay £${deposit.toFixed(2)} (Simulate Stripe Deposit)`}
      </span>
    </button>
  );
}
