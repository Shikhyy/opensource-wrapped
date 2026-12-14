import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  isGitHubOAuthConfigured,
  OAUTH_SESSION_COOKIE,
  OAUTH_STATE_COOKIE,
  sealGitHubOAuthSession,
} from "@/lib/githubAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
});

const viewerSchema = z.object({
  login: z.string().min(1),
});

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const redirectHome = (params: Record<string, string>) => {
    const dest = new URL("/", reqUrl.origin);
    Object.entries(params).forEach(([k, v]) => dest.searchParams.set(k, v));
    return NextResponse.redirect(dest.toString());
  };

  if (!isGitHubOAuthConfigured()) {
    return redirectHome({ gh_error: "not_configured" });
  }

  const code = reqUrl.searchParams.get("code");
  const state = reqUrl.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    const res = redirectHome({ gh_error: "invalid_state" });
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  }

  try {
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "opensource-wrapped",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${reqUrl.origin}/api/auth/github/callback`,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!tokenRes.ok) {
      throw new Error("Token exchange failed");
    }

    const tokenParsed = tokenResponseSchema.safeParse(await tokenRes.json());
    if (!tokenParsed.success) {
      throw new Error("Missing access token");
    }

    const viewerRes = await fetch("https://api.github.com/user", {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "opensource-wrapped",
        Authorization: `Bearer ${tokenParsed.data.access_token}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!viewerRes.ok) {
      throw new Error("Could not load viewer profile");
    }

    const viewerParsed = viewerSchema.safeParse(await viewerRes.json());
    if (!viewerParsed.success) {
      throw new Error("Invalid viewer profile");
    }

    const sealed = sealGitHubOAuthSession({
      login: viewerParsed.data.login,
      accessToken: tokenParsed.data.access_token,
    });
    if (!sealed) {
      throw new Error("Could not seal session");
    }

    const res = redirectHome({ gh_connected: viewerParsed.data.login });
    res.cookies.delete(OAUTH_STATE_COOKIE);
    res.cookies.set(OAUTH_SESSION_COOKIE, sealed, {
      httpOnly: true,
      sameSite: "lax",
      secure: reqUrl.protocol === "https:",
      path: "/",
      maxAge: 8 * 60 * 60,
    });
    return res;
  } catch {
    const res = redirectHome({ gh_error: "auth_failed" });
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  }
}
