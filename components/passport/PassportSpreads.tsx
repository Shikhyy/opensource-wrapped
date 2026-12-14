"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Building2,
  Check,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Moon,
  RotateCcw,
  Share2,
  Sun,
} from "lucide-react";
import type { Evidence } from "@/lib/analysis";
import type { SpreadIndex } from "@/lib/passport/types";
import type { YearbookReportSnapshot } from "@/lib/reportTypes";

function chapterFor(report: YearbookReportSnapshot, id: string) {
  return report.narrative.content.chapters.find((c) => c.chapterId === id);
}

function evidenceFor(report: YearbookReportSnapshot, ids: string[] | undefined): Evidence[] {
  if (!ids?.length) return report.evidence.slice(0, 2);
  const set = new Set(ids);
  return report.evidence.filter((e) => set.has(e.id)).slice(0, 3);
}

/**
 * Engraved Grand Prix Circuit Telemetry SVG on Spread 4
 */
function EngravedMountainPlate() {
  return (
    <svg viewBox="0 0 460 160" className="engraved-plate" aria-hidden="true">
      <rect width="460" height="160" rx="4" fill="#151922" />
      {Array.from({ length: 7 }, (_, i) => (
        <line
          key={i}
          x1={56 + i * 58}
          y1="0"
          x2={56 + i * 58}
          y2="160"
          stroke="rgba(244,239,227,0.08)"
          strokeWidth="1"
        />
      ))}
      <path
        d="M54 114 C46 56, 134 32, 206 60 C272 86, 316 26, 396 48 C432 58, 418 124, 344 122 L120 122 C80 122, 58 124, 54 114 Z"
        fill="none"
        stroke="#F4EFE3"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M54 114 C46 56, 134 32, 206 60"
        fill="none"
        stroke="#D92B2B"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle cx="206" cy="60" r="4.5" fill="#E5BC38" />
      <circle cx="396" cy="48" r="4.5" fill="#F4EFE3" />
      <rect x="220" y="114" width="6" height="16" fill="#E5BC38" />
    </svg>
  );
}

/**
 * Engraved Single-Seater F1 Telemetry Blueprint SVG inside Polaroid
 */
function EngravedSailboatPlate() {
  return (
    <svg viewBox="0 0 220 150" className="polaroid-art" aria-hidden="true">
      <rect width="220" height="150" fill="#151922" />
      <line x1="0" y1="75" x2="220" y2="75" stroke="rgba(244,239,227,0.12)" strokeWidth="1" strokeDasharray="4 4" />
      <line x1="110" y1="14" x2="110" y2="136" stroke="rgba(244,239,227,0.12)" strokeWidth="1" strokeDasharray="4 4" />
      {/* Front wing */}
      <rect x="24" y="54" width="12" height="42" rx="2" fill="#D92B2B" />
      {/* Chassis & nosecone */}
      <path d="M36 69 L92 60 L166 56 L184 75 L166 94 L92 90 L36 81 Z" fill="#F4EFE3" />
      {/* Sidepods */}
      <rect x="92" y="52" width="54" height="46" rx="6" fill="#D92B2B" opacity="0.88" />
      {/* Cockpit halo */}
      <ellipse cx="108" cy="75" rx="16" ry="9" fill="#151922" />
      <circle cx="110" cy="75" r="4.5" fill="#E5BC38" />
      {/* 4 Wheels */}
      <rect x="46" y="42" width="22" height="11" rx="2" fill="#2A303C" stroke="#F4EFE3" strokeWidth="1" />
      <rect x="46" y="97" width="22" height="11" rx="2" fill="#2A303C" stroke="#F4EFE3" strokeWidth="1" />
      <rect x="150" y="40" width="24" height="13" rx="2" fill="#2A303C" stroke="#F4EFE3" strokeWidth="1" />
      <rect x="150" y="97" width="24" height="13" rx="2" fill="#2A303C" stroke="#F4EFE3" strokeWidth="1" />
      {/* Rear wing */}
      <rect x="184" y="48" width="11" height="54" rx="2" fill="#E5BC38" />
    </svg>
  );
}

/**
 * Subtle Concentric Racing Circuit Chicane Watermark SVG
 */
function FingerprintWatermark() {
  return (
    <svg viewBox="0 0 240 240" className="page-watermark-svg" aria-hidden="true">
      {Array.from({ length: 10 }, (_, idx) => {
        const inset = 22 + idx * 9;
        return (
          <rect
            key={idx}
            x={inset}
            y={inset}
            width={240 - inset * 2}
            height={240 - inset * 2}
            rx={32 + idx * 3}
            fill="none"
            stroke="#D92B2B"
            strokeWidth="1"
            strokeDasharray={idx % 2 === 0 ? "none" : "5 4"}
            opacity="0.1"
          />
        );
      })}
    </svg>
  );
}

