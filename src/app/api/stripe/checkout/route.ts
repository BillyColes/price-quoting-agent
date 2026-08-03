import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/current-user";
import { getStripe, TIERS } from "@/lib/stripe";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user?.business) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { tier } = await request.json();
  const plan = TIERS[tier as keyof typeof TIERS];
  if (!plan?.priceId) {
    return NextResponse.json({ error: "Unknown or unconfigured plan." }, { status: 400 });
  }

  const origin = new URL(request.url).origin;
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: plan.priceId, quantity: 1 }],
    customer: user.business.stripeCustomerId ?? undefined,
    client_reference_id: user.business.id,
    success_url: `${origin}/billing?success=1`,
    cancel_url: `${origin}/billing?canceled=1`,
    metadata: { businessId: user.business.id, tier },
  });

  return NextResponse.json({ url: session.url });
}
