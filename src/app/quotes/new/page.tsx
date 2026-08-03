"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewQuotePage() {
  const router = useRouter();
  const [clientName, setClientName] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/quotes/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientName, clientContact, jobDescription }),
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
    <div className="page-md">
      <h1 className="mb-2 text-2xl font-semibold">New quote</h1>
      <p className="mb-6 text-sm" style={{ color: "var(--muted-foreground)" }}>
        Describe the job in your own words. The AI drafts a line-item quote from your pricing
        profile — you'll be able to edit everything before it's sent.
      </p>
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
    </div>
  );
}
