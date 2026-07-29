import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto flex min-h-[80vh] max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-3xl font-semibold">Quotes in minutes, not hours</h1>
        <p className="text-gray-600">
          Turn a job description and your pricing rules into an accurate, editable quote.
        </p>
        <div className="flex gap-3">
          <Link href="/signup" className="rounded bg-black px-4 py-2 text-white">
            Sign up
          </Link>
          <Link href="/login" className="rounded border px-4 py-2">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  if (!user.business) redirect("/onboarding");
  redirect("/quotes");
}
