import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function QuotesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.business) redirect("/onboarding");

  const quotes = await prisma.quote.findMany({
    where: { businessId: user.business.id },
    orderBy: { createdAt: "desc" },
  });

  const wonQuotes = quotes.filter((q) => q.status === "won");
  const avgMargin =
    wonQuotes.length > 0
      ? Math.round(wonQuotes.reduce((sum, q) => sum + q.marginPercent, 0) / wonQuotes.length)
      : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Quotes</h1>
        <Link href="/quotes/new" className="rounded bg-black px-3 py-2 text-sm text-white">
          + New quote
        </Link>
      </div>

      {avgMargin !== null && (
        <p className="mb-6 text-sm text-gray-600">
          Average margin on won quotes: <span className="font-medium">{avgMargin}%</span>
        </p>
      )}

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="py-2">Client</th>
            <th>Status</th>
            <th>Margin</th>
            <th className="text-right">Total</th>
            <th className="text-right">Created</th>
          </tr>
        </thead>
        <tbody>
          {quotes.map((q) => (
            <tr key={q.id} className="border-b">
              <td className="py-2">
                <Link href={`/quotes/${q.id}`} className="underline">
                  {q.clientName || "(no client name)"}
                </Link>
              </td>
              <td className="capitalize">{q.status}</td>
              <td>{q.marginPercent}%</td>
              <td className="text-right">{money(q.total)}</td>
              <td className="text-right text-gray-500">
                {q.createdAt.toLocaleDateString()}
              </td>
            </tr>
          ))}
          {quotes.length === 0 && (
            <tr>
              <td colSpan={5} className="py-6 text-center text-gray-500">
                No quotes yet — create your first one.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
