import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const lineItemSchema = z.object({
  id: z.string().optional(), // omitted for new line items
  type: z.enum(["labor", "material", "markup"]),
  description: z.string().min(1),
  quantityX100: z.number().int().min(1),
  unitCostCents: z.number().int().min(0),
});

const updateSchema = z.object({
  clientName: z.string().nullable().optional(),
  clientContact: z.string().nullable().optional(),
  status: z.enum(["draft", "sent", "won", "lost"]).optional(),
  lineItems: z.array(lineItemSchema).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user?.business) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const existing = await prisma.quote.findUnique({ where: { id } });
  if (!existing || existing.businessId !== user.business.id) {
    return NextResponse.json({ error: "Quote not found." }, { status: 404 });
  }

  const body = updateSchema.parse(await request.json());

  const quote = await prisma.$transaction(async (tx) => {
    if (body.lineItems) {
      const computed = body.lineItems.map((li) => ({
        ...li,
        total: Math.round((li.quantityX100 * li.unitCostCents) / 100),
      }));
      const subtotal = computed.reduce((sum, li) => sum + li.total, 0);

      await tx.quoteLineItem.deleteMany({ where: { quoteId: id } });
      await tx.quoteLineItem.createMany({
        data: computed.map((li) => ({
          quoteId: id,
          type: li.type,
          description: li.description,
          quantity: li.quantityX100,
          unitCost: li.unitCostCents,
          total: li.total,
        })),
      });

      await tx.quote.update({
        where: { id },
        data: { subtotal, total: subtotal },
      });
    }

    return tx.quote.update({
      where: { id },
      data: {
        clientName: body.clientName,
        clientContact: body.clientContact,
        status: body.status,
      },
      include: { lineItems: true },
    });
  });

  return NextResponse.json(quote);
}
