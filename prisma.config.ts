import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Migrations/introspection use the direct (non-pooled) connection; the app's
// PrismaClient uses the pooled DATABASE_URL via a driver adapter (see src/lib/prisma.ts).
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DIRECT_URL"),
  },
});
