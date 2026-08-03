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
    <div className="page-md">
      <h1 className="mb-6 text-2xl font-semibold">Pricing profile</h1>

      <section className="card mb-6">
        <h2 className="mb-4 text-lg font-medium">Labor & margin</h2>
        <form action={updateProfile} className="flex flex-wrap items-end gap-3">
          <label className="field-label">
            Default labor rate ($/hour)
            <input
              name="laborRate"
              type="number"
              step="0.01"
              min="1"
              defaultValue={(profile.defaultLaborRate / 100).toFixed(2)}
              className="field mt-1"
            />
          </label>
          <label className="field-label">
            Target margin (%)
            <input
              name="targetMargin"
              type="number"
              min="0"
              max="100"
              defaultValue={profile.targetMarginPercent}
              className="field mt-1"
            />
          </label>
          <button type="submit" className="btn-primary">
            Save
          </button>
        </form>
      </section>

      <section className="card">
        <h2 className="mb-4 text-lg font-medium">Materials</h2>
        <ul className="mb-4 flex flex-col gap-2">
          {materials.map((m) => (
            <li
              key={m.id}
              className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border)" }}
            >
              <span>
                {m.name} — ${(m.unitCost / 100).toFixed(2)} / {m.unit}
              </span>
              <form action={deleteMaterial}>
                <input type="hidden" name="id" value={m.id} />
                <button type="submit" className="btn-danger-text">
                  Remove
                </button>
              </form>
            </li>
          ))}
          {materials.length === 0 && (
            <li className="text-sm" style={{ color: "var(--subtle-foreground)" }}>
              No materials yet — add your first below.
            </li>
          )}
        </ul>

        <form action={addMaterial} className="flex flex-wrap items-end gap-3">
          <input name="name" required placeholder="Material name" className="field flex-1" />
          <input name="unit" required placeholder="Unit (e.g. sq ft)" className="field w-32" />
          <input
            name="unitCost"
            type="number"
            required
            step="0.01"
            min="0.01"
            placeholder="Cost ($)"
            className="field w-28"
          />
          <button type="submit" className="btn-secondary">
            Add material
          </button>
        </form>
      </section>
    </div>
  );
}
