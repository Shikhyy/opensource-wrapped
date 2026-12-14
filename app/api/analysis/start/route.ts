import { randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { computePassportAnalytics, type CoverageStatus } from "@/lib/analytics";
import { writeNarrative, type Evidence } from "@/lib/analysis";
import { createRun, findRecentReport, saveReport, updateRun } from "@/lib/database";
import {
  collectPages,
  enrichPullRequestMergeDetails,
  fetchGraphQLContributions,
  fetchPublicOrganizations,
  fetchRecentPublicEvents,
  githubRest,
  profileSchema,
  repoSchema,
  workItemSchema,
} from "@/lib/github";
import { readGitHubOAuthSession } from "@/lib/githubAuth";
import type { YearbookReportSnapshot } from "@/lib/reportTypes";

export const runtime = "nodejs";
export const maxDuration = 60;

// Coalesces identical concurrent report assembly requests to protect GitHub & AI Gateway quotas.
const inFlightAnalyses = new Map<string, Promise<YearbookReportSnapshot>>();

const inputSchema = z.object({
  username: z.string().trim().regex(/^(?!-)[a-z\d-]{1,39}(?<!-)$/i),
  periodStart: z.string().date(),
  periodEnd: z.string().date(),
});

// Lightweight per-IP sliding-window guard against accidental burst abuse
const ipRequests = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;

function isRateLimited(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-for") || request.headers.get("x-nf-client-connection-ip") || "local";
  const ip = forwarded.split(",")[0].trim();
  const now = Date.now();
  const recent = (ipRequests.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    ipRequests.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipRequests.set(ip, recent);
  return false;
}

export async function POST(request: Request) {
  let body: z.infer<typeof inputSchema>;
  try {
    body = inputSchema.parse(await request.json());
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_REQUEST", message: "Enter a valid GitHub username and date range." } },
      { status: 400 },
    );
  }
  if (
    body.periodStart > body.periodEnd ||
    new Date(body.periodEnd).getTime() - new Date(body.periodStart).getTime() > 366 * 86400000
  ) {
    return NextResponse.json(
      { error: { code: "INVALID_PERIOD", message: "Choose a date range of up to one year." } },
      { status: 400 },
    );
  }

  const oauthSession = await readGitHubOAuthSession();
  const useOAuthToken = Boolean(
    oauthSession && oauthSession.login.toLowerCase() === body.username.toLowerCase(),
  );
  const tokenOverride = useOAuthToken ? oauthSession!.accessToken : undefined;
  const authMode: YearbookReportSnapshot["authMode"] = useOAuthToken
    ? "oauth"
    : process.env.GITHUB_TOKEN
      ? "server_token"
      : "unauthenticated";

  // Return cached recent report for identical username + window when auth & AI readiness satisfy request
  const aiConfigured = Boolean(
    (process.env.NETLIFY_AI_GATEWAY_KEY && process.env.NETLIFY_AI_GATEWAY_URL) ||
      (process.env.OPENAI_API_KEY && process.env.OPENAI_BASE_URL),
  );
  const cached = await findRecentReport(body.username, body.periodStart, body.periodEnd);
  const cachedNarrativeStatus =
    cached && typeof cached.narrative === "object" && cached.narrative && "status" in cached.narrative
      ? (cached.narrative as { status?: unknown }).status
      : undefined;
  if (
    cached &&
    (!useOAuthToken || cached.authMode === "oauth") &&
    (!aiConfigured || cachedNarrativeStatus === "complete")
  ) {
    return NextResponse.json(cached, { headers: { "Cache-Control": "no-store" } });
  }

  const dedupeKey = `${body.username.toLowerCase()}:${body.periodStart}:${body.periodEnd}:${authMode}`;
  let pending = inFlightAnalyses.get(dedupeKey);

  if (!pending) {
    if (isRateLimited(request)) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many passport requests in a short window. Please wait a few minutes and try again.",
          },
        },
        { status: 429 },
      );
    }

    pending = runAnalysisPipeline(body, { tokenOverride, authMode }).finally(() => {
      inFlightAnalyses.delete(dedupeKey);
    });
    inFlightAnalyses.set(dedupeKey, pending);
  }

  try {
    const snapshot = await pending;
    return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const status = typeof error === "object" && error && "status" in error ? Number(error.status) : 502;
    const message = error instanceof Error ? error.message : "Could not create report.";
    return NextResponse.json(
      { error: { code: status === 503 ? "DATABASE_UNAVAILABLE" : "ANALYSIS_FAILED", message } },
      { status },
    );
  }
}

