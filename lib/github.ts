import "server-only";
import { z } from "zod";
import type {
  ContributedRepoSignalInput,
  ContributionCalendarInput,
  CoverageStatus,
  OrgMembershipInput,
  PassportMilestones,
  RepoInput,
  WorkItemInput,
} from "@/lib/analytics";

export const repoSchema = z.object({
  id: z.number(),
  name: z.string(),
  full_name: z.string(),
  html_url: z.string().url(),
  description: z.string().nullable(),
  language: z.string().nullable(),
  pushed_at: z.string().nullable(),
  fork: z.boolean(),
  stargazers_count: z.number().optional(),
});

export const workItemSchema = z.object({
  id: z.number(),
  number: z.number(),
  title: z.string(),
  html_url: z.string().url(),
  created_at: z.string(),
  repository_url: z.string().url(),
  pull_request: z.unknown().optional(),
  state: z.string(),
  closed_at: z.string().nullable().optional(),
  merged: z.boolean().optional(),
});

export const profileSchema = z.object({
  login: z.string(),
  name: z.string().nullable(),
  avatar_url: z.string().url(),
  bio: z.string().nullable(),
  html_url: z.string().url(),
  public_repos: z.number(),
  followers: z.number().optional(),
});

const publicOrgSchema = z.object({
  login: z.string(),
  avatar_url: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
});

const graphqlRepoNodeSchema = z.object({
  repository: z.object({
    nameWithOwner: z.string(),
    url: z.string().url(),
    isInOrganization: z.boolean(),
    stargazerCount: z.number().optional(),
    primaryLanguage: z.object({ name: z.string() }).nullable().optional(),
    owner: z.object({ login: z.string() }),
  }),
  contributions: z.object({ totalCount: z.number() }),
});

const graphqlPullRequestMetaSchema = z.object({
  title: z.string(),
  url: z.string().url(),
  state: z.string(),
  merged: z.boolean().optional(),
  comments: z.object({ totalCount: z.number() }).optional(),
  repository: z.object({ nameWithOwner: z.string() }),
});

const graphqlCalendarSchema = z.object({
  data: z.object({
    user: z
      .object({
        contributionsCollection: z.object({
          totalCommitContributions: z.number(),
          totalIssueContributions: z.number(),
          totalPullRequestContributions: z.number(),
          totalPullRequestReviewContributions: z.number(),
          restrictedContributionsCount: z.number().optional(),
          firstPullRequestContribution: z
            .object({
              __typename: z.string().optional(),
              occurredAt: z.string().optional(),
              pullRequest: graphqlPullRequestMetaSchema.optional(),
            })
            .nullable()
            .optional(),
          popularPullRequestContribution: z
            .object({
              pullRequest: graphqlPullRequestMetaSchema,
            })
            .nullable()
            .optional(),
          contributionCalendar: z.object({
            totalContributions: z.number(),
            weeks: z.array(
              z.object({
                contributionDays: z.array(
                  z.object({
                    date: z.string(),
                    contributionCount: z.number(),
                    weekday: z.number(),
                  }),
                ),
              }),
            ),
          }),
          commitContributionsByRepository: z.array(graphqlRepoNodeSchema).optional(),
          pullRequestContributionsByRepository: z.array(graphqlRepoNodeSchema).optional(),
          pullRequestReviewContributionsByRepository: z.array(graphqlRepoNodeSchema).optional(),
        }),
      })
      .nullable(),
  }),
});

const publicEventSchema = z.object({
  id: z.string(),
  type: z.string(),
  created_at: z.string(),
  repo: z.object({ name: z.string() }).optional(),
});

export type PublicEventSignal = {
  createdAt: string;
  repoName: string | null;
  type: string;
};

function resolveGitHubToken(tokenOverride?: string): string | undefined {
  return tokenOverride || process.env.GITHUB_TOKEN || undefined;
}

function githubHeaders(tokenOverride?: string): HeadersInit {
  const token = resolveGitHubToken(tokenOverride);
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "opensource-wrapped",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryDelayMs(response: Response | null, attempt: number): number | null {
  if (attempt >= 2) return null;
  if (!response) return 400 * 2 ** attempt;
  if (response.status >= 500 && response.status < 600) {
    return 400 * 2 ** attempt;
  }
  if (response.status === 403 || response.status === 429) {
    // Only retry short secondary limits when Retry-After is bounded; fail fast when primary quota is 0.
    const remaining = response.headers.get("x-ratelimit-remaining");
    const retryAfterSec = Number(response.headers.get("retry-after") || "0");
    if (remaining !== "0" && Number.isFinite(retryAfterSec) && retryAfterSec > 0 && retryAfterSec <= 3) {
      return retryAfterSec * 1000;
    }
  }
  return null;
}

async function fetchWithBackoff(url: string, init: Omit<RequestInit, "signal">): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(12000),
      });
      const waitMs = retryDelayMs(response, attempt);
      if (waitMs !== null) {
        await sleep(waitMs);
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      const waitMs = retryDelayMs(null, attempt);
      if (waitMs === null) break;
      await sleep(waitMs);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("GitHub request failed.");
}

