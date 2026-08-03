"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewQuoteForm({
  defaultLaborRate,
  defaultMarginPercent,
}: {
  defaultLaborRate: number; // cents/hour
  defaultMarginPercent: number;
}) {
  const router = useRouter();
  const [clientName, setClientName] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [laborRate, setLaborRate] = useState((defaultLaborRate / 100).toFixed(2));
  const [marginPercent, setMarginPercent] = useState(String(defaultMarginPercent));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/quotes/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientName,
        clientContact,
        jobDescription,
        laborRateDollars: Number(laborRate),
        marginPercent: Number(marginPercent),
      }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Something went wrong.");
      return;
    }

    router.push(`/quotes/${data.id}`);
  }

  return (
    <form onSubmit={handleSubmit} className="card flex flex-col gap-3">
      <input
        placeholder="Client name (optional)"
        value={clientName}
        onChange={(e) => setClientName(e.target.value)}
        className="field"
      />
      <input
        placeholder="Client contact (optional)"
        value={clientContact}
        onChange={(e) => setClientContact(e.target.value)}
        className="field"
      />

      <div className="grid grid-cols-2 gap-3">
        <label className="field-label">
          Labor rate ($/hour)
          <input
            type="number"
            required
            min="1"
            step="0.01"
            value={laborRate}
            onChange={(e) => setLaborRate(e.target.value)}
            className="field mt-1"
          />
        </label>
        <label className="field-label">
          Target margin (%)
          <input
            type="number"
            required
            min="0"
            max="100"
            value={marginPercent}
            onChange={(e) => setMarginPercent(e.target.value)}
            className="field mt-1"
          />
        </label>
      </div>
      <p className="text-xs" style={{ color: "var(--subtle-foreground)" }}>
        Pre-filled from your pricing profile defaults — change either just for this quote without
        affecting your account-wide settings.
      </p>

      <textarea
        required
        rows={6}
        placeholder="e.g. Replace 3 kitchen cabinet doors and install new hardware, customer supplying paint..."
        value={jobDescription}
        onChange={(e) => setJobDescription(e.target.value)}
        className="field"
      />
      {error && <p className="text-sm" style={{ color: "var(--status-critical)" }}>{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary">
        {loading ? "Generating quote..." : "Generate quote"}
      </button>
    </form>
  );
}
