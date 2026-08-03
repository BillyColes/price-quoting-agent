import Stripe from "stripe";

// Constructed lazily (not at module scope) because Stripe's constructor throws
// immediately if the key is missing, and Next.js evaluates route modules during
// its build-time page-data-collection step even when the route is never called.
// That would break builds before Stripe is configured.
let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return _stripe;
}

// Phase 2: enforce quote-volume limits per tier using quotesUsedThisPeriod.
export const TIERS = {
  starter: { name: "Starter", priceId: process.env.STRIPE_PRICE_STARTER, quotesPerMonth: 15 },
  growth: { name: "Growth", priceId: process.env.STRIPE_PRICE_GROWTH, quotesPerMonth: 75 },
  pro: { name: "Pro", priceId: process.env.STRIPE_PRICE_PRO, quotesPerMonth: 500 },
} as const;
