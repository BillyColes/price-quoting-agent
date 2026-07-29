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
    <header className="border-b">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-semibold">
          Quoting Assistant
        </Link>
        {user && (
          <nav className="flex items-center gap-4 text-sm">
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
              <button type="submit" className="text-gray-500 hover:underline">
                Log out
              </button>
            </form>
          </nav>
        )}
      </div>
    </header>
  );
}
