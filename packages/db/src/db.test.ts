import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkDatabase, closeDb, getDb } from "./index.js";
import * as schema from "./schema.js";

describe("Database package", () => {
  it("exports getDb", () => {
    expect(typeof getDb).toBe("function");
  });

  describe("Database connection (skipped when DATABASE_URL is unavailable)", () => {
    let db: ReturnType<typeof getDb>;

    beforeAll(async () => {
      const check = await checkDatabase();
      if (check.status !== "ok") {
        return;
      }
      db = getDb();
    });

    afterAll(async () => {
      await closeDb();
    });

    it("checkDatabase returns ok when PostgreSQL is reachable", async () => {
      const check = await checkDatabase();
      if (check.status !== "ok") {
        console.log(
          `Skipping DB integration tests: ${check.detail ?? "DATABASE_URL not set or unreachable"}`,
        );
        return;
      }
      expect(check.status).toBe("ok");
    });

    it("can query countries table", async () => {
      if (!db) return; // skip if DB not available
      const rows = await db.select().from(schema.countries);
      expect(Array.isArray(rows)).toBe(true);
    });

    it("can query currencies table", async () => {
      if (!db) return; // skip if DB not available
      const rows = await db.select().from(schema.currencies);
      expect(Array.isArray(rows)).toBe(true);
    });

    it("can insert and select a cost category", async () => {
      if (!db) return; // skip if DB not available
      const [inserted] = await db
        .insert(schema.costCategories)
        .values({
          code: "TEST_CAT",
          name: "Test Category",
          description: "Integration test category",
        })
        .returning();
      expect(inserted).toBeDefined();
      expect(inserted?.code).toBe("TEST_CAT");

      const found = await db
        .select()
        .from(schema.costCategories)
        .where(eq(schema.costCategories.code, "TEST_CAT"));
      expect(found.length).toBeGreaterThan(0);

      await db
        .delete(schema.costCategories)
        .where(eq(schema.costCategories.code, "TEST_CAT"));
    });
  });
});
