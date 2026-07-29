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
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-2 text-2xl font-semibold">New quote</h1>
      <p className="mb-6 text-sm text-gray-600">
        Describe the job in your own words. The AI drafts a line-item quote from your pricing
        profile — you'll be able to edit everything before it's sent.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          placeholder="Client name (optional)"
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          className="rounded border px-3 py-2"
        />
        <input
          placeholder="Client contact (optional)"
          value={clientContact}
          onChange={(e) => setClientContact(e.target.value)}
          className="rounded border px-3 py-2"
        />
        <textarea
          required
          rows={6}
          placeholder="e.g. Replace 3 kitchen cabinet doors and install new hardware, customer supplying paint..."
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          className="rounded border px-3 py-2"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Generating quote..." : "Generate quote"}
        </button>
      </form>
    </div>
  );
}
