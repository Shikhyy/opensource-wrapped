import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { isGitHubOAuthConfigured, OAUTH_STATE_COOKIE } from "@/lib/githubAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isGitHubOAuthConfigured()) {
    return NextResponse.json(
      {
        error: {
          code: "OAUTH_NOT_CONFIGURED",
          message: "Optional GitHub OAuth sign-in is not configured on this deployment.",
        },
      },
      { status: 501 },
    );
  }

  const reqUrl = new URL(request.url);
  const state = randomBytes(24).toString("base64url");
  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", process.env.GITHUB_CLIENT_ID!);
  authorizeUrl.searchParams.set("redirect_uri", `${reqUrl.origin}/api/auth/github/callback`);
  authorizeUrl.searchParams.set("scope", "read:user");
  authorizeUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authorizeUrl.toString());
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: reqUrl.protocol === "https:",
    path: "/",
    maxAge: 600,
  });
  return response;
}