export async function githubRest<T>(url: string, tokenOverride?: string): Promise<T> {
  const response = await fetchWithBackoff(url, {
    headers: githubHeaders(tokenOverride),
    cache: "no-store",
  });
  if (response.status === 404) {
    throw Object.assign(new Error("GitHub account not found."), { status: 404 });
  }
  if (response.status === 403 || response.status === 429) {
    throw Object.assign(
      new Error("GitHub is temporarily limiting requests. Please try again shortly."),
      { status: 429 },
    );
  }
  if (!response.ok) {
    throw Object.assign(new Error("GitHub could not complete this report request."), { status: 502 });
  }
  return response.json() as Promise<T>;
}

export async function collectPages<T>(
  urlForPage: (page: number) => string,
  schema: z.ZodType<T>,
  maxPages: number,
  totalFor?: (value: unknown) => number,
  tokenOverride?: string,
) {
  const items: T[] = [];
  let expected = 0;
  let failed = false;
  for (let page = 1; page <= maxPages; page++) {
    try {
      const data = await githubRest<unknown>(urlForPage(page), tokenOverride);
      const rawItems = Array.isArray(data) ? data : (data as { items?: unknown[] }).items;
      if (!Array.isArray(rawItems)) throw new Error("Unexpected GitHub response");
      if (page === 1 && totalFor) expected = totalFor(data);
      const parsed = z.array(schema).safeParse(rawItems);
      if (!parsed.success) throw new Error("GitHub response failed validation");
      items.push(...parsed.data);
      if (rawItems.length < 100 || (expected > 0 && items.length >= expected)) break;
    } catch {
      failed = true;
      break;
    }
  }
  const complete = !failed && (!expected || items.length >= expected || items.length < maxPages * 100);
  return {
    items,
    coverage: (complete ? "complete" : "partial") as CoverageStatus,
    collected: items.length,
    expected: expected || items.length,
  };
}

export async function fetchPublicOrganizations(
  login: string,
  tokenOverride?: string,
): Promise<OrgMembershipInput[]> {
  try {
    const raw = await githubRest<unknown>(
      `https://api.github.com/users/${encodeURIComponent(login)}/orgs?per_page=100`,
      tokenOverride,
    );
    const parsed = z.array(publicOrgSchema).safeParse(raw);
    if (!parsed.success) return [];
    return parsed.data;
  } catch {
    return [];
  }
}

