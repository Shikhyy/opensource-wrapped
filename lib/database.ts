import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getConnectionString, getDatabase, MissingDatabaseConnectionError } from "@netlify/database";
import type { Pool } from "pg";

let pool: Pool | undefined;

const LOCAL_STORE_PATH = path.join(process.cwd(), ".next", "cache", "opensource-wrapped-reports.json");

type LocalStore = {
  runs: Record<
    string,
    { id: string; login: string; periodStart: string; periodEnd: string; status: string; coverage: unknown }
  >;
  reports: Record<string, unknown>;
};

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await readFile(LOCAL_STORE_PATH, "utf8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    return { runs: {}, reports: {} };
  }
}

async function writeLocalStore(store: LocalStore) {
  await mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await writeFile(LOCAL_STORE_PATH, JSON.stringify(store), "utf8");
}

export function isNetlifyDatabaseConfigured(): boolean {
  if (process.env.NETLIFY_DB_URL) return true;
  try {
    return Boolean(getConnectionString());
  } catch {
    return false;
  }
}

export async function pingNetlifyDatabase(): Promise<"connected" | "error" | "local-preview"> {
  if (!isNetlifyDatabaseConfigured()) return "local-preview";
  try {
    await getPool().query("SELECT 1");
    return "connected";
  } catch {
    return "error";
  }
}

function allowLocalPreviewFallback(): boolean {
  return !process.env.NETLIFY && !isNetlifyDatabaseConfigured();
}

function getPool(): Pool {
  if (!pool) {
    // getDatabase() handles SSL modes and serverless drivers automatically on Netlify
    pool = getDatabase().pool as unknown as Pool;
  }
  return pool;
}

export async function saveReport(input: {
  id: string;
  login: string;
  periodStart: string;
  periodEnd: string;
  coverage: unknown;
  slug: string;
  snapshot: unknown;
}): Promise<"netlify-database" | "local-preview"> {
  if (allowLocalPreviewFallback()) {
    const store = await readLocalStore();
    store.runs[input.id] = {
      id: input.id,
      login: input.login,
      periodStart: input.periodStart,
      periodEnd: input.periodEnd,
      status: Object.values(input.coverage as Record<string, string>).some((s) => s !== "complete")
        ? "partial"
        : "complete",
      coverage: input.coverage,
    };
    store.reports[input.slug] = input.snapshot;
    await writeLocalStore(store);
    return "local-preview";
  }

  const db = getPool();
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE analysis_runs SET status = $2, source_coverage = $3::jsonb, completed_at = NOW() WHERE id = $1`,
      [
        input.id,
        Object.values(input.coverage as Record<string, string>).some((state) => state !== "complete")
          ? "partial"
          : "complete",
        JSON.stringify(input.coverage),
      ],
    );
    await client.query(
      "INSERT INTO public_reports (slug, analysis_run_id, snapshot) VALUES ($1, $2, $3::jsonb)",
      [input.slug, input.id, JSON.stringify(input.snapshot)],
    );
    await client.query("COMMIT");
    return "netlify-database";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function createRun(input: {
  id: string;
  login: string;
  periodStart: string;
  periodEnd: string;
}): Promise<"netlify-database" | "local-preview"> {
  if (allowLocalPreviewFallback()) {
    const store = await readLocalStore();
    store.runs[input.id] = {
      id: input.id,
      login: input.login.toLowerCase(),
      periodStart: input.periodStart,
      periodEnd: input.periodEnd,
      status: "fetching",
      coverage: {},
    };
    await writeLocalStore(store);
    return "local-preview";
  }

  try {
    await getPool().query(
      `INSERT INTO analysis_runs (id, login, period_start, period_end, status, source_coverage)
       VALUES ($1, $2, $3, $4, 'fetching', '{}'::jsonb)`,
      [input.id, input.login.toLowerCase(), input.periodStart, input.periodEnd],
    );
    return "netlify-database";
  } catch (error) {
    if (error instanceof MissingDatabaseConnectionError && !process.env.NETLIFY) {
      const store = await readLocalStore();
      store.runs[input.id] = {
        id: input.id,
        login: input.login.toLowerCase(),
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        status: "fetching",
        coverage: {},
      };
      await writeLocalStore(store);
      return "local-preview";
    }
    throw error;
  }
}

export async function updateRun(id: string, status: string, coverage: unknown = {}) {
  if (allowLocalPreviewFallback()) {
    const store = await readLocalStore();
    if (store.runs[id]) {
      store.runs[id].status = status;
      store.runs[id].coverage = coverage;
      await writeLocalStore(store);
    }
    return;
  }

  await getPool().query(
    "UPDATE analysis_runs SET status = $2, source_coverage = $3::jsonb WHERE id = $1",
    [id, status, JSON.stringify(coverage)],
  );
}

export async function readReport(slug: string): Promise<unknown | null> {
  if (allowLocalPreviewFallback()) {
    const store = await readLocalStore();
    return store.reports[slug] ?? null;
  }

  const result = await getPool().query<{ snapshot: unknown }>(
    "SELECT snapshot FROM public_reports WHERE slug = $1",
    [slug],
  );
  return result.rows[0]?.snapshot ?? null;
}

export async function findRecentReport(
  login: string,
  periodStart: string,
  periodEnd: string,
  maxAgeMinutes = 15,
): Promise<Record<string, unknown> | null> {
  const normalizedLogin = login.toLowerCase();
  const cutoffMs = Date.now() - maxAgeMinutes * 60_000;

  if (allowLocalPreviewFallback()) {
    const store = await readLocalStore();
    for (const snap of Object.values(store.reports)) {
      if (!snap || typeof snap !== "object") continue;
      const rec = snap as {
        profile?: { login?: string };
        period?: { start?: string; end?: string };
        retrievedAt?: string;
        analytics?: unknown;
      };
      if (
        rec.profile?.login?.toLowerCase() === normalizedLogin &&
        rec.period?.start === periodStart &&
        rec.period?.end === periodEnd &&
        rec.analytics &&
        "organizations" in (rec.analytics as Record<string, unknown>) &&
        rec.retrievedAt &&
        Date.parse(rec.retrievedAt) >= cutoffMs
      ) {
        return snap as Record<string, unknown>;
      }
    }
    return null;
  }

  try {
    const result = await getPool().query<{ snapshot: Record<string, unknown> }>(
      `SELECT r.snapshot
       FROM public_reports r
       JOIN analysis_runs a ON a.id = r.analysis_run_id
       WHERE a.login = $1
         AND a.period_start = $2
         AND a.period_end = $3
         AND r.created_at >= NOW() - ($4 || ' minutes')::interval
       ORDER BY r.created_at DESC
       LIMIT 1`,
      [normalizedLogin, periodStart, periodEnd, String(maxAgeMinutes)],
    );
    const snap = result.rows[0]?.snapshot;
    const analyticsObj = snap && typeof snap.analytics === "object" ? (snap.analytics as Record<string, unknown>) : null;
    return snap && analyticsObj && "organizations" in analyticsObj ? snap : null;
  } catch {
    return null;
  }
}
