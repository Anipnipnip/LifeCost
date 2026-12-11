import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";

export * from "./schema.js";

export type Database = NodePgDatabase<typeof schema>;

let pool: Pool | undefined;
let db: Database | undefined;

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and start PostgreSQL with `docker compose up -d`.",
    );
  }
  return url;
}

export function createPool(connectionString = getDatabaseUrl()): Pool {
  return new Pool({ connectionString, max: 10 });
}

/**
 * Lazily created singleton pool so request handlers can share connections.
 */
export function getDb(): Database {
  if (!db) {
    pool = createPool();
    db = drizzle(pool, { schema });
  }
  return db;
}

export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = undefined;
    db = undefined;
  }
}

export async function checkDatabase(): Promise<{
  status: "ok" | "unavailable";
  detail?: string;
}> {
  try {
    if (!pool) {
      pool = createPool();
    }
    const activePool = pool;
    await activePool.query("select 1");
    return { status: "ok" };
  } catch (error) {
    return {
      status: "unavailable",
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

export { schema };
