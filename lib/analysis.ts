import { z } from "zod";
import OpenAI from "openai";

const chapterSchema = z.object({
  chapterId: z.enum(["imprint", "terrain", "defining-work", "technical-dna", "human-side", "next-chapter"]),
  body: z.string().min(1).max(480),
  evidenceIds: z.array(z.string()).max(8),
});

const narrativeSchema = z.object({
  chapters: z.array(chapterSchema).length(6),
  closingLine: z.string().min(1).max(180),
});

export type Evidence = {
  id: string;
  kind: "profile" | "repository" | "pull_request" | "issue" | "organization";
  title: string;
  url: string;
  date?: string;
  detail?: string;
};

/**
 * Build the evidence pack for the AI narrative.
 * Supplies only structured, verified data — no raw API payloads, no secrets.
 */
function buildEvidencePack(input: {
  login: string;
  periodStart: string;
  periodEnd: string;
  metrics: {
    authoredPullRequests: number;
    authoredIssues: number;
    publicRepositories: number;
    coverage: Record<string, string>;
    warnings: string[];
  };
  evidence: Evidence[];
  highlightsSummary?: {
    topLanguages: string[];
    busiestMonth: string | null;
    busiestWeekday: string | null;
  };
}) {
  return {
    login: input.login,
    period: { start: input.periodStart, end: input.periodEnd },
    metrics: {
      ...input.metrics,
      warnings: input.metrics.warnings,
    },
    highlightsSummary: input.highlightsSummary,
    evidence: input.evidence,
  };
}

/**
 * Call Netlify AI Gateway server-side.
 * By default, instantiates `new OpenAI()` to read Netlify's auto-injected
 * OPENAI_API_KEY and OPENAI_BASE_URL; falls back to explicit
 * NETLIFY_AI_GATEWAY_KEY / NETLIFY_AI_GATEWAY_URL if needed.
 * A production deploy is required to activate the Gateway.
 */
async function callAIGateway(evidencePack: ReturnType<typeof buildEvidencePack>) {
  const hasInjectedOpenAI = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_BASE_URL);
  const explicitKey = process.env.NETLIFY_AI_GATEWAY_KEY;
  const explicitUrl = process.env.NETLIFY_AI_GATEWAY_URL;

  if (hasInjectedOpenAI || (explicitKey && explicitUrl)) {
    try {
      const client = hasInjectedOpenAI
        ? new OpenAI({ timeout: 18000, maxRetries: 1 })
        : new OpenAI({ apiKey: explicitKey, baseURL: explicitUrl, timeout: 18000, maxRetries: 1 });
      const response = await client.chat.completions.create({
        model: process.env.NETLIFY_AI_MODEL || "gpt-4o-mini",
        temperature: 0.45,
        max_tokens: 1100,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You are a technical archivist writing concise, grounded field notes for an engineering yearbook from verified contribution evidence only. Never invent numbers, counts, percentages, awards, rankings, percentiles, technical skills, impact, collaborators, or career outcomes. Write prose without digits or counts (use "this year" or month names instead of calendar years or numbers—all metrics belong in the UI cards). Do not call anyone an expert based on repository language metadata. Avoid cliché AI words: NEVER use "journey", "exemplifies", "dedication", "innovation", "landscape", "delve", "testament", "fostering", "showcase", "trajectory", "robust", "tapestry", "beacon", or "vibrant". Refer concretely to actual organization handles, repository names, and PR titles in the evidence pack. If evidence is sparse, state plainly what was or was not captured. Every chapter must include at least one exact evidence ID copied verbatim from evidence[].id. Keep each chapter body crisp (1-2 sentences, under 280 characters) and closingLine concrete (no clichés). Return JSON only: {"chapters":[{"chapterId":"...","body":"...","evidenceIds":["..."]}],"closingLine":"..."}. Use these exact six chapterId values once each: "imprint", "terrain", "defining-work", "technical-dna", "human-side", "next-chapter".',
          },
          { role: "user", content: JSON.stringify(evidencePack) },
        ],
      });
      const raw = response.choices[0]?.message?.content;
      if (!raw) throw new Error("AI Gateway returned an empty narrative");
      const parsed = narrativeSchema.parse(JSON.parse(raw));
      return { status: "complete" as const, content: parsed };
    } catch (err) {
      console.error("AI Gateway call failed, falling back to deterministic copy:", err);
    }
  }

  return { status: "fallback" as const, content: fallbackNarrative(evidencePack.evidence, evidencePack.highlightsSummary) };
}

