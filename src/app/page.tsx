import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";

const FEATURES = [
  {
    title: "Describe the job",
    body: "Type up the scope in plain language, no forms to wrestle with.",
  },
  {
    title: "Get a grounded draft",
    body: "Claude drafts labor, materials, and markup from your own pricing profile.",
  },
  {
    title: "Edit, then send",
    body: "Adjust any line before it goes out — nothing sends automatically.",
  },
];

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex flex-col items-center">
        <div className="page-md flex min-h-[70vh] flex-col items-center justify-center gap-6 text-center">
          <span
            className="badge"
            style={{ background: "color-mix(in oklab, var(--accent) 14%, transparent)", color: "var(--accent)" }}
          >
            AI-powered quoting
          </span>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Quotes in minutes, not hours
          </h1>
          <p className="max-w-md text-lg" style={{ color: "var(--muted-foreground)" }}>
            Turn a job description and your pricing rules into an accurate, editable quote.
          </p>
          <div className="flex gap-3">
            <Link href="/signup" className="btn-primary">
              Sign up free
            </Link>
            <Link href="/login" className="btn-secondary">
              Log in
            </Link>
          </div>
        </div>

        <div className="page-lg grid gap-6 pb-20 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card">
              <h2 className="mb-1 font-medium">{f.title}</h2>
              <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>
                {f.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!user.business) redirect("/onboarding");
  redirect("/quotes");
}
