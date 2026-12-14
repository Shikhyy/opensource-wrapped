import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computePassportAnalytics } from "./analytics.ts";
import { normalizeReportSnapshot } from "./reportTypes.ts";

describe("computePassportAnalytics", () => {
  it("computes calendar months, streak, weekdays, and languages when GraphQL calendar is present", () => {
    const calendarDays = [
      { date: "2026-01-05", contributionCount: 2, weekday: 1 },
      { date: "2026-01-06", contributionCount: 4, weekday: 2 },
      { date: "2026-01-07", contributionCount: 1, weekday: 3 },
      { date: "2026-05-12", contributionCount: 8, weekday: 2 },
    ];

    const result = computePassportAnalytics({
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
      repositories: [
        {
          id: 1,
          name: "alpha",
          full_name: "octocat/alpha",
          html_url: "https://github.com/octocat/alpha",
          description: "Core toolkit",
          language: "TypeScript",
          pushed_at: "2026-05-12T19:30:00Z",
          fork: false,
          stargazers_count: 14,
        },
        {
          id: 2,
          name: "beta",
          full_name: "octocat/beta",
          html_url: "https://github.com/octocat/beta",
          description: "Shader experiments",
          language: "GLSL",
          pushed_at: "2026-03-02T10:00:00Z",
          fork: false,
          stargazers_count: 5,
        },
      ],
      pullRequests: [
        {
          id: 10,
          number: 42,
          title: "Add WebGL page curl mesh",
          html_url: "https://github.com/octocat/alpha/pull/42",
          created_at: "2026-05-12T20:15:00Z",
          repository_url: "https://api.github.com/repos/octocat/alpha",
          state: "closed",
          closed_at: "2026-05-13T09:00:00Z",
        },
      ],
      issues: [],
      calendar: {
        totalContributions: 15,
        commitContributions: 12,
        reviewContributions: 3,
        days: calendarDays,
      },
    });

    assert.equal(result.totalContributions, 15);
    assert.equal(result.reviewContributions, 3);
    assert.equal(result.activeDays, 4);
    assert.equal(result.longestStreakDays, 3);
    assert.deepEqual(result.longestStreakRange, { start: "2026-01-05", end: "2026-01-07" });
    assert.equal(result.monthSource, "calendar");
    assert.equal(result.months[0].count, 7);
    assert.equal(result.months[4].count, 8);
    assert.equal(result.busiestMonth?.label, "MAY");
    assert.equal(result.activeMonthCount, 2);
    assert.equal(result.busiestWeekday?.label, "TUE");
    assert.equal(result.languages[0].name, "TypeScript");
    assert.equal(result.highlights.length, 3);
    assert.equal(result.highlights[0].kind, "pull_request");
    assert.equal(result.highlights[0].repository, "octocat/alpha");
  });

  it("tracks contributed external repositories and organizations distinctly from passive memberships", () => {
    const result = computePassportAnalytics({
      login: "octocat",
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
      repositories: [],
      pullRequests: [
        {
          id: 90,
          number: 12,
          title: "Fix adapter streaming",
          html_url: "https://github.com/netlify/open-source/pull/12",
          created_at: "2026-06-10T10:00:00Z",
          repository_url: "https://api.github.com/repos/netlify/open-source",
          state: "closed",
        },
        {
          id: 91,
          number: 5,
          title: "Improve docs",
          html_url: "https://github.com/octocat/my-tool/pull/5",
          created_at: "2026-06-11T10:00:00Z",
          repository_url: "https://api.github.com/repos/octocat/my-tool",
          state: "open",
        },
      ],
      issues: [],
      calendar: null,
      publicOrgs: [
        { login: "netlify", avatar_url: "https://avatars.githubusercontent.com/u/7892489" },
        { login: "idle-org", avatar_url: "https://avatars.githubusercontent.com/u/12345" },
      ],
    });

    assert.equal(result.contributedRepositories.length, 2);
    assert.equal(result.contributedRepositories[0].fullName, "netlify/open-source");
    assert.equal(result.contributedRepositories[0].isExternal, true);
    assert.equal(result.contributedRepositories[0].isOrganization, true);
    assert.equal(result.organizations.length, 2);
    assert.equal(result.organizations[0].login, "netlify");
    assert.equal(result.organizations[0].kind, "contributed_org");
    assert.equal(result.organizations[0].signalCount, 1);
    assert.equal(result.organizations[1].login, "idle-org");
    assert.equal(result.organizations[1].kind, "public_member");
    assert.equal(result.organizations[1].signalCount, 0);
  });

  it("marks calendar-only metrics null instead of zero when GraphQL calendar is unavailable", () => {
    const result = computePassportAnalytics({
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
      repositories: [],
      pullRequests: [
        {
          id: 21,
          number: 3,
          title: "Fix pagination cursor",
          html_url: "https://github.com/org/repo/pull/3",
          created_at: "2026-02-10T14:20:00Z",
          repository_url: "https://api.github.com/repos/org/repo",
          state: "open",
        },
        {
          id: 22,
          number: 4,
          title: "Improve accessibility contrast",
          html_url: "https://github.com/org/repo/pull/4",
          created_at: "2026-02-17T15:10:00Z",
          repository_url: "https://api.github.com/repos/org/repo",
          state: "closed",
        },
        {
          id: 23,
          number: 5,
          title: "Add unit test",
          html_url: "https://github.com/org/repo/pull/5",
          created_at: "2026-06-09T14:40:00Z",
          repository_url: "https://api.github.com/repos/org/repo",
          state: "closed",
        },
      ],
      issues: [],
      calendar: null,
    });

    assert.equal(result.totalContributions, null);
    assert.equal(result.reviewContributions, null);
    assert.equal(result.activeDays, null);
    assert.equal(result.longestStreakDays, null);
    assert.equal(result.monthSource, "authored_items");
    assert.equal(result.months[1].count, 2);
    assert.equal(result.months[5].count, 1);
    assert.equal(result.hasHourlyData, true);
    assert.equal(result.hours[14].count, 2);
  });

  it("handles empty activity gracefully without inventing peaks or languages", () => {
    const result = computePassportAnalytics({
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
      repositories: [],
      pullRequests: [],
      issues: [],
      calendar: null,
    });

    assert.equal(result.months.length, 12);
    assert.equal(result.activeMonthCount, 0);
    assert.equal(result.busiestMonth, null);
    assert.equal(result.busiestWeekday, null);
    assert.equal(result.hasHourlyData, false);
    assert.equal(result.peakWindowLabel, null);
    assert.deepEqual(result.languages, []);
    assert.deepEqual(result.highlights, []);
  });
});