/** Fallback narrative when AI Gateway is unavailable */
function fallbackNarrative(
  evidence: Evidence[],
  highlightsSummary?: {
    topLanguages: string[];
    busiestMonth: string | null;
    busiestWeekday: string | null;
  },
) {
  const ids = evidence.map((item) => item.id);
  const repoEvidence = evidence.filter((item) => item.kind === "repository");
  const prEvidence = evidence.filter((item) => item.kind === "pull_request");
  const issueEvidence = evidence.filter((item) => item.kind === "issue");
  const workEvidence = [...prEvidence, ...issueEvidence];

  const available = (list: Evidence[]) => (list.length ? list.slice(0, 3).map((item) => item.id) : ids.slice(0, 1));
  const langs = highlightsSummary?.topLanguages || [];
  const topLangCopy = langs.length
    ? `Public repository metadata centers on ${langs.slice(0, 3).join(", ")}, reflecting the stacks visible in these projects rather than an exhaustive skill ledger.`
    : "Repository language metadata was unavailable or unmarked in the collected public repositories.";

  const chapters = [
    {
      chapterId: "imprint" as const,
      body: `A year-to-date public passport for ${evidence.length > 0 ? evidence[0].title : "this contributor"}, assembled from verifiable GitHub activity${highlightsSummary?.busiestMonth ? ` with peak momentum around ${highlightsSummary.busiestMonth}` : ""}.`,
      evidenceIds: available(evidence.slice(0, 1)),
    },
    {
      chapterId: "terrain" as const,
      body: repoEvidence.length
        ? `Public work spans ${repoEvidence[0].title}${repoEvidence[1] ? `, ${repoEvidence[1].title}` : ""}${repoEvidence[2] ? `, and ${repoEvidence[2].title}` : ""}. Listing a repository reflects ownership, not uniform activity across every project.`
        : "Owned public repository details were not available in the collected public record.",
      evidenceIds: available(repoEvidence),
    },
    {
      chapterId: "defining-work" as const,
      body: prEvidence.length
        ? `Authored pull requests such as "${prEvidence[0].title}"${prEvidence[1] ? ` and "${prEvidence[1].title}"` : ""} anchor the concrete shipping trail for this window.`
        : issueEvidence.length
          ? `Authored issues including "${issueEvidence[0].title}" mark the public problem-solving record captured here.`
          : "No authored pull requests or issues were returned in the public search window for this period.",
      evidenceIds: available(workEvidence),
    },
    {
      chapterId: "technical-dna" as const,
      body: topLangCopy,
      evidenceIds: available(repoEvidence),
    },
    {
      chapterId: "human-side" as const,
      body: highlightsSummary?.busiestWeekday
        ? `Timestamped public activity clustered most visibly on ${highlightsSummary.busiestWeekday}, keeping strictly to observable records without guessing at private collaboration.`
        : "This report keeps strictly to verifiable public records and makes no assumptions about uncaptured reviews or private team dynamics.",
      evidenceIds: available(workEvidence.length ? workEvidence : evidence),
    },
    {
      chapterId: "next-chapter" as const,
      body: "An open-source passport built to outlast a green grid—every stamp, bar, and highlight remains linked to its source.",
      evidenceIds: available(evidence),
    },
  ];
  return { chapters, closingLine: "Filed in public repositories, one verified diff at a time." };
}

