import { NextResponse } from "next/server";
import { isGitHubOAuthConfigured, readGitHubOAuthSession } from "@/lib/githubAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const oauthConfigured = isGitHubOAuthConfigured();
  const session = oauthConfigured ? await readGitHubOAuthSession() : null;
  return NextResponse.json(
    {
      oauthConfigured,
      connectedLogin: session?.login ?? null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
