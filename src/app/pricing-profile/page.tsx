import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2MB — a logo has no business being bigger than this

async function updateBusinessProfile(formData: FormData) {
  "use server";

  const user = await getCurrentUser();
  if (!user?.business) redirect("/onboarding");

  const name = String(formData.get("name") || "").trim();
  const contactInfo = String(formData.get("contactInfo") || "").trim();
  if (!name) return;

  const data: { name: string; contactInfo: string | null; logoUrl?: string } = {
    name,
    contactInfo: contactInfo || null,
  };

  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    if (logo.size > MAX_LOGO_BYTES || !logo.type.startsWith("image/")) {
      // Silently skip an invalid upload rather than blocking the rest of the save —
      // matches how AI/other soft failures are handled elsewhere in this app.
    } else {
      const bytes = Buffer.from(await logo.arrayBuffer());
      data.logoUrl = `data:${logo.type};base64,${bytes.toString("base64")}`;
    }
  }

  await prisma.business.update({ where: { id: user.business.id }, data });

  revalidatePath("/pricing-profile");
}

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
        <h2 className="mb-4 text-lg font-medium">Business profile</h2>
        <form action={updateBusinessProfile} className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            {user.business.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- data: URLs aren't supported by next/image
              <img
                src={user.business.logoUrl}
                alt={`${user.business.name} logo`}
                className="h-16 w-16 rounded-lg border object-contain p-1"
                style={{ borderColor: "var(--border)" }}
              />
            ) : (
              <div
                className="flex h-16 w-16 items-center justify-center rounded-lg border text-xs"
                style={{ borderColor: "var(--border)", color: "var(--subtle-foreground)" }}
              >
                No logo
              </div>
            )}
            <label className="field-label flex-1">
              Logo
              <input type="file" name="logo" accept="image/*" className="field mt-1 py-1.5" />
              <span className="mt-1 block text-xs" style={{ color: "var(--subtle-foreground)" }}>
                PNG or JPG, up to 2MB. Shown on your quotes.
              </span>
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="field-label flex-1">
              Business name
              <input
                name="name"
                required
                defaultValue={user.business.name}
                className="field mt-1"
              />
            </label>
            <label className="field-label flex-1">
              Contact info
              <input
                name="contactInfo"
                defaultValue={user.business.contactInfo ?? ""}
                placeholder="Phone / email for quotes"
                className="field mt-1"
              />
            </label>
          </div>
          <button type="submit" className="btn-primary self-start">
            Save business profile
          </button>
        </form>
      </section>

      <section className="card mb-6">
        <h2 className="text-lg font-medium">Labor & margin</h2>
        <p className="mb-4 text-sm" style={{ color: "var(--muted-foreground)" }}>
          These are the defaults pre-filled when you start a new quote — you can override either
          one per quote from the New Quote page without changing these account-wide settings.
        </p>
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
