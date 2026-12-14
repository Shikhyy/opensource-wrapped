import { NextResponse } from "next/server";
import { z } from "zod";
import { readReport } from "@/lib/database";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!z.string().regex(/^[A-Za-z0-9_-]{16}$/).safeParse(slug).success) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Report not found." } }, { status: 404 });
  }
  try {
    const snapshot = await readReport(slug);
    return snapshot
      ? NextResponse.json(snapshot, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } })
      : NextResponse.json({ error: { code: "NOT_FOUND", message: "Report not found." } }, { status: 404 });
  } catch {
    return NextResponse.json({ error: { code: "DATABASE_UNAVAILABLE", message: "Reports are temporarily unavailable." } }, { status: 503 });
  }
}
