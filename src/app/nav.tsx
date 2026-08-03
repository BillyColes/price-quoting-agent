import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { createClient } from "@/lib/supabase/server";

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function Nav() {
  const user = await getCurrentUser();

  return (
    <header className="border-b" style={{ borderColor: "var(--border)" }}>
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md text-sm font-bold text-white"
            style={{ background: "var(--accent)" }}
          >
            Q
          </span>
          Quoting Assistant
        </Link>
        {user && (
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/quotes" className="hover:underline">
              Quotes
            </Link>
            <Link href="/pricing-profile" className="hover:underline">
              Pricing profile
            </Link>
            <Link href="/billing" className="hover:underline">
              Billing
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="hover:underline"
                style={{ color: "var(--muted-foreground)" }}
              >
                Log out
              </button>
            </form>
          </nav>
        )}
      </div>
    </header>
  );
}