/** Validate narrative output and check evidence IDs */
function validateNarrative(
  content: {
    chapters: Array<{ chapterId: string; body: string; evidenceIds: string[] }>;
    closingLine: string;
  },
  evidence: Evidence[],
  periodYears: Set<string>,
) {
  const evidenceIds = evidence.map((item) => item.id);
  const evidenceIdSet = new Set(evidenceIds);
  const allowedNumericTokens = new Set<string>(periodYears);
  for (const item of evidence) {
    const matches = item.title.match(/\d+/g);
    if (matches) matches.forEach((m) => allowedNumericTokens.add(m));
  }

  // Filter any hallucinated IDs and verify every chapter retains valid grounded IDs (when evidence exists)
  for (const chapter of content.chapters) {
    chapter.evidenceIds = chapter.evidenceIds.filter((id) => evidenceIdSet.has(id));
  }
  const invalidEvidence =
    evidenceIds.length > 0 && content.chapters.some((chapter) => chapter.evidenceIds.length === 0);
  if (invalidEvidence) {
    throw new Error("Narrative cited no valid evidence IDs from the provided pack");
  }

  // Reject unverified numeric claims while permitting exact period years or literal evidence project numbers (e.g. x402)
  const hasUnverifiedNumber = (text: string) => {
    const matches = text.match(/\b\d+\b/g) || [];
    return matches.some((token) => !allowedNumericTokens.has(token));
  };
  if (content.chapters.some((chapter) => hasUnverifiedNumber(chapter.body))) {
    throw new Error("Narrative included an unverified numeric claim");
  }
  if (hasUnverifiedNumber(content.closingLine)) {
    throw new Error("Closing line included an unverified numeric claim");
  }

  const expectedOrder = ["imprint", "terrain", "defining-work", "technical-dna", "human-side", "next-chapter"];
  const chapterIds = content.chapters.map((c) => c.chapterId);
  if (new Set(chapterIds).size !== 6) {
    throw new Error("Narrative did not include all 6 unique chapters");
  }
  const sorted = [...content.chapters].sort(
    (a, b) => expectedOrder.indexOf(a.chapterId) - expectedOrder.indexOf(b.chapterId),
  );
  if (sorted.map((c) => c.chapterId).join(",") !== expectedOrder.join(",")) {
    throw new Error("Narrative chapter set mismatch");
  }

  return true;
}

export async function writeNarrative(input: {
  login: string;
  periodStart: string;
  periodEnd: string;
  metrics: {
    authoredPullRequests: number;
    authoredIssues: number;
    publicRepositories: number;
    coverage: Record<string, string>;
    warnings: string[];
  };
  evidence: Evidence[];
  highlightsSummary?: {
    topLanguages: string[];
    busiestMonth: string | null;
    busiestWeekday: string | null;
  };
}) {
  const evidencePack = buildEvidencePack({
    login: input.login,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    metrics: input.metrics,
    evidence: input.evidence,
    highlightsSummary: input.highlightsSummary,
  });

  const result = await callAIGateway(evidencePack);
  if (result.status === "fallback") {
    return { status: "fallback" as const, content: result.content };
  }

  try {
    const validated = narrativeSchema.parse(result.content);
    validateNarrative(
      validated,
      input.evidence,
      new Set([input.periodStart.slice(0, 4), input.periodEnd.slice(0, 4)]),
    );
    const chapterOrder = ["imprint", "terrain", "defining-work", "technical-dna", "human-side", "next-chapter"];
    validated.chapters.sort((a, b) => chapterOrder.indexOf(a.chapterId) - chapterOrder.indexOf(b.chapterId));
    return { status: "complete" as const, content: validated };
  } catch (validateError) {
    console.error("Narrative validation failed, falling back to deterministic copy:", validateError);
    return { status: "fallback" as const, content: fallbackNarrative(input.evidence, input.highlightsSummary) };
  }
}
