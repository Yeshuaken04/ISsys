import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

/**
 * Postgres client (Supabase). When DATABASE_URL is unset the app runs in
 * in-memory demo mode — `db` is null and the data layer falls back to the
 * deterministic seed store.
 */
export const isDbEnabled = Boolean(databaseUrl);

const globalForDb = globalThis as typeof globalThis & {
  __isSystemPgPool?: Pool;
};

export const pool: Pool | null =
  globalForDb.__isSystemPgPool ??
  (databaseUrl
    ? new Pool({
        connectionString: databaseUrl,
        // Supabase pooler-friendly settings
        max: 3,
        idleTimeoutMillis: 10_000,
        connectionTimeoutMillis: 10_000,
      })
    : null);

if (pool && process.env.NODE_ENV !== "production") {
  globalForDb.__isSystemPgPool = pool;
}

export const db: NodePgDatabase<typeof schema> | null = pool
  ? drizzle(pool, { schema })
  : null;

export { schema };