/**
 * Checkered Flag & Rosso Corsa Apex Telemetry Dot Matrix for Podium Pass
 */
function DotMatrixKeepsakeArt() {
  const cols = 19;
  const rows = 13;
  const dots: { r: number; c: number; tone: "sun" | "peak" | "meadow-light" | "meadow-deep" | "sky" }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isFlagArea = r <= 5 && c >= 10;
      const isChecker = isFlagArea && (r + c) % 2 === 0;
      const apexY = 9.8 - Math.sin((c / 18) * Math.PI) * 3.5;
      const isApex = Math.abs(r - apexY) <= 1.1;
      let tone: "sun" | "peak" | "meadow-light" | "meadow-deep" | "sky" = "sky";
      if (isChecker) tone = "meadow-deep";
      else if (isFlagArea) tone = "sun";
      else if (isApex) tone = "peak";
      else if (r >= 10) tone = "meadow-light";
      dots.push({ r, c, tone });
    }
  }
  return (
    <div className="keepsake-dot-grid" aria-hidden="true">
      {dots.map((d) => (
        <span key={`${d.r}-${d.c}`} className={`dot-tone-${d.tone}`} />
      ))}
    </div>
  );
}

export function renderPassportKeepsakePng(report: YearbookReportSnapshot) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1600;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Pit-lane asphalt border & FIA timing grid
  ctx.fillStyle = "#161922";
  ctx.fillRect(0, 0, 1200, 1600);
  ctx.strokeStyle = "rgba(244,239,227,0.12)";
  ctx.lineWidth = 2;
  for (let x = 80; x <= 1120; x += 65) {
    ctx.beginPath();
    ctx.moveTo(x, 80);
    ctx.lineTo(x, 1520);
    ctx.stroke();
  }
  for (let y = 80; y <= 1520; y += 65) {
    ctx.beginPath();
    ctx.moveTo(80, y);
    ctx.lineTo(1120, y);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#D92B2B" : "#F4EFE3";
    ctx.fillRect(80 + i * 65, 68, 65, 10);
    ctx.fillRect(80 + i * 65, 1522, 65, 10);
  }

  // Cream perforated Paddock Keepsake card
  ctx.fillStyle = "#F4EFE1";
  ctx.beginPath();
  ctx.roundRect(130, 130, 940, 1340, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(22,25,28,0.28)";
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 3;
  ctx.strokeRect(160, 160, 880, 1280);
  ctx.setLineDash([]);

  ctx.fillStyle = "#171A1D";
  ctx.font = "700 44px 'Avenir Next', sans-serif";
  ctx.fillText("OpenSource Paddock Pass", 205, 255);
  ctx.fillStyle = "#D92B2B";
  ctx.font = "800 68px 'Avenir Next Condensed', Impact, sans-serif";
  ctx.fillText((report.profile.name || report.profile.login).toUpperCase(), 205, 345);
  ctx.fillStyle = "rgba(23,26,29,0.6)";
  ctx.font = "600 24px ui-monospace, Menlo, monospace";
  ctx.fillText(`@${report.profile.login}  ·  ${report.period.start} — ${report.period.end}`, 205, 395);

  // Key stats row
  const stats = [
    {
      label: report.metrics.totalContributions !== null && report.metrics.totalContributions !== undefined
        ? "CONTRIBUTIONS"
        : "PUBLIC REPOS",
      val: String(
        report.metrics.totalContributions ?? report.metrics.publicRepositories,
      ),
    },
    { label: "AUTHORED PRs", val: String(report.metrics.authoredPullRequests) },
    { label: "AUTHORED ISSUES", val: String(report.metrics.authoredIssues) },
  ];
  stats.forEach((st, idx) => {
    const sx = 205 + idx * 270;
    ctx.fillStyle = "#171A1D";
    ctx.font = "800 84px 'Avenir Next Condensed', sans-serif";
    ctx.fillText(st.val, sx, 540);
    ctx.fillStyle = "rgba(23,26,29,0.58)";
    ctx.font = "700 20px ui-monospace, Menlo, monospace";
    ctx.fillText(st.label, sx, 580);
  });

  // 12 Month stamps mini row
  const months = report.analytics?.months || [];
  months.forEach((m, i) => {
    const cx = 250 + (i % 6) * 140;
    const cy = 720 + Math.floor(i / 6) * 140;
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    if (report.analytics?.busiestMonth?.label === m.label && m.count > 0) {
      ctx.fillStyle = "#2F4EC8";
      ctx.fill();
      ctx.fillStyle = "#F4EFE1";
    } else {
      ctx.strokeStyle = m.count > 0 ? "#2F4EC8" : "rgba(47,78,200,0.28)";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = m.count > 0 ? "#2F4EC8" : "rgba(47,78,200,0.4)";
    }
    ctx.textAlign = "center";
    ctx.font = "700 22px ui-monospace, Menlo, monospace";
    ctx.fillText(m.label, cx, cy + 7);
  });
  ctx.textAlign = "left";

  // Closing line
  ctx.fillStyle = "#171A1D";
  ctx.font = "italic 400 38px Georgia, serif";
  const words = report.narrative.content.closingLine.split(" ");
  let line = "";
  let y = 1090;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 760) {
      ctx.fillText(line, 205, y);
      line = w;
      y += 50;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 205, y);

  ctx.fillStyle = "rgba(23,26,29,0.56)";
  ctx.font = "600 20px ui-monospace, Menlo, monospace";
  ctx.fillText("VERIFIED PUBLIC RECORD // OPENSOURCE WRAPPED", 205, 1380);

  const link = document.createElement("a");
  link.download = `opensource-passport-${report.profile.login}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

type SpreadProps = {
  spread: SpreadIndex;
  report: YearbookReportSnapshot;
  halftonePortraitUrl: string | null;
  onGoToSpread: (target: SpreadIndex) => void;
  onOpenCoverage: () => void;
  onResetToCover?: () => void;
  allowReset?: boolean;
};

export function PassportSpreadOverlay({
  spread,
  report,
  halftonePortraitUrl,
  onGoToSpread,
  onOpenCoverage,
  onResetToCover,
  allowReset = true,
}: SpreadProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [workFilter, setWorkFilter] = useState<"all" | "pull_request" | "issue">("all");
  const [copied, setCopied] = useState(false);

  const analytics = report.analytics!;
  const displayName = (report.profile.name || report.profile.login).toUpperCase();

  const handleCopyShare = async () => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${report.reportUrl}`
        : report.reportUrl;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleNativeShare = async () => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${report.reportUrl}`
        : report.reportUrl;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${report.profile.name || report.profile.login} — OpenSource Passport`,
          text: report.narrative.content.closingLine,
          url: fullUrl,
        });
      } catch {
        await handleCopyShare();
      }
    } else {
      await handleCopyShare();
    }
  };

  if (spread === 1) {
    const imprint = chapterFor(report, "imprint");
    const imprintEvidence = evidenceFor(report, imprint?.evidenceIds);
    const activeMonthObj = analytics.months.find((m) => m.label === hoveredMonth);

    return (
      <div className="spread-grid spread-id-stamps">
        {/* LEFT PAGE: Passport Identity */}
        <article className="page-sheet page-cream page-relative">
          <FingerprintWatermark />
          <header className="page-eyebrow">
            <span>[01] · THE IMPRINT</span>
            <span>YOUR PASS</span>
          </header>

          <div className="id-top-row">
            <div className="id-portrait-frame">
              {halftonePortraitUrl ? (
                <Image
                  src={halftonePortraitUrl}
                  alt={`Driver credential portrait of @${report.profile.login}`}
                  width={320}
                  height={320}
                  unoptimized
                  className="id-portrait-img"
                />
              ) : (
                <div className="id-portrait-placeholder">
                  {report.profile.login.slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="id-portrait-tag">DRIVER PHOTO</span>
            </div>

            <div className="id-stats-col">
              <div>
                <small>
                  {analytics.activeDays !== null ? "ACTIVE DAYS" : "PUBLIC REPOS"}
                </small>
                <strong>
                  {analytics.activeDays !== null
                    ? analytics.activeDays
                    : report.metrics.publicRepositories}
                </strong>
              </div>
              <div>
                <small>AUTHORED PRs</small>
                <strong>{report.metrics.authoredPullRequests}</strong>
              </div>
              <div>
                <small>AUTHORED ISSUES</small>
                <strong>{report.metrics.authoredIssues}</strong>
              </div>
            </div>
          </div>

          <h2 className="id-display-name">{displayName}</h2>
          {analytics.restrictedContributionsCount !== null &&
          analytics.restrictedContributionsCount !== undefined &&
          analytics.restrictedContributionsCount > 0 ? (
            <p className="id-private-note">
              Includes +{analytics.restrictedContributionsCount} private/internal contributions (count only via connected GitHub read:user).
            </p>
          ) : null}
          <p className="spread-prose">{imprint?.body}</p>

          <div className="spread-evidence-row">
            {imprintEvidence.map((ev) => (
              <a key={ev.id} href={ev.url} target="_blank" rel="noreferrer">
                <span className="ev-pill-label">
                  {ev.kind.replace("_", " ")} · {ev.title}
                </span>
                <ArrowUpRight size={11} />
              </a>
            ))}
          </div>

          <footer className="id-mrz">
            <span>
              {`P<GITHUB<<${report.profile.login.toUpperCase().replace(/[^A-Z0-9]/g, "<")}<<<<<<<<<<<<<<<<<<<<`.slice(
                0,
                38,
              )}
            </span>
            <span>
              {`${report.period.start.slice(0, 4)}<<OSWRAPPED<<${report.slug.slice(0, 10).toUpperCase()}<<<<<<<<<<<<`.slice(
                0,
                38,
              )}
            </span>
          </footer>
        </article>

        {/* RIGHT PAGE: 12 MONTHS, STAMPED */}
        <article className="page-sheet page-cream page-relative">
          <div className="page-vertical-stamp" aria-hidden="true">
            OPEN SOURCE
          </div>
          <header className="page-eyebrow">
            <span>
              {analytics.monthSource === "calendar"
                ? "FULL CONTRIBUTION CALENDAR"
                : "AUTHORED PRs & ISSUES ONLY"}
            </span>
            <button type="button" className="coverage-link-btn" onClick={onOpenCoverage}>
              Coverage ledger
            </button>
          </header>

          <h2 className="stamps-title">12 ROUNDS, STAMPED</h2>
          <p className="stamps-subtitle">
            {activeMonthObj
              ? `${activeMonthObj.label}: ${activeMonthObj.count} ${
                  analytics.monthSource === "calendar" ? "contributions" : "authored items"
                }${activeMonthObj.activeDays > 0 ? ` across ${activeMonthObj.activeDays} days` : ""}.`
              : analytics.busiestMonth
                ? `Active in ${analytics.activeMonthCount} of 12 months. ${analytics.busiestMonth.label} led with ${analytics.busiestMonth.count}.`
                : "No dated public activity recorded in this window."}
          </p>

          <div className="stamps-grid" role="list" aria-label="Monthly activity stamps">
            {analytics.months.map((m) => {
              const isPeak = analytics.busiestMonth?.label === m.label && m.count > 0;
              const isActive = m.count > 0;
              return (
                <button
                  key={m.label}
                  type="button"
                  role="listitem"
                  className={`month-stamp ${isPeak ? "is-peak" : isActive ? "is-active" : "is-empty"}`}
                  onMouseEnter={() => setHoveredMonth(m.label)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  onFocus={() => setHoveredMonth(m.label)}
                  onBlur={() => setHoveredMonth(null)}
                  aria-label={`${m.label}: ${m.count} items`}
                >
                  <span className="stamp-ring">
                    <b>{m.label}</b>
                    <small>{isActive ? m.count : "—"}</small>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hello-sticker" aria-label={`Paddock credential sticker for ${report.profile.login}`}>
            <span className="hello-head">PADDOCK</span>
            <span className="hello-sub">driver id</span>
            <span className="hello-name">@{report.profile.login}</span>
          </div>
        </article>
      </div>
    );
  }

  if (spread === 2) {
    const terrain = chapterFor(report, "terrain");
    const terrainEvidence = evidenceFor(report, terrain?.evidenceIds);
    const heroValue =
      analytics.totalContributions ??
      report.metrics.authoredPullRequests + report.metrics.authoredIssues;
    const heroLabel =
      analytics.totalContributions !== null
        ? "total contributions in period."
        : "authored PRs & issues collected.";
    const orgs = analytics.organizations || [];
    const contribRepos = analytics.contributedRepositories || [];

    return (
      <div className="spread-grid spread-coral">
        <article className="page-sheet page-coral page-terrain-patterned">
          <header className="page-eyebrow dark">
            <span>[02] · THE TERRAIN</span>
            <span>{report.period.start.slice(0, 4)}</span>
          </header>

          <div className="coral-hero-num">{heroValue}</div>
          <p className="coral-hero-sub">{heroLabel}</p>
          <p className="spread-prose dark">{terrain?.body}</p>

          <div className="terrain-orgs-block">
            <span className="terrain-subhead">
              <Building2 size={12} /> CONSTRUCTORS &amp; COMMUNITIES
            </span>
            {orgs.length > 0 ? (
              <div className="org-chips-grid">
                {orgs.slice(0, 4).map((org) => (
                  <a
                    key={org.login}
                    href={org.url}
                    target="_blank"
                    rel="noreferrer"
                    className="org-chip-card"
                  >
                    <span className="org-chip-avatar" aria-hidden="true">
                      {org.login.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="org-chip-info">
                      <strong>@{org.login}</strong>
                      <small>
                        {org.kind === "contributed_org"
                          ? `${org.signalCount} signals · ${org.repoCount} ${org.repoCount === 1 ? "repo" : "repos"}`
                          : org.kind === "external_community"
                            ? `${org.signalCount} external signals`
                            : "Public org member"}
                      </small>
                    </span>
                    <ArrowUpRight size={11} className="org-chip-arrow" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="terrain-empty-note">
                No public organizations or external repo contributions captured in this window.
              </p>
            )}
          </div>

          <div className="spread-evidence-row dark">
            {terrainEvidence.map((ev) => (
              <a key={ev.id} href={ev.url} target="_blank" rel="noreferrer">
                <span className="ev-pill-label">
                  {ev.kind.replace("_", " ")} · {ev.title}
                </span>
                <ArrowUpRight size={11} />
              </a>
            ))}
          </div>
        </article>

        <article className="page-sheet page-coral page-terrain-right">
          <div className="terrain-metrics-col">
            <div className="coral-stats-compact">
              <div className="coral-stat">
                <strong>{report.metrics.publicRepositories}</strong>
                <span>PUBLIC REPOS</span>
              </div>
              <div className="coral-stat">
                <strong>{report.metrics.authoredPullRequests}</strong>
                <span>AUTHORED PRs</span>
              </div>
              <div className="coral-stat">
                <strong>{report.metrics.authoredIssues}</strong>
                <span>AUTHORED ISSUES</span>
              </div>
            </div>

            <div className="contrib-repos-block">
              <span className="terrain-subhead">
                <GitBranch size={12} /> CIRCUITS CONTRIBUTED TO
              </span>
              {contribRepos.length > 0 ? (
                <ul className="contrib-repos-list">
                  {contribRepos.slice(0, 4).map((repo) => (
                    <li key={repo.fullName}>
                      <a href={repo.url} target="_blank" rel="noreferrer">
                        <span className="repo-item-name">{repo.fullName}</span>
                        <span className="repo-item-meta">
                          {repo.prCount > 0 ? `${repo.prCount} ${repo.prCount === 1 ? "PR" : "PRs"}` : ""}
                          {repo.commitCount > 0
                            ? `${repo.prCount > 0 ? " · " : ""}${repo.commitCount} ${repo.commitCount === 1 ? "commit" : "commits"}`
                            : ""}
                          {repo.prCount === 0 && repo.commitCount === 0 && repo.issueCount > 0
                            ? `${repo.issueCount} ${repo.issueCount === 1 ? "issue" : "issues"}`
                            : ""}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="terrain-empty-note">
                  No repository activity signals recorded in this window.
                </p>
              )}
            </div>

            <div className="foil-seal" aria-label="Verified public GitHub record seal">
              <Award size={18} />
              <span>PUBLIC<br />RECORD</span>
            </div>
          </div>

          <div className="barcode-foldout">
            <div className="barcode-head">
              <span>{report.period.start.slice(0, 4)}</span>
              <span>
                {analytics.monthSource === "calendar" ? "DAILY DENSITY" : "ITEM TIMELINE"}
              </span>
            </div>
            <div className="barcode-rows">
              {analytics.months.map((m, idx) => (
                <div
                  key={m.label}
                  className="barcode-row"
                  title={`${m.label}: ${m.count}`}
                >
                  <span className="barcode-month">{m.label}</span>
                  <div className="barcode-bars" aria-hidden="true">
                    {analytics.monthlyBarcode[idx]?.map((weight, bIdx) => (
                      <span
                        key={bIdx}
                        style={{
                          width: weight > 0 ? `${Math.max(2, Math.round(weight * 5))}px` : "1.5px",
                          opacity: weight > 0 ? 0.35 + weight * 0.65 : 0.14,
                        }}
                      />
                    ))}
                  </div>
                  <span className="barcode-count">{m.count > 0 ? m.count : ""}</span>
                </div>
              ))}
            </div>
            <div className="barcode-foot">
              <span>VERIFIED TIMESTAMPS</span>
              <button type="button" onClick={onOpenCoverage}>
                SCOPE
              </button>
            </div>
          </div>
        </article>
      </div>
    );
  }

  if (spread === 3) {
    const defining = chapterFor(report, "defining-work");
    const defEvidence = evidenceFor(report, defining?.evidenceIds);
    const filteredHighlights =
      workFilter === "all"
        ? analytics.highlights
        : analytics.highlights.filter((item) => item.kind === workFilter);

    return (
      <div className="spread-grid spread-ochre">
        <article className="page-sheet page-ochre page-ochre-dotted">
          <header className="page-eyebrow dark">
            <span>[03] · THE DEFINING WORK</span>
            <span>SHIPPED RECORD</span>
          </header>

          <div className="ochre-hero-num">{analytics.highlights.length}</div>
          <p className="coral-hero-sub">
            verified work highlights from {report.metrics.authoredPullRequests} PRs &amp;{" "}
            {report.metrics.authoredIssues} issues.
          </p>

          <div className="ochre-barcode" aria-hidden="true">
            {Array.from({ length: 34 }, (_, i) => (
              <span
                key={i}
                style={{ width: `${((i * 5 + 2) % 4) + 1.5}px` }}
              />
            ))}
          </div>

          {analytics.milestonePRs?.firstPullRequest || analytics.milestonePRs?.popularPullRequest ? (
            <div className="ochre-milestones">
              {analytics.milestonePRs.firstPullRequest ? (
                <a
                  href={analytics.milestonePRs.firstPullRequest.url}
                  target="_blank"
                  rel="noreferrer"
                  className="milestone-chip"
                >
                  <small>FIRST PR OF PERIOD</small>
                  <strong>{analytics.milestonePRs.firstPullRequest.title}</strong>
                  <span>{analytics.milestonePRs.firstPullRequest.repository}</span>
                </a>
              ) : null}
              {analytics.milestonePRs.popularPullRequest ? (
                <a
                  href={analytics.milestonePRs.popularPullRequest.url}
                  target="_blank"
                  rel="noreferrer"
                  className="milestone-chip"
                >
                  <small>
                    MOST DISCUSSED PR
                    {typeof analytics.milestonePRs.popularPullRequest.commentCount === "number"
                      ? ` · ${analytics.milestonePRs.popularPullRequest.commentCount} COMMENTS`
                      : ""}
                  </small>
                  <strong>{analytics.milestonePRs.popularPullRequest.title}</strong>
                  <span>{analytics.milestonePRs.popularPullRequest.repository}</span>
                </a>
              ) : null}
            </div>
          ) : null}

          <p className="spread-prose dark">{defining?.body}</p>

          <div className="spread-evidence-row dark">
            {defEvidence.map((ev) => (
              <a key={ev.id} href={ev.url} target="_blank" rel="noreferrer">
                <span className="ev-pill-label">
                  {ev.kind.replace("_", " ")} · {ev.title}
                </span>
                <ArrowUpRight size={11} />
              </a>
            ))}
          </div>
        </article>

        <article className="page-sheet page-cream page-relative">
          <div className="page-edge-sticker" aria-hidden="true">
            <span>SHIPPED</span>
            <b>{report.period.start.slice(0, 4)}</b>
          </div>

          <header className="page-eyebrow">
            <span>HIGHLIGHTED WORK</span>
            <span>WITH RECEIPTS</span>
          </header>

          <div className="timeline-head-row">
            <h2 className="timeline-heading">Work you shipped.</h2>
            <div className="work-filter-pills" role="group" aria-label="Filter highlights">
              {[
                { key: "all", label: "ALL" },
                { key: "pull_request", label: "PRs" },
                { key: "issue", label: "ISSUES" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={workFilter === tab.key ? "is-active" : ""}
                  onClick={() => setWorkFilter(tab.key as "all" | "pull_request" | "issue")}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredHighlights.length === 0 ? (
            <div className="empty-spread-note">
              <p>
                {workFilter === "all"
                  ? "No public pull requests, issues, or repositories were retrieved in this date window."
                  : `No ${workFilter === "pull_request" ? "pull requests" : "issues"} among the highlighted records.`}
              </p>
              <button type="button" onClick={onOpenCoverage}>
                Inspect coverage ledger
              </button>
            </div>
          ) : (
            <ul className="work-timeline">
              {filteredHighlights.map((item) => (
                <li key={item.id}>
                  <a href={item.url} target="_blank" rel="noreferrer" className="work-row">
                    <span className={`work-badge badge-${item.kind}`}>{item.badge}</span>
                    <span className="work-main">
                      <strong>{item.title}</strong>
                      <small>
                        {item.repository} · {item.stateLabel}
                        {item.date ? ` · ${item.date.slice(0, 10)}` : ""}
                      </small>
                    </span>
                    <span className="work-bar" aria-hidden="true" />
                    <ExternalLink size={13} className="work-ext" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    );
  }

  if (spread === 4) {
    const dna = chapterFor(report, "technical-dna");
    const dnaEvidence = evidenceFor(report, dna?.evidenceIds);

    return (
      <div className="spread-grid spread-dna">
        <article className="page-sheet page-cream page-dna-left">
          <header className="page-eyebrow">
            <span>[04] · TECHNICAL DNA</span>
            <span>OBSERVED STACKS</span>
          </header>

          <div className="dna-hero-num">{analytics.languages.length}</div>
          <p className="dna-hero-sub">
            primary languages observed across {report.metrics.publicRepositories} public
            repositories.
          </p>
          <p className="spread-prose">{dna?.body}</p>
          <p className="dna-caveat">
            Repository language metadata reflects project primary languages, not a complete
            measure of personal proficiency.
          </p>

          <div className="dna-mountain-wrap">
            <EngravedMountainPlate />
          </div>
        </article>

        <article className="page-sheet page-cream page-dna-right">
          <div className="marathon-pass">
            <div className="marathon-pass-head">
              <span>TECHNICAL DNA · {report.period.start.slice(0, 4)}</span>
              <span>REPO METADATA</span>
            </div>
            <div className="marathon-pass-body">
              {analytics.languages.length === 0 ? (
                <p className="empty-pass-copy">
                  No primary repository language metadata was available for this profile.
                </p>
              ) : (
                <ul className="lang-ledger">
                  {analytics.languages.map((lang) => (
                    <li key={lang.name}>
                      <span className="lang-dot" style={{ background: lang.color }} />
                      <span className="lang-name">{lang.name}</span>
                      <span className="lang-repos">
                        {lang.repoCount} {lang.repoCount === 1 ? "repo" : "repos"}
                      </span>
                      <strong className="lang-share">{lang.sharePercent}%</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {analytics.languages.length > 0 && (
            <div className="spectrum-ribbon-card">
              <div className="spectrum-bar" aria-label="Repository language proportion bar">
                {analytics.languages.map((lang) => (
                  <span
                    key={lang.name}
                    style={{
                      width: `${Math.max(6, lang.sharePercent)}%`,
                      background: lang.color,
                    }}
                    title={`${lang.name}: ${lang.sharePercent}%`}
                  />
                ))}
              </div>
              <div className="spectrum-foot">
                <span>TOP OBSERVED REPOSITORIES</span>
                <span>{analytics.topRepositories.length} LISTED</span>
              </div>
            </div>
          )}

          {analytics.topRepositories.length > 0 && (
            <div className="top-repos-grid">
              {analytics.topRepositories.slice(0, 4).map((repo) => (
                <a
                  key={repo.id}
                  href={repo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="top-repo-chip"
                >
                  <span className="top-repo-name">{repo.fullName}</span>
                  <small>
                    {repo.language || "Public"}
                    {repo.stars > 0 ? ` · ★ ${repo.stars}` : ""}
                  </small>
                </a>
              ))}
            </div>
          )}

          <div className="spread-evidence-row">
            {dnaEvidence.map((ev) => (
              <a key={ev.id} href={ev.url} target="_blank" rel="noreferrer">
                <span className="ev-pill-label">
                  {ev.kind.replace("_", " ")} · {ev.title}
                </span>
                <ArrowUpRight size={11} />
              </a>
            ))}
          </div>
        </article>
      </div>
    );
  }

  if (spread === 5) {
    const human = chapterFor(report, "human-side");
    const humanEvidence = evidenceFor(report, human?.evidenceIds);
    const maxHour = Math.max(1, ...analytics.hours.map((h) => h.count));
    const maxWeekday = Math.max(1, ...analytics.weekdays.map((w) => w.count));
    const hoveredDayObj = analytics.weekdays.find((w) => w.label === hoveredDay);

    const headline = analytics.busiestWeekday
      ? `Most visible on\n${analytics.busiestWeekday.fullName}s.`
      : "Built in the\ncompany of others.";

    return (
      <div className="spread-grid spread-rhythm">
        <article className="page-sheet page-cobalt">
          <header className="page-eyebrow light">
            <span>[05] · THE HUMAN SIDE</span>
            <span>RHYTHM &amp; REVIEWS</span>
          </header>

          <h2 className="cobalt-serif-title">
            {headline.split("\n").map((line, i) => (
              <span key={i}>{line}</span>
            ))}
          </h2>

          <div className="clock-dial-wrap">
            <svg viewBox="0 0 240 240" className="clock-dial-svg" aria-label="24 hour activity dial">
              <circle cx="120" cy="120" r="56" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
              {analytics.hours.map((hr) => {
                const angle = (hr.hour / 24) * Math.PI * 2 - Math.PI / 2;
                const len = hr.count > 0 ? 14 + (hr.count / maxHour) * 44 : 10;
                const x1 = 120 + Math.cos(angle) * 60;
                const y1 = 120 + Math.sin(angle) * 60;
                const x2 = 120 + Math.cos(angle) * (60 + len);
                const y2 = 120 + Math.sin(angle) * (60 + len);
                return (
                  <line
                    key={hr.hour}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={hr.count > 0 ? "#F5D04B" : "rgba(255,255,255,0.25)"}
                    strokeWidth={hr.count > 0 ? "5.5" : "3.5"}
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>
            <div className="clock-center-label">
              <Sun size={13} />
              <strong>{analytics.peakWindowLabel || "PUBLIC RECORD"}</strong>
              <Moon size={12} />
            </div>
          </div>

          <p className="spread-prose light">{human?.body}</p>

          <div className="cobalt-review-pill">
            {analytics.reviewContributions !== null
              ? `${analytics.reviewContributions} pull request reviews captured`
              : "Review counts unavailable without GITHUB_TOKEN"}
          </div>
        </article>

        <article className="page-sheet page-cream page-rhythm-right">
          <div className="rhythm-top-row">
            <div className="streak-block">
              <small>
                {analytics.longestStreakDays !== null
                  ? "YOUR LONGEST STREAK"
                  : "PUBLIC REPOSITORIES"}
              </small>
              <strong>
                {analytics.longestStreakDays !== null
                  ? analytics.longestStreakDays
                  : report.metrics.publicRepositories}
              </strong>
              <span>
                {analytics.longestStreakDays !== null
                  ? "days in a row."
                  : "owned public repos."}
              </span>
              {analytics.longestStreakRange && (
                <em>
                  {analytics.longestStreakRange.start} → {analytics.longestStreakRange.end}
                </em>
              )}
            </div>

            <div className="polaroid-card">
              <span className="polaroid-tape" aria-hidden="true" />
              <EngravedSailboatPlate />
              <div className="polaroid-caption">
                <span>@{report.profile.login}</span>
                <small>PIT WALL TELEMETRY</small>
              </div>
              <div className="rubber-seal" aria-hidden="true">
                {analytics.cadenceArchetype ? (
                  <>
                    {analytics.cadenceArchetype.split(" ")[0]}
                    <br />
                    {analytics.cadenceArchetype.split(" ").slice(1).join(" ")}
                  </>
                ) : (
                  <>
                    PUBLIC
                    <br />
                    EVIDENCE
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="weekday-chart-block">
            <div className="weekday-chart-head">
              <span>
                {hoveredDayObj
                  ? `${hoveredDayObj.fullName}: ${hoveredDayObj.count} ${
                      analytics.weekdaySource === "calendar" ? "contributions" : "authored items"
                    }`
                  : `YOUR TYPICAL WEEK (${
                      analytics.weekdaySource === "calendar"
                        ? "CALENDAR"
                        : "AUTHORED PRs & ISSUES"
                    })`}
              </span>
            </div>
            <div className="weekday-bars" role="list" aria-label="Day of week activity">
              {analytics.weekdays.map((wd) => {
                const pct = Math.max(10, Math.round((wd.count / maxWeekday) * 100));
                const isPeak = analytics.busiestWeekday?.label === wd.label && wd.count > 0;
                return (
                  <button
                    key={wd.label}
                    type="button"
                    role="listitem"
                    className={`weekday-bar-col ${isPeak ? "is-peak" : ""}`}
                    onMouseEnter={() => setHoveredDay(wd.label)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onFocus={() => setHoveredDay(wd.label)}
                    onBlur={() => setHoveredDay(null)}
                    aria-label={`${wd.fullName}: ${wd.count}`}
                  >
                    <span className="bar-track">
                      <span className="bar-fill" style={{ height: `${wd.count > 0 ? pct : 8}%` }} />
                    </span>
                    <small>{wd.label}</small>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="spread-evidence-row">
            {humanEvidence.map((ev) => (
              <a key={ev.id} href={ev.url} target="_blank" rel="noreferrer">
                <span className="ev-pill-label">
                  {ev.kind.replace("_", " ")} · {ev.title}
                </span>
                <ArrowUpRight size={11} />
              </a>
            ))}
          </div>
        </article>
      </div>
    );
  }

  // Spread 6: Closing Keepsake Card
  const nextChapter = chapterFor(report, "next-chapter");

  return (
    <div className="keepsake-card-ui">
      <div className="keepsake-perforation">
        <div className="keepsake-head">
          <div>
            <h2>Podium Finish.<br />Season Archive</h2>
          </div>
          <div className="keepsake-year">
            <span>Paddock Pass</span>
            <strong>2026 → 2027</strong>
          </div>
        </div>

        <div className="keepsake-art-box">
          <DotMatrixKeepsakeArt />
        </div>

        <p className="keepsake-closing-line">{report.narrative.content.closingLine}</p>
        <p className="keepsake-body">{nextChapter?.body}</p>

        <div className="keepsake-summary-strip">
          <span>
            <b>
              {report.metrics.totalContributions ??
                report.metrics.authoredPullRequests + report.metrics.authoredIssues}
            </b>
            {report.metrics.totalContributions !== null ? "CONTRIBUTIONS" : "PRs + ISSUES"}
          </span>
          <span>
            <b>{report.metrics.publicRepositories}</b>
            PUBLIC REPOS
          </span>
          <span>
            <b>{analytics.activeMonthCount}/12</b>
            MONTHS
          </span>
        </div>

        <div className="keepsake-actions">
          <button type="button" className="keepsake-btn-primary" onClick={handleCopyShare}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Report link copied" : "Copy shareable link"}
          </button>

          <div className="keepsake-btn-row">
            <a href={report.reportUrl} className="keepsake-btn-secondary">
              Public URL <ArrowUpRight size={14} />
            </a>
            <button
              type="button"
              className="keepsake-btn-secondary"
              onClick={() => renderPassportKeepsakePng(report)}
            >
              <Download size={14} /> Save PNG
            </button>
            <button type="button" className="keepsake-btn-secondary" onClick={handleNativeShare}>
              <Share2 size={14} /> Share
            </button>
          </div>
        </div>

        <div className="keepsake-foot-nav">
          <button type="button" className="text-action" onClick={() => onGoToSpread(1)}>
            <ArrowLeft size={13} /> Revisit passport
          </button>
          {allowReset && onResetToCover && (
            <button type="button" className="text-action" onClick={onResetToCover}>
              <RotateCcw size={13} /> New username
            </button>
          )}
          <button type="button" className="text-action" onClick={onOpenCoverage}>
            Coverage <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
