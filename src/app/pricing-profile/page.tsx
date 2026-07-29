import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function updateProfile(formData: FormData) {
  "use server";

  const user = await getCurrentUser();
  if (!user?.business?.pricingProfile) redirect("/onboarding");

  const laborRateDollars = Number(formData.get("laborRate") || 0);
  const targetMarginPercent = Number(formData.get("targetMargin") || 0);

  await prisma.pricingProfile.update({
    where: { businessId: user.business.id },
    data: {
      defaultLaborRate: Math.round(laborRateDollars * 100),
      targetMarginPercent: Math.round(targetMarginPercent),
    },
  });

  revalidatePath("/pricing-profile");
}

async function addMaterial(formData: FormData) {
  "use server";

  const user = await getCurrentUser();
  if (!user?.business?.pricingProfile) redirect("/onboarding");

  const name = String(formData.get("name") || "").trim();
  const unit = String(formData.get("unit") || "").trim();
  const unitCostDollars = Number(formData.get("unitCost") || 0);

  if (!name || !unit || unitCostDollars <= 0) return;

  await prisma.materialCost.create({
    data: {
      pricingProfileId: user.business.pricingProfile.id,
      name,
      unit,
      unitCost: Math.round(unitCostDollars * 100),
    },
  });

  revalidatePath("/pricing-profile");
}

async function deleteMaterial(formData: FormData) {
  "use server";

  const user = await getCurrentUser();
  if (!user?.business) redirect("/onboarding");

  const id = String(formData.get("id"));
  await prisma.materialCost.delete({
    where: { id, pricingProfileId: user.business.pricingProfile?.id },
  });

  revalidatePath("/pricing-profile");
}

export default async function PricingProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.business) redirect("/onboarding");

  const profile = user.business.pricingProfile!;
  const materials = await prisma.materialCost.findMany({
    where: { pricingProfileId: profile.id },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">Pricing profile</h1>

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-medium">Labor & margin</h2>
        <form action={updateProfile} className="flex flex-wrap items-end gap-3">
          <label className="text-sm text-gray-600">
            Default labor rate ($/hour)
            <input
              name="laborRate"
              type="number"
              step="0.01"
              min="1"
              defaultValue={(profile.defaultLaborRate / 100).toFixed(2)}
              className="mt-1 block rounded border px-3 py-2"
            />
          </label>
          <label className="text-sm text-gray-600">
            Target margin (%)
            <input
              name="targetMargin"
              type="number"
              min="0"
              max="100"
              defaultValue={profile.targetMarginPercent}
              className="mt-1 block rounded border px-3 py-2"
            />
          </label>
          <button type="submit" className="rounded bg-black px-3 py-2 text-white">
            Save
          </button>
        </form>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Materials</h2>
        <ul className="mb-4 flex flex-col gap-2">
          {materials.map((m) => (
            <li
              key={m.id}
              className="flex items-center justify-between rounded border px-3 py-2 text-sm"
            >
              <span>
                {m.name} — ${(m.unitCost / 100).toFixed(2)} / {m.unit}
              </span>
              <form action={deleteMaterial}>
                <input type="hidden" name="id" value={m.id} />
                <button type="submit" className="text-red-600 underline">
                  Remove
                </button>
              </form>
            </li>
          ))}
          {materials.length === 0 && (
            <li className="text-sm text-gray-500">No materials yet — add your first below.</li>
          )}
        </ul>

        <form action={addMaterial} className="flex flex-wrap items-end gap-3">
          <input name="name" required placeholder="Material name" className="rounded border px-3 py-2" />
          <input name="unit" required placeholder="Unit (e.g. sq ft)" className="w-32 rounded border px-3 py-2" />
          <input
            name="unitCost"
            type="number"
            required
            step="0.01"
            min="0.01"
            placeholder="Cost ($)"
            className="w-28 rounded border px-3 py-2"
          />
          <button type="submit" className="rounded border px-3 py-2">
            Add material
          </button>
        </form>
      </section>
    </div>
  );
}
