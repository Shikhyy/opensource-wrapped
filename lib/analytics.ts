export type CoverageStatus = "complete" | "partial" | "unavailable";

export type RepoInput = {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  pushed_at: string | null;
  fork: boolean;
  stargazers_count?: number;
};

export type WorkItemInput = {
  id: number;
  number: number;
  title: string;
  html_url: string;
  created_at: string;
  repository_url: string;
  state: string;
  closed_at?: string | null;
  merged?: boolean;
};

export type CalendarDayInput = {
  date: string; // YYYY-MM-DD
  contributionCount: number;
  weekday: number; // 0 = Sun..6 = Sat (GitHub GraphQL)
};

export type ContributedRepoSignalInput = {
  fullName: string;
  url: string;
  owner: string;
  isInOrganization: boolean;
  language: string | null;
  stars: number;
  commitCount: number;
  prCount: number;
  reviewCount: number;
};

export type OrgMembershipInput = {
  login: string;
  avatar_url?: string | null;
  description?: string | null;
};

export interface PassportMilestonePR {
  title: string;
  repository: string;
  url: string;
  date?: string;
  stateLabel: string;
  commentCount?: number;
}

export interface PassportMilestones {
  firstPullRequest?: PassportMilestonePR | null;
  popularPullRequest?: PassportMilestonePR | null;
}

export type ContributionCalendarInput = {
  totalContributions: number;
  commitContributions: number;
  reviewContributions: number;
  restrictedContributionsCount?: number;
  milestonePRs?: PassportMilestones | null;
  days: CalendarDayInput[];
  repoSignals?: ContributedRepoSignalInput[];
};

export interface PassportMonthStat {
  index: number;
  label: string;
  count: number;
  activeDays: number;
}

export interface PassportWeekdayStat {
  index: number; // 0 = MON .. 6 = SUN
  label: string;
  fullName: string;
  count: number;
}

export interface PassportHourStat {
  hour: number; // 0..23 UTC
  count: number;
}

export interface PassportLanguageStat {
  name: string;
  repoCount: number;
  sharePercent: number;
  color: string;
}

export interface PassportHighlight {
  id: string;
  kind: "pull_request" | "issue" | "repository";
  title: string;
  repository: string;
  url: string;
  date?: string;
  badge: string;
  stateLabel: string;
}

export interface PassportTopRepository {
  id: string;
  fullName: string;
  url: string;
  language: string | null;
  description: string | null;
  stars: number;
  pushedAt: string | null;
}

export interface PassportContributedRepo {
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

export interface PassportOrganizationStat {
  login: string;
  url: string;
  avatarUrl: string | null;
  kind: "contributed_org" | "external_community" | "public_member";
  repoCount: number;
  signalCount: number;
  repos: string[];
}

export interface PassportAnalytics {
  periodStart: string;
  periodEnd: string;
  totalContributions: number | null;
  commitContributions: number | null;
  reviewContributions: number | null;
  restrictedContributionsCount?: number | null;
  milestonePRs?: PassportMilestones | null;
  activeDays: number | null;
  longestStreakDays: number | null;
  longestStreakRange: { start: string; end: string } | null;
  months: PassportMonthStat[];
  monthSource: "calendar" | "authored_items";
  busiestMonth: { label: string; count: number } | null;
  activeMonthCount: number;
  monthlyBarcode: number[][];
  weekdays: PassportWeekdayStat[];
  weekdaySource: "calendar" | "authored_items";
  busiestWeekday: { label: string; fullName: string; count: number } | null;
  hours: PassportHourStat[];
  hasHourlyData: boolean;
  peakWindowLabel: string | null;
  languages: PassportLanguageStat[];
  highlights: PassportHighlight[];
  topRepositories: PassportTopRepository[];
  contributedRepositories: PassportContributedRepo[];
  organizations: PassportOrganizationStat[];
  cadenceArchetype: string | null;
}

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

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178C6",
  JavaScript: "#D9A929",
  Python: "#3A72A8",
  Rust: "#C95E3E",
  Go: "#2E8A99",
  Java: "#B55D3D",
  "C++": "#6D4F9E",
  C: "#566370",
  "C#": "#487E43",
  Ruby: "#B33F40",
  Swift: "#D85E36",
  Kotlin: "#7A52B3",
  GLSL: "#2C6B4B",
  ShaderLab: "#2C6B4B",
  HTML: "#D56D49",
  CSS: "#4D63A8",
  Shell: "#4E7755",
  Solidity: "#4C5368",
};

