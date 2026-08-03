import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import NewQuoteForm from "./new-quote-form";

export default async function NewQuotePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.business?.pricingProfile) redirect("/onboarding");

  const profile = user.business.pricingProfile;

  return (
    <div className="page-md">
      <h1 className="mb-2 text-2xl font-semibold">New quote</h1>
      <p className="mb-6 text-sm" style={{ color: "var(--muted-foreground)" }}>
        Describe the job in your own words. The AI drafts a line-item quote from your pricing
        profile — you'll be able to edit everything before it's sent.
      </p>
      <NewQuoteForm
        defaultLaborRate={profile.defaultLaborRate}
        defaultMarginPercent={profile.targetMarginPercent}
      />
    </div>
  );
}
