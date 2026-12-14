import type { CoverageStatus, PassportAnalytics } from "./analytics";
import type { Evidence } from "./analysis";

export type NarrativeChapter = {
  chapterId: string;
  body: string;
  evidenceIds: string[];
};

export type YearbookReportSnapshot = {
  id: string;
  slug: string;
  reportUrl: string;
  storageMode?: "netlify-database" | "local-preview";
  authMode?: "oauth" | "server_token" | "unauthenticated";
  profile: {
    login: string;
    name: string | null;
    avatarUrl: string;
    bio: string | null;
    htmlUrl: string;
    publicRepos: number;
    followers?: number;
  };
  period: {
    start: string;
    end: string;
  };
  retrievedAt: string;
  metrics: {
    authoredPullRequests: number;
    authoredIssues: number;
    publicRepositories: number;
    totalContributions?: number | null;
    reviewContributions?: number | null;
    restrictedContributionsCount?: number | null;
    activeDays?: number | null;
    longestStreakDays?: number | null;
  };
  coverage: Record<string, CoverageStatus | string>;
  warnings: string[];
  evidence: Evidence[];
  analytics?: PassportAnalytics;
  narrative: {
    status: "complete" | "fallback" | string;
    content: {
      chapters: NarrativeChapter[];
      closingLine: string;
    };
  };
};

const MONTH_LABELS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"] as const;
const WEEKDAY_META = [
  { label: "MON", fullName: "Monday" },
  { label: "TUE", fullName: "Tuesday" },
  { label: "WED", fullName: "Wednesday" },
  { label: "THU", fullName: "Thursday" },
  { label: "FRI", fullName: "Friday" },
  { label: "SAT", fullName: "Saturday" },
  { label: "SUN", fullName: "Sunday" },
] as const;

function deriveOrgsAndReposFromEvidence(evidence: Evidence[], profileLogin: string) {
  const contribRepoMap = new Map<
    string,
    {
      fullName: string;
      owner: string;
      url: string;
      isExternal: boolean;
      isOrganization: boolean;
      language: string | null;
      prCount: number;
      issueCount: number;
      commitCount: number;
      reviewCount: number;
      totalSignals: number;
      stars: number;
    }
  >();

  for (const item of evidence) {
    if (item.kind !== "pull_request" && item.kind !== "issue") continue;
    const match = item.url.match(/github\.com\/([^/]+\/[^/]+)/);
    if (!match) continue;
    const fullName = match[1];
    const owner = fullName.split("/")[0] || fullName;
    const key = fullName.toLowerCase();
    const rec = contribRepoMap.get(key) || {
      fullName,
      owner,
      url: `https://github.com/${fullName}`,
      isExternal: owner.toLowerCase() !== profileLogin.toLowerCase(),
      isOrganization: false,
      language: null,
      prCount: 0,
      issueCount: 0,
      commitCount: 0,
      reviewCount: 0,
      totalSignals: 0,
      stars: 0,
    };
    if (item.kind === "pull_request") rec.prCount += 1;
    if (item.kind === "issue") rec.issueCount += 1;
    rec.totalSignals += 1;
    contribRepoMap.set(key, rec);
  }

  const contributedRepositories = Array.from(contribRepoMap.values())
    .sort((a, b) => Number(b.isExternal) - Number(a.isExternal) || b.totalSignals - a.totalSignals)
    .slice(0, 8);

  const orgMap = new Map<
    string,
    {
      login: string;
      url: string;
      avatarUrl: string | null;
      kind: "contributed_org" | "external_community" | "public_member";
      repoCount: number;
      signalCount: number;
      repos: string[];
    }
  >();
  for (const r of contributedRepositories) {
    if (!r.isExternal) continue;
    const key = r.owner.toLowerCase();
    const existing = orgMap.get(key) || {
      login: r.owner,
      url: `https://github.com/${encodeURIComponent(r.owner)}`,
      avatarUrl: null,
      kind: "external_community" as const,
      repoCount: 0,
      signalCount: 0,
      repos: [],
    };
    existing.repoCount += 1;
    existing.signalCount += r.totalSignals;
    existing.repos.push(r.fullName);
    orgMap.set(key, existing);
  }

  for (const item of evidence) {
    if (item.kind !== "organization") continue;
    const login = item.title.replace(/^@/, "");
    const key = login.toLowerCase();
    if (!orgMap.has(key)) {
      orgMap.set(key, {
        login,
        url: item.url,
        avatarUrl: null,
        kind: item.detail?.includes("Contributed") ? "contributed_org" : "public_member",
        repoCount: 0,
        signalCount: 0,
        repos: [],
      });
    }
  }

  return {
    contributedRepositories,
    organizations: Array.from(orgMap.values()),
  };
}

/**
 * Normalizes any persisted snapshot (including older v1 DB rows missing `analytics` or `avatarUrl`)
 * so `/r/[slug]` always renders safely without fabricating unavailable data.
 */