const FALLBACK_PALETTE = ["#2F4EC8", "#EB5E4B", "#2C6B4B", "#D9A929", "#5C6880", "#8E9870"];

function repoNameFromApiUrl(repositoryUrl: string): string {
  const match = repositoryUrl.match(/\/repos\/([^/]+\/[^/]+)$/);
  return match ? match[1] : repositoryUrl;
}

function isoDateMonthIndex(dateStr: string): number {
  const month = Number(dateStr.slice(5, 7));
  return month >= 1 && month <= 12 ? month - 1 : -1;
}

function utcDayToMonFirstIndex(utcDay: number): number {
  return (utcDay + 6) % 7;
}

function formatHourRange(startHour: number): string {
  const formatHour = (h: number) => {
    const normalized = ((h % 24) + 24) % 24;
    return `${String(normalized).padStart(2, "0")}:00`;
  };
  return `${formatHour(startHour)}–${formatHour((startHour + 4) % 24)} UTC`;
}

function buildMonthlyBarcode(monthBuckets: number[][]): number[][] {
  const globalMax = Math.max(1, ...monthBuckets.flat());
  return monthBuckets.map((buckets) =>
    buckets.map((val) => {
      if (val <= 0) return 0;
      return Math.min(1, Math.max(0.2, val / globalMax));
    }),
  );
}

export type PublicEventSignalInput = {
  createdAt: string;
  repoName: string | null;
  type: string;
};