async function runAnalysisPipeline(
  body: z.infer<typeof inputSchema>,
  auth: {
    tokenOverride?: string;
    authMode: NonNullable<YearbookReportSnapshot["authMode"]>;
  },
): Promise<YearbookReportSnapshot> {
  const id = randomUUID();
  let storageMode: "netlify-database" | "local-preview";
  try {
    storageMode = await createRun({
      id,
      login: body.username,
      periodStart: body.periodStart,
      periodEnd: body.periodEnd,
    });
  } catch {
    throw Object.assign(
      new Error(
        "The yearbook database is not connected. Link this site to Netlify Database and run the included migration.",
      ),
      { status: 503 },
    );
  }

  const base = "https://api.github.com";
  try {
    const rawProfile = await githubRest<unknown>(
      `${base}/users/${encodeURIComponent(body.username)}`,
      auth.tokenOverride,
    );
    const profile = profileSchema.parse(rawProfile);
    const hasToken = Boolean(auth.tokenOverride || process.env.GITHUB_TOKEN);
    const q = (qualifier: string) =>
      encodeURIComponent(`author:${profile.login} ${qualifier} created:${body.periodStart}..${body.periodEnd}`.trim());

    const [repos, searchRes, graphql, recentEvents, publicOrgs] = await Promise.all([
      collectPages(
        (page) =>
          `${base}/users/${encodeURIComponent(profile.login)}/repos?type=owner&sort=pushed&per_page=100&page=${page}`,
        repoSchema,
        hasToken ? 3 : 2,
        undefined,
        auth.tokenOverride,
      ),
      hasToken
        ? Promise.all([
            collectPages(
              (page) => `${base}/search/issues?q=${q("is:pr")}&sort=created&order=desc&per_page=100&page=${page}`,
              workItemSchema,
              3,
              (value) => Number((value as { total_count?: number }).total_count || 0),
              auth.tokenOverride,
            ),
            collectPages(
              (page) => `${base}/search/issues?q=${q("is:issue")}&sort=created&order=desc&per_page=100&page=${page}`,
              workItemSchema,
              3,
              (value) => Number((value as { total_count?: number }).total_count || 0),
              auth.tokenOverride,
            ),
          ]).then(([prs, issues]) => ({ prs, issues }))
        : collectPages(
            (page) => `${base}/search/issues?q=${q("")}&sort=created&order=desc&per_page=100&page=${page}`,
            workItemSchema,
            2,
            (value) => Number((value as { total_count?: number }).total_count || 0),
            auth.tokenOverride,
          ).then((combined) => ({
            prs: {
              items: combined.items.filter((it) => Boolean(it.pull_request)),
              coverage: combined.coverage,
              collected: combined.items.filter((it) => Boolean(it.pull_request)).length,
            },
            issues: {
              items: combined.items.filter((it) => !it.pull_request),
              coverage: combined.coverage,
              collected: combined.items.filter((it) => !it.pull_request).length,
            },
          })),
      fetchGraphQLContributions(profile.login, body.periodStart, body.periodEnd, auth.tokenOverride),
      fetchRecentPublicEvents(profile.login, body.periodStart, body.periodEnd, auth.tokenOverride),
      fetchPublicOrganizations(profile.login, auth.tokenOverride),
    ]);
    const enrichedPrItems = await enrichPullRequestMergeDetails(searchRes.prs.items, auth.tokenOverride);
    const prs = { ...searchRes.prs, items: enrichedPrItems };
    const { issues } = searchRes;

    const retrievedAt = new Date().toISOString();
    const analytics = computePassportAnalytics({
      login: profile.login,
      periodStart: body.periodStart,
      periodEnd: body.periodEnd,
      repositories: repos.items,
      pullRequests: prs.items,
      issues: issues.items,
      calendar: graphql.calendar,
      recentEvents,
      publicOrgs,
    });

    const evidence: Evidence[] = [
      {
        id: "profile-1",
        kind: "profile",
        title: profile.name || profile.login,
        url: profile.html_url,
        detail: "Public GitHub profile",
      },
      ...analytics.organizations.slice(0, 8).map((org) => ({
        id: `org-${org.login.toLowerCase()}`,
        kind: "organization" as const,
        title: `@${org.login}`,
        url: org.url,
        detail:
          org.kind === "contributed_org"
            ? "Contributed organization"
            : org.kind === "external_community"
              ? "External repository owner"
              : "Public organization membership",
      })),
      ...repos.items
        .filter((repo) => !repo.fork)
        .slice(0, 20)
        .map((repo) => ({
          id: `repo-${repo.id}`,
          kind: "repository" as const,
          title: repo.full_name,
          url: repo.html_url,
          date: repo.pushed_at || undefined,
          detail: repo.language || undefined,
        })),
      ...prs.items.slice(0, 20).map((item) => ({
        id: `pr-${item.id}`,
        kind: "pull_request" as const,
        title: item.title,
        url: item.html_url,
        date: item.created_at,
        detail: item.merged ? "merged" : item.state,
      })),
      ...issues.items.slice(0, 16).map((item) => ({
        id: `issue-${item.id}`,
        kind: "issue" as const,
        title: item.title,
        url: item.html_url,
        date: item.created_at,
        detail: item.state,
      })),
    ];

    const coverage: Record<string, CoverageStatus> = {
      profile: "complete",
      repositories: repos.coverage,
      pullRequests: prs.coverage,
      issues: issues.coverage,
      reviews: graphql.reviewCoverage,
      contributions: graphql.coverage,
    };

    const warnings = [
      ...(prs.coverage === "partial" ? ["Pull request search results were capped or incomplete."] : []),
      ...(issues.coverage === "partial" ? ["Issue search results were capped or incomplete."] : []),
      "Owned repository listing covers public repositories owned by this account; it does not establish uniform activity on every repository.",
      ...(graphql.calendar === null
        ? [
            "Full contribution calendar, streaks, and PR review counts require a server GITHUB_TOKEN or connected GitHub sign-in; monthly and weekday stamps below reflect collected authored PRs/issues only.",
          ]
        : []),
    ];

    const metrics = {
      authoredPullRequests: prs.collected,
      authoredIssues: issues.collected,
      publicRepositories: repos.items.length,
      totalContributions: analytics.totalContributions,
      reviewContributions: analytics.reviewContributions,
      restrictedContributionsCount: analytics.restrictedContributionsCount ?? null,
      activeDays: analytics.activeDays,
      longestStreakDays: analytics.longestStreakDays,
    };

    await updateRun(id, "narrating", coverage);

    const narrative = await writeNarrative({
      login: profile.login,
      periodStart: body.periodStart,
      periodEnd: body.periodEnd,
      metrics: {
        authoredPullRequests: metrics.authoredPullRequests,
        authoredIssues: metrics.authoredIssues,
        publicRepositories: metrics.publicRepositories,
        coverage,
        warnings,
      },
      evidence: evidence.slice(0, 50),
      highlightsSummary: {
        topLanguages: analytics.languages.slice(0, 4).map((l) => l.name),
        busiestMonth: analytics.busiestMonth?.label || null,
        busiestWeekday: analytics.busiestWeekday?.fullName || null,
      },
    });

    const slug = randomBytes(12).toString("base64url");
    const snapshot: YearbookReportSnapshot = {
      id,
      slug,
      reportUrl: `/r/${slug}`,
      storageMode,
      authMode: auth.authMode,
      profile: {
        login: profile.login,
        name: profile.name,
        avatarUrl: profile.avatar_url,
        bio: profile.bio,
        htmlUrl: profile.html_url,
        publicRepos: profile.public_repos,
        followers: profile.followers,
      },
      period: { start: body.periodStart, end: body.periodEnd },
      retrievedAt,
      metrics,
      coverage,
      warnings,
      evidence,
      analytics,
      narrative: { status: narrative.status, content: narrative.content },
    };

    try {
      storageMode = await saveReport({
        id,
        login: profile.login.toLowerCase(),
        periodStart: body.periodStart,
        periodEnd: body.periodEnd,
        coverage,
        slug,
        snapshot,
      });
      snapshot.storageMode = storageMode;
    } catch {
      throw Object.assign(
        new Error(
          "The yearbook database is not connected. Link this site to Netlify Database and run the included migration.",
        ),
        { status: 503 },
      );
    }

    return snapshot;
  } catch (error) {
    const status = typeof error === "object" && error && "status" in error ? Number(error.status) : 502;
    await updateRun(id, status === 429 ? "partial" : "failed").catch(() => undefined);
    throw error;
  }
}
