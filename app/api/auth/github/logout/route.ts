import { NextResponse } from "next/server";
import { OAUTH_SESSION_COOKIE } from "@/lib/githubAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.delete(OAUTH_SESSION_COOKIE);
  return response;
}
