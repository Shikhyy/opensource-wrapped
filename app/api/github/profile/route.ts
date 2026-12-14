import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const USERNAME_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const GitHubProfileSchema = z.object({
  login: z.string().min(1),
  name: z.string().nullable(),
  avatar_url: z.string().url(),
  bio: z.string().nullable(),
  html_url: z.string().url(),
  public_repos: z.number().int().nonnegative(),
  followers: z.number().int().nonnegative(),
  created_at: z.string().datetime(),
});

const jsonHeaders = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const username = request.nextUrl.searchParams.get("username")?.trim();

  if (!username || !USERNAME_PATTERN.test(username)) {
    return NextResponse.json(
      { error: "Enter a valid GitHub username." },
      { status: 400, headers: jsonHeaders },
    );
  }

  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "opensource-wrapped",
  };

  // Optional server-only token for higher public API rate limits.
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}`,
      { headers, cache: "no-store" },
    );

    if (response.status === 404) {
      return NextResponse.json(
        { error: "That GitHub account could not be found." },
        { status: 404, headers: jsonHeaders },
      );
    }

    if (response.status === 403 || response.status === 429) {
      return NextResponse.json(
        { error: "GitHub is temporarily rate-limiting profile lookups. Please try again shortly." },
        { status: 429, headers: jsonHeaders },
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        { error: "GitHub profile lookup failed. Please try again." },
        { status: 502, headers: jsonHeaders },
      );
    }

    const parsed = GitHubProfileSchema.safeParse(await response.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "GitHub returned an unexpected profile response. Please try again." },
        { status: 502, headers: jsonHeaders },
      );
    }
    const user = parsed.data;
    return NextResponse.json({
      login: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      bio: user.bio,
      htmlUrl: user.html_url,
      publicRepos: user.public_repos,
      followers: user.followers,
      createdAt: user.created_at,
      retrievedAt: new Date().toISOString(),
    }, { headers: jsonHeaders });
  } catch {
    return NextResponse.json(
      { error: "Could not reach GitHub. Check your connection and retry." },
      { status: 502, headers: jsonHeaders },
    );
  }
}
