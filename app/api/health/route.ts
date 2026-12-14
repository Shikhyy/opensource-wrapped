import { NextResponse } from "next/server";
import { pingNetlifyDatabase } from "@/lib/database";
import { isGitHubOAuthConfigured } from "@/lib/githubAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Exposes safe, credential-free readiness status for Netlify Database,
 * Netlify AI Gateway, and GitHub API authentication so deployments can
 * be verified immediately before hackathon submission.
 */
export async function GET() {
  const dbStatus = await pingNetlifyDatabase();

  const aiGatewayConfigured = Boolean(
    (process.env.NETLIFY_AI_GATEWAY_KEY && process.env.NETLIFY_AI_GATEWAY_URL) ||
      (process.env.OPENAI_API_KEY && process.env.OPENAI_BASE_URL),
  );

  const githubAuthenticated = Boolean(process.env.GITHUB_TOKEN);

  return NextResponse.json(
    {
      status: "ok",
      netlifyDatabase: dbStatus,
      netlifyAiGateway: aiGatewayConfigured ? "configured" : "fallback",
      githubApi: githubAuthenticated ? "authenticated" : "unauthenticated",
      githubOAuth: isGitHubOAuthConfigured() ? "configured" : "unconfigured",
      netlifyRuntime: Boolean(process.env.NETLIFY),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
