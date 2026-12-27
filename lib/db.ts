import "server-only";
import { Pool, type QueryResultRow } from "pg";

const globalForDb = globalThis as unknown as { pool?: Pool };

function createPool(): Pool {
  const value = process.env.DATABASE_URL;
  if (!value) throw new Error("DATABASE_URL is not set");
  const url = new URL(value);
  if (!["require", "verify-full"].includes(url.searchParams.get("sslmode") ?? "")) {
    throw new Error("DATABASE_URL must include sslmode=require");
  }
  // Encrypt, and also check the server's certificate.
  url.searchParams.set("sslmode", "verify-full");
  const pool = new Pool({
    connectionString: url.toString(),
    max: 5,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 10_000,
  });
  // Neon closes idle connections. Without a listener that would crash the process.
  pool.on("error", (error) => console.error("Idle database connection closed:", error.message));
  return pool;
}

export async function query<T extends QueryResultRow>(text: string, values: unknown[] = []) {
  globalForDb.pool ??= createPool();
  return globalForDb.pool.query<T>(text, values);
}

export function logError(context: string, error: unknown) {
  const { code, message } = error as { code?: string; message?: string };
  // Postgres messages can quote row values, so log only the code for those.
  console.error(context, code ?? message ?? "unknown error");
}
