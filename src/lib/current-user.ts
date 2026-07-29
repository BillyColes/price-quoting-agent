import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

// Keeps our Prisma `User` row in sync with the Supabase auth user.
// Supabase owns credentials; Prisma/Postgres owns app data, keyed by the same id.
export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) return null;

  const user = await prisma.user.upsert({
    where: { id: authUser.id },
    update: { email: authUser.email! },
    create: { id: authUser.id, email: authUser.email! },
    include: { business: { include: { pricingProfile: true } } },
  });

  return user;
}
