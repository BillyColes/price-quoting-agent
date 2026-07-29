import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import QuoteEditor from "./quote-editor";

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.business) redirect("/onboarding");

  const quote = await prisma.quote.findUnique({
    where: { id },
    include: { lineItems: { orderBy: { createdAt: "asc" } } },
  });

  if (!quote || quote.businessId !== user.business.id) notFound();

  return <QuoteEditor quote={quote} />;
}