export function normalizeReportSnapshot(raw: Partial<YearbookReportSnapshot> & { slug: string }): YearbookReportSnapshot {
  const evidence = Array.isArray(raw.evidence) ? raw.evidence : [];
  const profileLogin = raw.profile?.login || "contributor";
  const periodStart = raw.period?.start || `${new Date().getUTCFullYear()}-01-01`;
  const periodEnd = raw.period?.end || new Date().toISOString().slice(0, 10);

  let analytics = raw.analytics;
  if (!analytics) {
    const months = MONTH_LABELS.map((label, index) => ({ index, label, count: 0, activeDays: 0 }));
    const weekdays = WEEKDAY_META.map((meta, index) => ({ ...meta, index, count: 0 }));
    const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
    for (const item of evidence) {
      if (!item.date || item.kind === "repository" || item.kind === "profile" || item.kind === "organization") continue;
      const d = new Date(item.date);
      if (Number.isNaN(d.getTime())) continue;
      months[d.getUTCMonth()].count += 1;
      weekdays[(d.getUTCDay() + 6) % 7].count += 1;
      hours[d.getUTCHours()].count += 1;
    }
    const repoEv = evidence.filter((e) => e.kind === "repository");
    const langMap = new Map<string, number>();
    for (const r of repoEv) {
      if (r.detail) langMap.set(r.detail, (langMap.get(r.detail) || 0) + 1);
    }
    const langTotal = Array.from(langMap.values()).reduce((a, b) => a + b, 0);
    const languages = Array.from(langMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, repoCount]) => ({
        name,
        repoCount,
        sharePercent: langTotal > 0 ? Math.round((repoCount / langTotal) * 100) : 0,
        color: "#2F4EC8",
      }));

    const { contributedRepositories, organizations } = deriveOrgsAndReposFromEvidence(evidence, profileLogin);

    analytics = {
      periodStart,
      periodEnd,
      totalContributions: null,
      commitContributions: null,
      reviewContributions: null,
      activeDays: null,
      longestStreakDays: null,
      longestStreakRange: null,
      months,
      monthSource: "authored_items",
      busiestMonth: null,
      activeMonthCount: months.filter((m) => m.count > 0).length,
      monthlyBarcode: months.map((m) => Array(15).fill(m.count > 0 ? 0.4 : 0)),
      weekdays,
      weekdaySource: "authored_items",
      busiestWeekday: null,
      hours,
      hasHourlyData: false,
      peakWindowLabel: null,
      languages,
      highlights: evidence
        .filter((e) => e.kind === "pull_request" || e.kind === "issue" || e.kind === "repository")
        .slice(0, 5)
        .map((e) => ({
          id: e.id,
          kind: e.kind as "pull_request" | "issue" | "repository",
          title: e.title,
          repository: e.title,
          url: e.url,
          date: e.date,
          badge: e.kind === "pull_request" ? "PR" : e.kind === "issue" ? "ISSUE" : "REPO",
          stateLabel: (e.detail || "PUBLIC").toUpperCase(),
        })),
      topRepositories: repoEv.slice(0, 6).map((r) => ({
        id: r.id,
        fullName: r.title,
        url: r.url,
        language: r.detail || null,
        description: null,
        stars: 0,
        pushedAt: r.date || null,
      })),
      contributedRepositories,
      organizations,
      cadenceArchetype: null,
    };
  } else if (!analytics.contributedRepositories || !analytics.organizations || analytics.cadenceArchetype === undefined) {
    const derived = deriveOrgsAndReposFromEvidence(evidence, profileLogin);
    analytics = {
      ...analytics,
      contributedRepositories: analytics.contributedRepositories || derived.contributedRepositories,
      organizations: analytics.organizations || derived.organizations,
      cadenceArchetype: analytics.cadenceArchetype ?? null,
    };
  }

  return {
    id: raw.id || raw.slug,
    slug: raw.slug,
    reportUrl: raw.reportUrl || `/r/${raw.slug}`,
    storageMode: raw.storageMode || "netlify-database",
    authMode: raw.authMode,
    profile: {
      login: profileLogin,
      name: raw.profile?.name ?? null,
      avatarUrl: raw.profile?.avatarUrl || `https://avatars.githubusercontent.com/${encodeURIComponent(profileLogin)}`,
      bio: raw.profile?.bio ?? null,
      htmlUrl: raw.profile?.htmlUrl || `https://github.com/${encodeURIComponent(profileLogin)}`,
      publicRepos: raw.profile?.publicRepos ?? raw.metrics?.publicRepositories ?? 0,
      followers: raw.profile?.followers,
    },
    period: { start: periodStart, end: periodEnd },
    retrievedAt: raw.retrievedAt || new Date().toISOString(),
    metrics: {
      authoredPullRequests: raw.metrics?.authoredPullRequests ?? 0,
      authoredIssues: raw.metrics?.authoredIssues ?? 0,
      publicRepositories: raw.metrics?.publicRepositories ?? 0,
      totalContributions: raw.metrics?.totalContributions ?? analytics.totalContributions,
      reviewContributions: raw.metrics?.reviewContributions ?? analytics.reviewContributions,
      restrictedContributionsCount:
        raw.metrics?.restrictedContributionsCount ?? analytics.restrictedContributionsCount ?? null,
      activeDays: raw.metrics?.activeDays ?? analytics.activeDays,
      longestStreakDays: raw.metrics?.longestStreakDays ?? analytics.longestStreakDays,
    },
    coverage: raw.coverage || {},
    warnings: Array.isArray(raw.warnings) ? raw.warnings : [],
    evidence,
    analytics,
    narrative: raw.narrative || {
      status: "fallback",
      content: { chapters: [], closingLine: "Filed in public repositories, one verified diff at a time." },
    },
  };
}