export function computePassportAnalytics(input: {
  login?: string;
  periodStart: string;
  periodEnd: string;
  repositories: RepoInput[];
  pullRequests: WorkItemInput[];
  issues: WorkItemInput[];
  calendar: ContributionCalendarInput | null;
  extraTimestamps?: string[];
  recentEvents?: PublicEventSignalInput[];
  publicOrgs?: OrgMembershipInput[];
}): PassportAnalytics {
  const ownerLoginLower = (input.login || "").toLowerCase();
  const months: PassportMonthStat[] = MONTH_LABELS.map((label, index) => ({
    index,
    label,
    count: 0,
    activeDays: 0,
  }));
  const weekdays: PassportWeekdayStat[] = WEEKDAY_META.map((meta, index) => ({
    index,
    label: meta.label,
    fullName: meta.fullName,
    count: 0,
  }));
  const hours: PassportHourStat[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    count: 0,
  }));

  const monthBuckets: number[][] = Array.from({ length: 12 }, () => Array(15).fill(0));

  let totalContributions: number | null = null;
  let commitContributions: number | null = null;
  let reviewContributions: number | null = null;
  let restrictedContributionsCount: number | null = null;
  let milestonePRs: PassportMilestones | null = null;
  let activeDays: number | null = null;
  let longestStreakDays: number | null = null;
  let longestStreakRange: { start: string; end: string } | null = null;
  let monthSource: "calendar" | "authored_items" = "authored_items";
  let weekdaySource: "calendar" | "authored_items" = "authored_items";

  if (input.calendar && input.calendar.days.length > 0) {
    monthSource = "calendar";
    weekdaySource = "calendar";
    totalContributions = input.calendar.totalContributions;
    commitContributions = input.calendar.commitContributions;
    reviewContributions = input.calendar.reviewContributions;
    restrictedContributionsCount =
      typeof input.calendar.restrictedContributionsCount === "number"
        ? input.calendar.restrictedContributionsCount
        : null;
    milestonePRs = input.calendar.milestonePRs ?? null;

    const sortedDays = [...input.calendar.days].sort((a, b) => a.date.localeCompare(b.date));
    let activeCount = 0;
    let currentStreak = 0;
    let currentStart = "";
    let bestStreak = 0;
    let bestRange: { start: string; end: string } | null = null;
    let prevDateMs: number | null = null;

    for (const day of sortedDays) {
      const mIdx = isoDateMonthIndex(day.date);
      const dayNum = Number(day.date.slice(8, 10));
      if (mIdx >= 0) {
        months[mIdx].count += day.contributionCount;
        if (day.contributionCount > 0) {
          months[mIdx].activeDays += 1;
        }
        const bucketIdx = Math.min(14, Math.max(0, Math.floor(((dayNum - 1) / 31) * 15)));
        monthBuckets[mIdx][bucketIdx] += day.contributionCount;
      }

      const wIdx = utcDayToMonFirstIndex(day.weekday);
      weekdays[wIdx].count += day.contributionCount;

      const dayMs = Date.parse(`${day.date}T00:00:00Z`);
      if (day.contributionCount > 0) {
        activeCount += 1;
        const isConsecutive = prevDateMs !== null && dayMs - prevDateMs === 86400000;
        if (currentStreak === 0 || !isConsecutive) {
          currentStreak = 1;
          currentStart = day.date;
        } else {
          currentStreak += 1;
        }
        if (currentStreak > bestStreak) {
          bestStreak = currentStreak;
          bestRange = { start: currentStart, end: day.date };
        }
      } else {
        currentStreak = 0;
        currentStart = "";
      }
      prevDateMs = dayMs;
    }

    activeDays = activeCount;
    longestStreakDays = bestStreak;
    longestStreakRange = bestRange;
  } else {
    const daySeenPerMonth = Array.from({ length: 12 }, () => new Set<string>());
    const items = [...input.pullRequests, ...input.issues];
    for (const item of items) {
      const d = new Date(item.created_at);
      if (Number.isNaN(d.getTime())) continue;
      const mIdx = d.getUTCMonth();
      const dayOfMonth = d.getUTCDate();
      months[mIdx].count += 1;
      daySeenPerMonth[mIdx].add(item.created_at.slice(0, 10));
      const bucketIdx = Math.min(14, Math.max(0, Math.floor(((dayOfMonth - 1) / 31) * 15)));
      monthBuckets[mIdx][bucketIdx] += 1;
      weekdays[utcDayToMonFirstIndex(d.getUTCDay())].count += 1;
    }
    for (let i = 0; i < 12; i++) {
      months[i].activeDays = daySeenPerMonth[i].size;
    }
  }

  const timestamps = [
    ...input.pullRequests.map((p) => p.created_at),
    ...input.issues.map((i) => i.created_at),
    ...(input.extraTimestamps || []),
    ...(input.recentEvents || []).map((ev) => ev.createdAt),
  ];
  let validTimestampCount = 0;
  for (const ts of timestamps) {
    const parsed = new Date(ts);
    if (Number.isNaN(parsed.getTime())) continue;
    hours[parsed.getUTCHours()].count += 1;
    validTimestampCount += 1;
  }

  const hasHourlyData = validTimestampCount >= 3;
  let peakWindowLabel: string | null = null;
  if (hasHourlyData) {
    let bestWindowSum = -1;
    let bestStartHour = 0;
    for (let start = 0; start < 24; start++) {
      let sum = 0;
      for (let offset = 0; offset < 4; offset++) {
        sum += hours[(start + offset) % 24].count;
      }
      if (sum > bestWindowSum) {
        bestWindowSum = sum;
        bestStartHour = start;
      }
    }
    if (bestWindowSum > 0) {
      peakWindowLabel = formatHourRange(bestStartHour);
    }
  }

  const busiestMonthItem = months.reduce<PassportMonthStat | null>(
    (best, cur) => (cur.count > (best?.count ?? 0) ? cur : best),
    null,
  );
  const busiestMonth =
    busiestMonthItem && busiestMonthItem.count > 0
      ? { label: busiestMonthItem.label, count: busiestMonthItem.count }
      : null;
  const activeMonthCount = months.filter((m) => m.count > 0).length;

  const busiestWeekdayItem = weekdays.reduce<PassportWeekdayStat | null>(
    (best, cur) => (cur.count > (best?.count ?? 0) ? cur : best),
    null,
  );
  const busiestWeekday =
    busiestWeekdayItem && busiestWeekdayItem.count > 0
      ? {
          label: busiestWeekdayItem.label,
          fullName: busiestWeekdayItem.fullName,
          count: busiestWeekdayItem.count,
        }
      : null;

  // Build lookup of owned repository metadata & public organizations
  const ownedRepoMap = new Map<string, RepoInput>();
  for (const repo of input.repositories) {
    ownedRepoMap.set(repo.full_name.toLowerCase(), repo);
  }
  const publicOrgMap = new Map<string, OrgMembershipInput>();
  for (const org of input.publicOrgs || []) {
    publicOrgMap.set(org.login.toLowerCase(), org);
  }

  // Aggregate contributed repositories across PRs, issues, and GraphQL repo signals
  const contribRepoMap = new Map<string, PassportContributedRepo>();
  const ensureContribRepo = (fullName: string, url?: string): PassportContributedRepo => {
    const key = fullName.toLowerCase();
    let rec = contribRepoMap.get(key);
    if (!rec) {
      const parts = fullName.split("/");
      const owner = parts[0] || fullName;
      const owned = ownedRepoMap.get(key);
      const isOrg = publicOrgMap.has(owner.toLowerCase());
      const isExternal = ownerLoginLower ? owner.toLowerCase() !== ownerLoginLower : false;
      rec = {
        fullName,
        owner,
        url: url || owned?.html_url || `https://github.com/${fullName}`,
        isExternal,
        isOrganization: isOrg,
        language: owned?.language ?? null,
        prCount: 0,
        issueCount: 0,
        commitCount: 0,
        reviewCount: 0,
        totalSignals: 0,
        stars: owned?.stargazers_count || 0,
      };
      contribRepoMap.set(key, rec);
    }
    return rec;
  };

  for (const pr of input.pullRequests) {
    const fullName = repoNameFromApiUrl(pr.repository_url);
    if (!fullName.includes("/")) continue;
    const rec = ensureContribRepo(fullName);
    rec.prCount += 1;
    rec.totalSignals += 1;
  }

  for (const issue of input.issues) {
    const fullName = repoNameFromApiUrl(issue.repository_url);
    if (!fullName.includes("/")) continue;
    const rec = ensureContribRepo(fullName);
    rec.issueCount += 1;
    rec.totalSignals += 1;
  }

  for (const sig of input.calendar?.repoSignals || []) {
    const rec = ensureContribRepo(sig.fullName, sig.url);
    if (sig.isInOrganization) rec.isOrganization = true;
    if (sig.language && !rec.language) rec.language = sig.language;
    if (sig.stars > rec.stars) rec.stars = sig.stars;
    rec.commitCount = Math.max(rec.commitCount, sig.commitCount);
    rec.prCount = Math.max(rec.prCount, sig.prCount);
    rec.reviewCount = Math.max(rec.reviewCount, sig.reviewCount);
    rec.totalSignals = rec.prCount + rec.issueCount + rec.commitCount + rec.reviewCount;
  }

  // Merge recent public push/review/PR events when not already captured via GraphQL
  if (!input.calendar) {
    for (const ev of input.recentEvents || []) {
      if (!ev.repoName || !ev.repoName.includes("/")) continue;
      if (
        ev.type !== "PushEvent" &&
        ev.type !== "PullRequestReviewEvent" &&
        ev.type !== "PullRequestEvent" &&
        ev.type !== "IssuesEvent"
      ) {
        continue;
      }
      const key = ev.repoName.toLowerCase();
      const alreadyHadPrOrIssue = contribRepoMap.has(key);
      if (alreadyHadPrOrIssue && (ev.type === "PullRequestEvent" || ev.type === "IssuesEvent")) {
        continue;
      }
      const rec = ensureContribRepo(ev.repoName);
      if (ev.type === "PushEvent") rec.commitCount += 1;
      if (ev.type === "PullRequestReviewEvent") rec.reviewCount += 1;
      if (ev.type === "PullRequestEvent") rec.prCount += 1;
      if (ev.type === "IssuesEvent") rec.issueCount += 1;
      rec.totalSignals = rec.prCount + rec.issueCount + rec.commitCount + rec.reviewCount;
    }
  }

  const contributedRepositories = Array.from(contribRepoMap.values())
    .sort(
      (a, b) =>
        Number(b.isExternal) - Number(a.isExternal) ||
        b.totalSignals - a.totalSignals ||
        b.stars - a.stars ||
        a.fullName.localeCompare(b.fullName),
    )
    .slice(0, 8);

  // Aggregate organizations & external communities contributed to (plus public org memberships)
  const orgAggMap = new Map<string, PassportOrganizationStat>();
  for (const repo of contribRepoMap.values()) {
    const ownerLower = repo.owner.toLowerCase();
    const isConfirmedOrg = repo.isOrganization || publicOrgMap.has(ownerLower);
    const isExternalOwner = ownerLoginLower ? ownerLower !== ownerLoginLower : repo.isExternal;
    if (!isConfirmedOrg && !isExternalOwner) continue;

    let orgEntry = orgAggMap.get(ownerLower);
    if (!orgEntry) {
      const publicOrg = publicOrgMap.get(ownerLower);
      orgEntry = {
        login: publicOrg?.login || repo.owner,
        url: `https://github.com/${encodeURIComponent(publicOrg?.login || repo.owner)}`,
        avatarUrl: publicOrg?.avatar_url || null,
        kind: isConfirmedOrg ? "contributed_org" : "external_community",
        repoCount: 0,
        signalCount: 0,
        repos: [],
      };
      orgAggMap.set(ownerLower, orgEntry);
    }
    if (isConfirmedOrg) orgEntry.kind = "contributed_org";
    orgEntry.repoCount += 1;
    orgEntry.signalCount += repo.totalSignals;
    if (orgEntry.repos.length < 4) orgEntry.repos.push(repo.fullName);
  }

  for (const [ownerLower, publicOrg] of publicOrgMap.entries()) {
    if (!orgAggMap.has(ownerLower)) {
      orgAggMap.set(ownerLower, {
        login: publicOrg.login,
        url: `https://github.com/${encodeURIComponent(publicOrg.login)}`,
        avatarUrl: publicOrg.avatar_url || null,
        kind: "public_member",
        repoCount: 0,
        signalCount: 0,
        repos: [],
      });
    }
  }

  const kindPriority: Record<PassportOrganizationStat["kind"], number> = {
    contributed_org: 3,
    external_community: 2,
    public_member: 1,
  };
  const organizations = Array.from(orgAggMap.values())
    .sort(
      (a, b) =>
        kindPriority[b.kind] - kindPriority[a.kind] ||
        b.signalCount - a.signalCount ||
        b.repoCount - a.repoCount ||
        a.login.localeCompare(b.login),
    )
    .slice(0, 8);

  // Language distribution from retrieved non-fork owned repositories + contributed repos
  const ownedRepos = input.repositories.filter((r) => !r.fork);
  const langStats = new Map<string, { repoCount: number; stars: number }>();
  const seenLangRepos = new Set<string>();

  for (const repo of ownedRepos) {
    seenLangRepos.add(repo.full_name.toLowerCase());
    if (!repo.language) continue;
    const prev = langStats.get(repo.language) || { repoCount: 0, stars: 0 };
    langStats.set(repo.language, {
      repoCount: prev.repoCount + 1,
      stars: prev.stars + (repo.stargazers_count || 0),
    });
  }
  for (const repo of contribRepoMap.values()) {
    if (seenLangRepos.has(repo.fullName.toLowerCase()) || !repo.language) continue;
    seenLangRepos.add(repo.fullName.toLowerCase());
    const prev = langStats.get(repo.language) || { repoCount: 0, stars: 0 };
    langStats.set(repo.language, {
      repoCount: prev.repoCount + 1,
      stars: prev.stars + repo.stars,
    });
  }

  const totalWithLang = Array.from(langStats.values()).reduce((a, b) => a + b.repoCount, 0);
  const languages: PassportLanguageStat[] = Array.from(langStats.entries())
    .sort((a, b) => b[1].repoCount - a[1].repoCount || b[1].stars - a[1].stars || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([name, info], idx) => ({
      name,
      repoCount: info.repoCount,
      sharePercent: totalWithLang > 0 ? Math.round((info.repoCount / totalWithLang) * 100) : 0,
      color: LANGUAGE_COLORS[name] || FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length],
    }));

  const topRepositories: PassportTopRepository[] = [...ownedRepos]
    .sort(
      (a, b) =>
        (b.stargazers_count || 0) - (a.stargazers_count || 0) ||
        (b.pushed_at || "").localeCompare(a.pushed_at || ""),
    )
    .slice(0, 6)
    .map((repo) => ({
      id: `repo-${repo.id}`,
      fullName: repo.full_name,
      url: repo.html_url,
      language: repo.language,
      description: repo.description,
      stars: repo.stargazers_count || 0,
      pushedAt: repo.pushed_at,
    }));

  const prHighlights: PassportHighlight[] = input.pullRequests.slice(0, 4).map((pr) => ({
    id: `pr-${pr.id}`,
    kind: "pull_request",
    title: pr.title,
    repository: repoNameFromApiUrl(pr.repository_url),
    url: pr.html_url,
    date: pr.created_at,
    badge: "PR",
    stateLabel: pr.merged ? "MERGED" : pr.state.toUpperCase(),
  }));

  const issueHighlights: PassportHighlight[] = input.issues.slice(0, 2).map((issue) => ({
    id: `issue-${issue.id}`,
    kind: "issue",
    title: issue.title,
    repository: repoNameFromApiUrl(issue.repository_url),
    url: issue.html_url,
    date: issue.created_at,
    badge: "ISSUE",
    stateLabel: issue.state.toUpperCase(),
  }));

  const repoHighlights: PassportHighlight[] =
    prHighlights.length + issueHighlights.length < 3
      ? topRepositories.slice(0, 4 - (prHighlights.length + issueHighlights.length)).map((repo) => ({
          id: repo.id,
          kind: "repository",
          title: repo.description || repo.fullName,
          repository: repo.fullName,
          url: repo.url,
          date: repo.pushedAt || undefined,
          badge: "REPO",
          stateLabel: repo.language ? repo.language.toUpperCase() : "PUBLIC",
        }))
      : [];

  const weekdayTotal = weekdays.slice(0, 5).reduce((s, d) => s + d.count, 0);
  const weekendTotal = weekdays.slice(5).reduce((s, d) => s + d.count, 0);
  const weekAll = weekdayTotal + weekendTotal;
  let cadenceArchetype: string | null = null;
  if (weekAll >= 3) {
    const weekendRatio = weekendTotal / weekAll;
    if (weekendRatio >= 0.45) cadenceArchetype = "WEEKEND SHIPPER";
    else if (weekendRatio <= 0.15) cadenceArchetype = "WEEKDAY BUILDER";
    else if (activeMonthCount >= 6) cadenceArchetype = "STEADY YEAR-ROUND";
    else cadenceArchetype = "ALL-WEEK BUILDER";
  }

  return {
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    totalContributions,
    commitContributions,
    reviewContributions,
    restrictedContributionsCount,
    milestonePRs,
    activeDays,
    longestStreakDays,
    longestStreakRange,
    months,
    monthSource,
    busiestMonth,
    activeMonthCount,
    monthlyBarcode: buildMonthlyBarcode(monthBuckets),
    weekdays,
    weekdaySource,
    busiestWeekday,
    hours,
    hasHourlyData,
    peakWindowLabel,
    languages,
    highlights: [...prHighlights, ...issueHighlights, ...repoHighlights].slice(0, 5),
    topRepositories,
    contributedRepositories,
    organizations,
    cadenceArchetype,
  };
}
