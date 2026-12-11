import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./packages/db/src/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://lifecost:lifecost_dev_only@localhost:5432/lifecost",
  },
  strict: true,
  verbose: true,
});
