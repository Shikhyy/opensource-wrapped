import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { writeNarrative, type Evidence } from "./analysis.ts";

const mockProfileEvidence: Evidence = {
  id: "profile-1",
  kind: "profile",
  title: "testuser",
  url: "https://github.com/testuser",
};

const mockRepoEvidence: Evidence = {
  id: "repo-1",
  kind: "repository",
  title: "org/repo-name",
  url: "https://github.com/org/repo-name",
};

const mockPrEvidence: Evidence = {
  id: "pr-1",
  kind: "pull_request",
  title: "Fix performance issue in core module",
  url: "https://github.com/org/repo-name/pull/1",
};

const mockIssueEvidence: Evidence = {
  id: "issue-1",
  kind: "issue",
  title: "Typo in README",
  url: "https://github.com/org/repo-name/issues/1",
};

const mockMixedEvidence: Evidence[] = [
  mockProfileEvidence,
  mockRepoEvidence,
  mockPrEvidence,
  mockIssueEvidence,
];

describe("writeNarrative - evidence and metrics", () => {
  it("accepts evidence with metrics payload and produces 6 chapters", async () => {
    const result = await writeNarrative({
      login: "testuser",
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
      metrics: {
        authoredPullRequests: 5,
        authoredIssues: 3,
        publicRepositories: 12,
        coverage: {
          profile: "complete",
          repositories: "complete",
          pullRequests: "partial",
          issues: "partial",
          reviews: "unavailable",
          contributions: "unavailable",
        },
        warnings: [
          "Pull request search results were capped or incomplete.",
          "Reviews and the contribution calendar are not included in this report.",
        ],
      },
      evidence: mockMixedEvidence,
    });

    assert.ok(result.status === "complete" || result.status === "fallback");
    assert.equal(result.content.chapters.length, 6);
    assert.ok(result.content.closingLine.length > 0);
  });

  it("handles empty evidence array cleanly", async () => {
    const result = await writeNarrative({
      login: "testuser",
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
      metrics: {
        authoredPullRequests: 0,
        authoredIssues: 0,
        publicRepositories: 0,
        coverage: {
          profile: "complete",
          repositories: "complete",
          pullRequests: "complete",
          issues: "complete",
          reviews: "unavailable",
          contributions: "unavailable",
        },
        warnings: [],
      },
      evidence: [],
    });

    assert.equal(result.content.chapters.length, 6);
    assert.equal(new Set(result.content.chapters.map((c) => c.chapterId)).size, 6);
  });
});
