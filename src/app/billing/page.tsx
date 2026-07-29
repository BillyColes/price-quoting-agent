import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import BillingActions from "./billing-actions";

export default async function BillingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.business) redirect("/onboarding");

  const currentTier = user.business.subscriptionTier;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-2 text-2xl font-semibold">Billing</h1>
      <p className="mb-6 text-sm text-gray-600">
        Current plan: <span className="font-medium capitalize">{currentTier}</span>
      </p>
      <BillingActions currentTier={currentTier} />
    </div>
  );
}