export async function fetchGraphQLContributions(
  login: string,
  periodStart: string,
  periodEnd: string,
  tokenOverride?: string,
): Promise<{
  calendar: ContributionCalendarInput | null;
  coverage: CoverageStatus;
  reviewCoverage: CoverageStatus;
}> {
  const token = resolveGitHubToken(tokenOverride);
  if (!token) {
    return { calendar: null, coverage: "unavailable", reviewCoverage: "unavailable" };
  }

  const query = `
    query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalIssueContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          restrictedContributionsCount
          firstPullRequestContribution {
            __typename
            ... on CreatedPullRequestContribution {
              occurredAt
              pullRequest {
                title
                url
                state
                merged
                repository { nameWithOwner }
              }
            }
          }
          popularPullRequestContribution {
            pullRequest {
              title
              url
              state
              merged
              comments { totalCount }
              repository { nameWithOwner }
            }
          }
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                weekday
              }
            }
          }
          commitContributionsByRepository(maxRepositories: 25) {
            repository {
              nameWithOwner
              url
              isInOrganization
              stargazerCount
              primaryLanguage { name }
              owner { login }
            }
            contributions { totalCount }
          }
          pullRequestContributionsByRepository(maxRepositories: 25) {
            repository {
              nameWithOwner
              url
              isInOrganization
              stargazerCount
              primaryLanguage { name }
              owner { login }
            }
            contributions { totalCount }
          }
          pullRequestReviewContributionsByRepository(maxRepositories: 25) {
            repository {
              nameWithOwner
              url
              isInOrganization
              stargazerCount
              primaryLanguage { name }
              owner { login }
            }
            contributions { totalCount }
          }
        }
      }
    }
  `;

  try {
    const res = await fetchWithBackoff("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        ...githubHeaders(tokenOverride),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        variables: {
          login,
          from: `${periodStart}T00:00:00Z`,
          to: `${periodEnd}T23:59:59Z`,
        },
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      return { calendar: null, coverage: "unavailable", reviewCoverage: "unavailable" };
    }
    const parsed = graphqlCalendarSchema.safeParse(await res.json());
    const col = parsed.success ? parsed.data.data.user?.contributionsCollection : null;
    if (!col) {
      return { calendar: null, coverage: "unavailable", reviewCoverage: "unavailable" };
    }

    const repoSignalMap = new Map<string, ContributedRepoSignalInput>();
    const upsertRepoSignal = (
      entry: z.infer<typeof graphqlRepoNodeSchema>,
      kind: "commit" | "pr" | "review",
    ) => {
      const key = entry.repository.nameWithOwner.toLowerCase();
      let rec = repoSignalMap.get(key);
      if (!rec) {
        rec = {
          fullName: entry.repository.nameWithOwner,
          url: entry.repository.url,
          owner: entry.repository.owner.login,
          isInOrganization: entry.repository.isInOrganization,
          language: entry.repository.primaryLanguage?.name || null,
          stars: entry.repository.stargazerCount || 0,
          commitCount: 0,
          prCount: 0,
          reviewCount: 0,
        };
        repoSignalMap.set(key, rec);
      }
      if (kind === "commit") rec.commitCount += entry.contributions.totalCount;
      if (kind === "pr") rec.prCount += entry.contributions.totalCount;
      if (kind === "review") rec.reviewCount += entry.contributions.totalCount;
    };

    col.commitContributionsByRepository?.forEach((n) => upsertRepoSignal(n, "commit"));
    col.pullRequestContributionsByRepository?.forEach((n) => upsertRepoSignal(n, "pr"));
    col.pullRequestReviewContributionsByRepository?.forEach((n) => upsertRepoSignal(n, "review"));

    const firstPr = col.firstPullRequestContribution?.pullRequest;
    const popularPr = col.popularPullRequestContribution?.pullRequest;
    const milestonePRs: PassportMilestones | null =
      firstPr || popularPr
        ? {
            firstPullRequest: firstPr
              ? {
                  title: firstPr.title,
                  repository: firstPr.repository.nameWithOwner,
                  url: firstPr.url,
                  date: col.firstPullRequestContribution?.occurredAt,
                  stateLabel: firstPr.merged ? "MERGED" : firstPr.state.toUpperCase(),
                }
              : null,
            popularPullRequest: popularPr
              ? {
                  title: popularPr.title,
                  repository: popularPr.repository.nameWithOwner,
                  url: popularPr.url,
                  stateLabel: popularPr.merged ? "MERGED" : popularPr.state.toUpperCase(),
                  commentCount: popularPr.comments?.totalCount,
                }
              : null,
          }
        : null;

    const days = col.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
    return {
      calendar: {
        totalContributions: col.contributionCalendar.totalContributions,
        commitContributions: col.totalCommitContributions,
        reviewContributions: col.totalPullRequestReviewContributions,
        restrictedContributionsCount: col.restrictedContributionsCount,
        milestonePRs,
        days,
        repoSignals: Array.from(repoSignalMap.values()),
      },
      coverage: "complete",
      reviewCoverage: "complete",
    };
  } catch {
    return { calendar: null, coverage: "unavailable", reviewCoverage: "unavailable" };
  }
}

const pullDetailSchema = z.object({
  merged: z.boolean().optional(),
});

/**
 * Enriches up to the top 5 authored pull requests with REST merge status
 * when an API token is available so highlights reflect MERGED vs CLOSED accurately.
 */
export async function enrichPullRequestMergeDetails<T extends WorkItemInput>(
  items: T[],
  tokenOverride?: string,
): Promise<T[]> {
  if (!resolveGitHubToken(tokenOverride) || items.length === 0) {
    return items;
  }
  const head = items.slice(0, 5);
  const enrichedHead = await Promise.all(
    head.map(async (pr) => {
      try {
        const repoUrl = pr.repository_url;
        const parsed = await githubRest<unknown>(`${repoUrl}/pulls/${pr.number}`, tokenOverride);
        const detail = pullDetailSchema.safeParse(parsed);
        if (detail.success && typeof detail.data.merged === "boolean") {
          return { ...pr, merged: detail.data.merged };
        }
      } catch {
        // Keep base search item state when individual PR lookup is unavailable
      }
      return pr;
    }),
  );
  return [...enrichedHead, ...items.slice(5)];
}

export async function fetchRecentPublicEvents(
  login: string,
  periodStart: string,
  periodEnd: string,
  tokenOverride?: string,
): Promise<PublicEventSignal[]> {
  try {
    const raw = await githubRest<unknown>(
      `https://api.github.com/users/${encodeURIComponent(login)}/events/public?per_page=100`,
      tokenOverride,
    );
    const parsed = z.array(publicEventSchema).safeParse(raw);
    if (!parsed.success) return [];
    const startMs = Date.parse(`${periodStart}T00:00:00Z`);
    const endMs = Date.parse(`${periodEnd}T23:59:59Z`);
    return parsed.data
      .filter((ev) => {
        const ms = Date.parse(ev.created_at);
        return !Number.isNaN(ms) && ms >= startMs && ms <= endMs;
      })
      .map((ev) => ({
        createdAt: ev.created_at,
        repoName: ev.repo?.name || null,
        type: ev.type,
      }));
  } catch {
    return [];
  }
}

export type { RepoInput, WorkItemInput };
