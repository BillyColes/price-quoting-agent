import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// Phase 2: enforce quote-volume limits per tier using quotesUsedThisPeriod.
export const TIERS = {
  starter: { name: "Starter", priceId: process.env.STRIPE_PRICE_STARTER, quotesPerMonth: 15 },
  growth: { name: "Growth", priceId: process.env.STRIPE_PRICE_GROWTH, quotesPerMonth: 75 },
  pro: { name: "Pro", priceId: process.env.STRIPE_PRICE_PRO, quotesPerMonth: 500 },
} as const;
