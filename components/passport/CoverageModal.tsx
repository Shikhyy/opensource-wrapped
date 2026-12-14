"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Database, ShieldCheck, Sparkles, X } from "lucide-react";
import type { YearbookReportSnapshot } from "@/lib/reportTypes";

type Props = {
  open: boolean;
  onClose: () => void;
  report: YearbookReportSnapshot;
};

type HealthStatus = {
  netlifyDatabase: "connected" | "error" | "local-preview";
  netlifyAiGateway: "configured" | "fallback";
  githubApi: "authenticated" | "unauthenticated";
};

export default function CoverageModal({ open, onClose, report }: Props) {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setHealth(data as HealthStatus);
      })
      .catch(() => undefined);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const retrievedLabel = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(report.retrievedAt));

  return (
    <div
      className="coverage-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coverage-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="coverage-sheet">
        <div className="coverage-sheet-head">
          <div>
            <p className="coverage-kicker">
              <ShieldCheck size={14} /> VERIFIABLE PUBLIC RECORD
            </p>
            <h2 id="coverage-modal-title">Reading @{report.profile.login}&apos;s record</h2>
          </div>
          <button
            type="button"
            className="coverage-close"
            onClick={onClose}
            aria-label="Close data coverage details"
          >
            <X size={18} />
          </button>
        </div>

        <div className="coverage-meta-grid">
          <div>
            <span>PERIOD WINDOW</span>
            <strong>
              {report.period.start} → {report.period.end}
            </strong>
          </div>
          <div>
            <span>RETRIEVED AT</span>
            <strong>{retrievedLabel}</strong>
          </div>
          <div>
            <span>
              <Database size={12} /> STORAGE
            </span>
            <strong>
              {report.storageMode === "local-preview"
                ? "Local preview cache (Netlify DB unlinked)"
                : "Netlify Database (persisted snapshot)"}
            </strong>
          </div>
          <div>
            <span>
              <Sparkles size={12} /> NARRATIVE ENGINE
            </span>
            <strong>
              {report.narrative.status === "complete"
                ? "Netlify AI Gateway (evidence-checked)"
                : "Deterministic editorial fallback"}
            </strong>
          </div>
        </div>

        {health && (
          <div className="coverage-health-bar">
            <span>
              Runtime DB: <b>{health.netlifyDatabase}</b>
            </span>
            <span>
              AI Gateway: <b>{health.netlifyAiGateway}</b>
            </span>
            <span>
              GitHub API: <b>{health.githubApi}</b>
            </span>
          </div>
        )}

        <div className="coverage-sources">
          <h3>Source coverage</h3>
          <div className="coverage-pills">
            {Object.entries(report.coverage).map(([key, status]) => (
              <div key={key} className={`coverage-pill status-${status}`}>
                <span>{key.replace(/([A-Z])/g, " $1").toUpperCase()}</span>
                <b>{status}</b>
              </div>
            ))}
          </div>
        </div>

        {report.warnings.length > 0 && (
          <div className="coverage-warnings">
            <h3>Coverage notes & limitations</h3>
            <ul>
              {report.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="coverage-evidence-list">
          <h3>Collected source records ({report.evidence.length})</h3>
          <div className="coverage-evidence-scroll">
            {report.evidence.slice(0, 18).map((ev) => (
              <a key={ev.id} href={ev.url} target="_blank" rel="noreferrer">
                <span className="ev-kind">{ev.kind.replace("_", " ").toUpperCase()}</span>
                <span className="ev-title">{ev.title}</span>
                <ArrowUpRight size={13} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
