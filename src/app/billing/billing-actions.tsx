"use client";

import { useState } from "react";
import type { SubscriptionTier } from "@prisma/client";

const PLANS: { id: SubscriptionTier; name: string; blurb: string }[] = [
  { id: "starter", name: "Starter", blurb: "15 quotes/month, 1 seat" },
  { id: "growth", name: "Growth", blurb: "75 quotes/month, 1 seat" },
  { id: "pro", name: "Pro", blurb: "500 quotes/month, 1 seat" },
];

export default function BillingActions({ currentTier }: { currentTier: SubscriptionTier }) {
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  async function subscribe(tier: SubscriptionTier) {
    setLoadingTier(tier);
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tier }),
    });
    const data = await res.json();
    setLoadingTier(null);

    if (data.url) window.location.href = data.url;
    else alert(data.error ?? "Could not start checkout — has Stripe been configured yet?");
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {PLANS.map((plan) => (
        <div key={plan.id} className="rounded border p-4">
          <h2 className="font-medium">{plan.name}</h2>
          <p className="mb-3 text-sm text-gray-600">{plan.blurb}</p>
          <button
            onClick={() => subscribe(plan.id)}
            disabled={loadingTier !== null || currentTier === plan.id}
            className="w-full rounded bg-black px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            {currentTier === plan.id
              ? "Current plan"
              : loadingTier === plan.id
                ? "Redirecting..."
                : "Choose plan"}
          </button>
        </div>
      ))}
    </div>
  );
}
