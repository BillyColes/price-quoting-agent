"use client";

import { useState } from "react";
import Link from "next/link";
import type { Quote, QuoteLineItem, QuoteStatus, LineItemType } from "@prisma/client";

type EditableLineItem = {
  id?: string;
  type: LineItemType;
  description: string;
  quantityX100: number;
  unitCostCents: number;
};

function toEditable(items: QuoteLineItem[]): EditableLineItem[] {
  return items.map((li) => ({
    id: li.id,
    type: li.type,
    description: li.description,
    quantityX100: li.quantity,
    unitCostCents: li.unitCost,
  }));
}

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default function QuoteEditor({ quote }: { quote: Quote & { lineItems: QuoteLineItem[] } }) {
  const [lineItems, setLineItems] = useState<EditableLineItem[]>(toEditable(quote.lineItems));
  const [status, setStatus] = useState<QuoteStatus>(quote.status);
  const [clientName, setClientName] = useState(quote.clientName ?? "");
  const [clientContact, setClientContact] = useState(quote.clientContact ?? "");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const subtotal = lineItems.reduce(
    (sum, li) => sum + Math.round((li.quantityX100 * li.unitCostCents) / 100),
    0
  );

  function updateItem(index: number, patch: Partial<EditableLineItem>) {
    setLineItems((items) => items.map((li, i) => (i === index ? { ...li, ...patch } : li)));
  }

  function removeItem(index: number) {
    setLineItems((items) => items.filter((_, i) => i !== index));
  }

  function addItem() {
    setLineItems((items) => [
      ...items,
      { type: "labor", description: "", quantityX100: 100, unitCostCents: 0 },
    ]);
  }

  async function save(nextStatus?: QuoteStatus) {
    setSaving(true);
    const res = await fetch(`/api/quotes/${quote.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientName: clientName || null,
        clientContact: clientContact || null,
        status: nextStatus ?? status,
        lineItems,
      }),
    });
    setSaving(false);
    if (res.ok) {
      if (nextStatus) setStatus(nextStatus);
      setSavedAt(new Date().toLocaleTimeString());
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Quote editor</h1>
        <span className="rounded bg-gray-100 px-2 py-1 text-xs uppercase tracking-wide">
          {status}
        </span>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3">
        <input
          placeholder="Client name"
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          className="rounded border px-3 py-2"
        />
        <input
          placeholder="Client contact"
          value={clientContact}
          onChange={(e) => setClientContact(e.target.value)}
          className="rounded border px-3 py-2"
        />
      </div>

      <p className="mb-3 text-sm text-gray-600">Job description: {quote.jobDescription}</p>

      <table className="mb-4 w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="py-2">Type</th>
            <th>Description</th>
            <th>Qty</th>
            <th>Unit cost</th>
            <th>Total</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {lineItems.map((li, i) => (
            <tr key={li.id ?? `new-${i}`} className="border-b">
              <td className="py-2 pr-2">
                <select
                  value={li.type}
                  onChange={(e) => updateItem(i, { type: e.target.value as LineItemType })}
                  className="rounded border px-2 py-1"
                >
                  <option value="labor">Labor</option>
                  <option value="material">Material</option>
                  <option value="markup">Markup</option>
                </select>
              </td>
              <td className="pr-2">
                <input
                  value={li.description}
                  onChange={(e) => updateItem(i, { description: e.target.value })}
                  className="w-full rounded border px-2 py-1"
                />
              </td>
              <td className="w-20 pr-2">
                <input
                  type="number"
                  step="0.01"
                  value={li.quantityX100 / 100}
                  onChange={(e) =>
                    updateItem(i, { quantityX100: Math.round(Number(e.target.value) * 100) })
                  }
                  className="w-full rounded border px-2 py-1"
                />
              </td>
              <td className="w-24 pr-2">
                <input
                  type="number"
                  step="0.01"
                  value={li.unitCostCents / 100}
                  onChange={(e) =>
                    updateItem(i, { unitCostCents: Math.round(Number(e.target.value) * 100) })
                  }
                  className="w-full rounded border px-2 py-1"
                />
              </td>
              <td className="w-24 pr-2 text-right">
                {money(Math.round((li.quantityX100 * li.unitCostCents) / 100))}
              </td>
              <td>
                <button onClick={() => removeItem(i)} className="text-red-600 underline">
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <button onClick={addItem} className="mb-6 rounded border px-3 py-1 text-sm">
        + Add line item
      </button>

      <div className="mb-8 flex justify-end text-lg font-semibold">Total: {money(subtotal)}</div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => save()}
          disabled={saving}
          className="rounded border px-3 py-2 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save draft"}
        </button>
        <button
          onClick={() => save("sent")}
          disabled={saving}
          className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
        >
          Mark as sent
        </button>
        <button onClick={() => save("won")} disabled={saving} className="rounded border px-3 py-2">
          Mark won
        </button>
        <button onClick={() => save("lost")} disabled={saving} className="rounded border px-3 py-2">
          Mark lost
        </button>
        <Link href={`/q/${quote.id}`} target="_blank" className="ml-auto text-sm underline">
          View shareable quote →
        </Link>
        {savedAt && <span className="text-xs text-gray-500">Saved {savedAt}</span>}
      </div>
    </div>
  );
}
