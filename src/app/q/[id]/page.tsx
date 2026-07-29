import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function PublicQuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quote = await prisma.quote.findUnique({
    where: { id },
    include: { lineItems: { orderBy: { createdAt: "asc" } }, business: true },
  });

  if (!quote) notFound();

  return (
    <div className="mx-auto max-w-2xl px-6 py-10 print:py-0">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">{quote.business.name}</h1>
          {quote.business.contactInfo && (
            <p className="text-sm text-gray-600">{quote.business.contactInfo}</p>
          )}
        </div>
        <button className="print:hidden rounded border px-3 py-1 text-sm" data-print-trigger>
          Print / Save as PDF
        </button>
      </div>

      {quote.clientName && <p className="mb-1 text-sm">Prepared for: {quote.clientName}</p>}
      <p className="mb-6 text-sm text-gray-600">{quote.jobDescription}</p>

      <table className="mb-6 w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="py-2">Description</th>
            <th>Qty</th>
            <th>Unit cost</th>
            <th className="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {quote.lineItems.map((li) => (
            <tr key={li.id} className="border-b">
              <td className="py-2">{li.description}</td>
              <td>{(li.quantity / 100).toFixed(2)}</td>
              <td>{money(li.unitCost)}</td>
              <td className="text-right">{money(li.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-end text-lg font-semibold">Total: {money(quote.total)}</div>

      <PrintButtonScript />
    </div>
  );
}

// Tiny inline script so this stays a server component (no need for a client bundle
// just to trigger window.print()).
function PrintButtonScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `document.querySelector('[data-print-trigger]')?.addEventListener('click', () => window.print());`,
      }}
    />
  );
}