describe("normalizeReportSnapshot", () => {
  it("normalizes legacy snapshots missing analytics or avatarUrl safely", () => {
    const normalized = normalizeReportSnapshot({
      slug: "abcdefghijklmnop",
      profile: {
        login: "octocat",
        name: "Octo",
        avatarUrl: "",
        bio: null,
        htmlUrl: "https://github.com/octocat",
        publicRepos: 4,
      },
      metrics: {
        authoredPullRequests: 2,
        authoredIssues: 1,
        publicRepositories: 4,
      },
      evidence: [
        {
          id: "pr-1",
          kind: "pull_request",
          title: "Improve shader pipeline",
          url: "https://github.com/octocat/demo/pull/1",
          date: "2026-04-11T16:00:00Z",
          detail: "closed",
        },
      ],
    });

    assert.equal(normalized.reportUrl, "/r/abcdefghijklmnop");
    assert.ok(normalized.profile.avatarUrl.includes("avatars.githubusercontent.com"));
    assert.ok(normalized.analytics);
    assert.equal(normalized.analytics.months[3].count, 1);
    assert.equal(normalized.analytics.totalContributions, null);
  });

  it("captures restricted private contribution count, milestone PRs, and merged highlight labels", () => {
    const result = computePassportAnalytics({
      login: "octocat",
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
      repositories: [],
      pullRequests: [
        {
          id: 501,
          number: 7,
          title: "Launch 3D passport canvas",
          html_url: "https://github.com/octocat/opensource-wrapped/pull/7",
          created_at: "2026-04-02T12:00:00Z",
          repository_url: "https://api.github.com/repos/octocat/opensource-wrapped",
          state: "closed",
          merged: true,
        },
      ],
      issues: [],
      calendar: {
        totalContributions: 42,
        commitContributions: 30,
        reviewContributions: 4,
        restrictedContributionsCount: 9,
        milestonePRs: {
          firstPullRequest: {
            title: "Initial commit",
            repository: "octocat/opensource-wrapped",
            url: "https://github.com/octocat/opensource-wrapped/pull/1",
            stateLabel: "MERGED",
          },
          popularPullRequest: {
            title: "Launch 3D passport canvas",
            repository: "octocat/opensource-wrapped",
            url: "https://github.com/octocat/opensource-wrapped/pull/7",
            stateLabel: "MERGED",
            commentCount: 11,
          },
        },
        days: [{ date: "2026-04-02", contributionCount: 5, weekday: 4 }],
      },
    });

    assert.equal(result.restrictedContributionsCount, 9);
    assert.equal(result.milestonePRs?.popularPullRequest?.commentCount, 11);
    assert.equal(result.highlights[0].stateLabel, "MERGED");
  });
});
