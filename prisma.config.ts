import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // `prisma migrate reset` (npm run db:reset) re-seeds the demo afterwards.
    seed: "tsx prisma/seed.mts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
