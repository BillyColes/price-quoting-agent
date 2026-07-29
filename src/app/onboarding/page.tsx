import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

async function createBusiness(formData: FormData) {
  "use server";

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const name = String(formData.get("name") || "").trim();
  const contactInfo = String(formData.get("contactInfo") || "").trim();
  const laborRateDollars = Number(formData.get("laborRate") || 0);
  const targetMarginPercent = Number(formData.get("targetMargin") || 0);

  if (!name || laborRateDollars <= 0) {
    throw new Error("Business name and a labor rate greater than 0 are required.");
  }

  const business = await prisma.business.create({
    data: {
      name,
      contactInfo: contactInfo || null,
      pricingProfile: {
        create: {
          defaultLaborRate: Math.round(laborRateDollars * 100),
          targetMarginPercent: Math.round(targetMarginPercent),
        },
      },
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { businessId: business.id },
  });

  redirect("/pricing-profile");
}

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.business) redirect("/");

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4">
      <h1 className="text-2xl font-semibold">Set up your business</h1>
      <p className="text-sm text-gray-600">
        This grounds every quote the AI generates — you can edit it any time.
      </p>
      <form action={createBusiness} className="flex flex-col gap-3">
        <input
          name="name"
          required
          placeholder="Business name"
          className="rounded border px-3 py-2"
        />
        <input
          name="contactInfo"
          placeholder="Contact info (phone / email for quotes)"
          className="rounded border px-3 py-2"
        />
        <label className="text-sm text-gray-600">
          Default labor rate ($/hour)
          <input
            name="laborRate"
            type="number"
            required
            min="1"
            step="0.01"
            placeholder="75"
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>
        <label className="text-sm text-gray-600">
          Target margin (%)
          <input
            name="targetMargin"
            type="number"
            required
            min="0"
            max="100"
            placeholder="25"
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>
        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Continue
        </button>
      </form>
    </div>
  );
}
