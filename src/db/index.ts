/**
 * Supabase PostgREST client.
 *
 * The app talks to Supabase over HTTPS via the REST API (PostgREST) using
 * the secret key — no direct Postgres connection needed, so it works from
 * any network (local dev, Netlify, IPv4-only machines).
 *
 * When SUPABASE_URL / SUPABASE_SECRET_KEY are unset the app runs in
 * in-memory demo mode (`isDbEnabled === false`).
 */

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

export const isDbEnabled = Boolean(supabaseUrl && supabaseKey);

export class DbError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: string,
  ) {
    super(message);
    this.name = "DbError";
  }
}

interface RestOptions {
  method?: "GET" | "POST" | "DELETE" | "PATCH";
  query?: string;
  body?: unknown;
  prefer?: string;
}

/**
 * Call PostgREST: rest("workers", { query: "select=*&limit=5" })
 * or rest("workers", { method: "POST", body: rows, prefer: "return=minimal" })
 */
export async function rest<T = unknown>(
  table: string,
  { method = "GET", query = "select=*", body, prefer }: RestOptions = {},
): Promise<T> {
  if (!supabaseUrl || !supabaseKey) {
    throw new DbError("Supabase is not configured", 0, "");
  }
  const url = `${supabaseUrl}/rest/v1/${table}?${query}`;
  // The route to supabase.co can be flaky on some networks (intermittent
  // connect timeouts). Retry transient network failures and 5xx a few times
  // before giving up — a single dropped packet shouldn't 500 a request.
  let res: Response | null = null;
  let text = "";
  let lastNetErr: unknown = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      res = await fetch(url, {
        method,
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
          ...(prefer ? { Prefer: prefer } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store",
      });
      lastNetErr = null;
      if (res.ok || res.status < 500) break;
      // 5xx — retry after reading/draining the body
      text = await res.text();
    } catch (e) {
      lastNetErr = e;
      res = null;
    }
    if (attempt < 3) await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
  }
  if (!res) {
    throw new DbError(
      `Supabase ${method} ${table} unreachable: ${lastNetErr instanceof Error ? lastNetErr.message : "network error"}`,
      0,
      "",
    );
  }
  if (text === "") text = await res.text();
  if (!res.ok) {
    throw new DbError(
      `Supabase ${method} ${table} failed: ${res.status}`,
      res.status,
      text.slice(0, 500),
    );
  }
  return (text ? JSON.parse(text) : null) as T;
}
