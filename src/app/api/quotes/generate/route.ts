import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { getAnthropic } from "@/lib/anthropic";

// The model must return only line items as JSON — no prose — so we can validate
// and insert them directly as QuoteLineItem rows. Quantities are integers x100
// (e.g. 2.5 hours -> 250) to keep all money/quantity math in integers.
const lineItemSchema = z.object({
  type: z.enum(["labor", "material", "markup"]),
  description: z.string(),
  quantityX100: z.number().int(),
  unitCostCents: z.number().int(),
});
const quoteResponseSchema = z.object({
  lineItems: z.array(lineItemSchema).min(1),
});

function buildSystemPrompt(rates: {
  laborRate: number;
  marginPercent: number;
  materials: { name: string; unit: string; unitCost: number }[];
}) {
  return `You are a pricing assistant for a small business that quotes custom jobs.
Given a job description, return a line-item cost breakdown grounded in this business's pricing data:

Labor rate for this quote: $${(rates.laborRate / 100).toFixed(2)}/hour
Target margin for this quote: ${rates.marginPercent}%
Known materials:
${rates.materials.map((m) => `- ${m.name}: $${(m.unitCost / 100).toFixed(2)} per ${m.unit}`).join("\n") || "(none on file — estimate reasonable materials and costs)"}

Respond with ONLY valid JSON matching this exact shape, no prose, no markdown fences:
{
  "lineItems": [
    { "type": "labor" | "material" | "markup", "description": string, "quantityX100": integer, "unitCostCents": integer }
  ]
}

Rules:
- quantityX100 is the quantity multiplied by 100 as an integer (2.5 hours -> 250, 1 unit -> 100).
- unitCostCents is the per-unit cost in integer cents.
- Include one "markup" line item representing the target margin applied to the labor+material subtotal.
- Use the known materials' costs when the job plausibly needs them; otherwise use a reasonable estimate and say so in the description.`;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user?.business?.pricingProfile) {
    return NextResponse.json({ error: "Complete your business setup first." }, { status: 400 });
  }

  const body = await request.json();
  const jobDescription = String(body.jobDescription || "").trim();
  const clientName = body.clientName ? String(body.clientName) : null;
  const clientContact = body.clientContact ? String(body.clientContact) : null;

  if (!jobDescription) {
    return NextResponse.json({ error: "Job description is required." }, { status: 400 });
  }

  const overridesSchema = z.object({
    laborRateDollars: z.number().positive().optional(),
    marginPercent: z.number().min(0).max(100).optional(),
  });
  const overrides = overridesSchema.parse({
    laborRateDollars: body.laborRateDollars != null ? Number(body.laborRateDollars) : undefined,
    marginPercent: body.marginPercent != null ? Number(body.marginPercent) : undefined,
  });

  const pricingProfile = await prisma.pricingProfile.findUniqueOrThrow({
    where: { businessId: user.business.id },
    include: { materials: true },
  });

  // Per-quote override, falling back to the business's default pricing profile —
  // never mutates PricingProfile itself, so account-wide defaults are untouched.
  const laborRate =
    overrides.laborRateDollars != null
      ? Math.round(overrides.laborRateDollars * 100)
      : pricingProfile.defaultLaborRate;
  const marginPercent = overrides.marginPercent ?? pricingProfile.targetMarginPercent;

  let lineItems: z.infer<typeof lineItemSchema>[] = [];

  try {
    const anthropic = getAnthropic();
    const message = await anthropic.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 2000,
      system: buildSystemPrompt({ laborRate, marginPercent, materials: pricingProfile.materials }),
      messages: [{ role: "user", content: jobDescription }],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    const parsed = quoteResponseSchema.parse(JSON.parse(textBlock?.text ?? "{}"));
    lineItems = parsed.lineItems;
  } catch (err) {
    // AI/parsing failure: fall back to a blank draft rather than blocking the user.
    console.error("Quote generation failed, falling back to blank draft:", err);
    lineItems = [];
  }

  const computed = lineItems.map((li) => ({
    ...li,
    total: Math.round((li.quantityX100 * li.unitCostCents) / 100),
  }));
  const subtotal = computed.reduce((sum, li) => sum + li.total, 0);

  const quote = await prisma.quote.create({
    data: {
      businessId: user.business.id,
      clientName,
      clientContact,
      jobDescription,
      subtotal,
      marginPercent,
      laborRate,
      total: subtotal,
      lineItems: {
        create: computed.map((li) => ({
          type: li.type,
          description: li.description,
          quantity: li.quantityX100,
          unitCost: li.unitCostCents,
          total: li.total,
        })),
      },
    },
  });

  return NextResponse.json({ id: quote.id, fallback: lineItems.length === 0 });
}
