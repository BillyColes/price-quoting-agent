import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import type { QuoteStatus } from "@prisma/client";
import StatusChart from "./status-chart";

const money = (cents: number) => `$${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function QuotesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.business) redirect("/onboarding");

  const quotes = await prisma.quote.findMany({
    where: { businessId: user.business.id },
    orderBy: { createdAt: "desc" },
  });

  const counts: Record<QuoteStatus, number> = { draft: 0, sent: 0, won: 0, lost: 0 };
  for (const q of quotes) counts[q.status]++;

  const wonQuotes = quotes.filter((q) => q.status === "won");
  const decidedCount = counts.won + counts.lost;
  const winRate = decidedCount > 0 ? Math.round((counts.won / decidedCount) * 100) : null;
  const avgMargin =
    wonQuotes.length > 0
      ? Math.round(wonQuotes.reduce((sum, q) => sum + q.marginPercent, 0) / wonQuotes.length)
      : null;
  const wonValue = wonQuotes.reduce((sum, q) => sum + q.total, 0);

  return (
    <div className="page-lg">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Quotes</h1>
        <Link href="/quotes/new" className="btn-primary">
          + New quote
        </Link>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="stat-tile">
          <span className="stat-tile-label">Total quotes</span>
          <span className="stat-tile-value">{quotes.length}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile-label">Win rate</span>
          <span className="stat-tile-value">{winRate !== null ? `${winRate}%` : "—"}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile-label">Avg margin (won)</span>
          <span className="stat-tile-value">{avgMargin !== null ? `${avgMargin}%` : "—"}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile-label">Won value</span>
          <span className="stat-tile-value">{money(wonValue)}</span>
        </div>
      </div>

      <div className="card mb-8">
        <h2 className="mb-4 text-sm font-medium" style={{ color: "var(--muted-foreground)" }}>
          Quotes by status
        </h2>
        <StatusChart counts={counts} />
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr
              className="border-b text-left"
              style={{ borderColor: "var(--border)", color: "var(--subtle-foreground)" }}
            >
              <th className="py-2 font-normal">Client</th>
              <th className="font-normal">Status</th>
              <th className="font-normal">Margin</th>
              <th className="text-right font-normal">Total</th>
              <th className="text-right font-normal">Created</th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((q) => (
              <tr key={q.id} className="border-b" style={{ borderColor: "var(--border)" }}>
                <td className="py-2">
                  <Link href={`/quotes/${q.id}`} className="underline" style={{ color: "var(--accent)" }}>
                    {q.clientName || "(no client name)"}
                  </Link>
                </td>
                <td>
                  <span className={`badge badge-${q.status}`}>{q.status}</span>
                </td>
                <td>{q.marginPercent}%</td>
                <td className="text-right">{money(q.total)}</td>
                <td className="text-right" style={{ color: "var(--subtle-foreground)" }}>
                  {q.createdAt.toLocaleDateString()}
                </td>
              </tr>
            ))}
            {quotes.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center" style={{ color: "var(--subtle-foreground)" }}>
                  No quotes yet — create your first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
