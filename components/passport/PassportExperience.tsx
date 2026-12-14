"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Github,
} from "lucide-react";
import PassportDeskCanvas from "@/components/passport/PassportDeskCanvas";
import { PassportSpreadOverlay } from "@/components/passport/PassportSpreads";
import CoverageModal from "@/components/passport/CoverageModal";
import LandingSections from "@/components/passport/LandingSections";
import { generateHalftonePortrait } from "@/lib/passport/halftone";
import {
  SPREAD_META,
  type ProjectedBookRect,
  type SpreadIndex,
} from "@/lib/passport/types";
import type { YearbookReportSnapshot } from "@/lib/reportTypes";

type Props = {
  initialReport?: YearbookReportSnapshot | null;
  isPublicReport?: boolean;
};

type LoadingStage = {
  label: string;
  done: boolean;
  active: boolean;
};

const INITIAL_RECT: ProjectedBookRect = {
  ready: false,
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  keepsakeLeft: 0,
  keepsakeTop: 0,
  keepsakeWidth: 0,
  keepsakeHeight: 0,
};

export default function PassportExperience({
  initialReport = null,
  isPublicReport = false,
}: Props) {
  const prefersReduced = useReducedMotion();
  const reduceMotion = prefersReduced === true;

  const [report, setReport] = useState<YearbookReportSnapshot | null>(initialReport);
  const [spread, setSpread] = useState<SpreadIndex>(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isFlipping, setIsFlipping] = useState(false);
  const [webglReady, setWebglReady] = useState(true);
  const [bookRect, setBookRect] = useState<ProjectedBookRect>(INITIAL_RECT);
  const [halftonePortraitUrl, setHalftonePortraitUrl] = useState<string | null>(null);

  // Entry form state
  const currentYear = new Date().getUTCFullYear();
  const [username, setUsername] = useState(initialReport?.profile.login || "");
  const [periodMode, setPeriodMode] = useState<"current" | "previous">("current");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState("");
  const [coverageOpen, setCoverageOpen] = useState(false);
  const [inspect3D, setInspect3D] = useState(false);
  const [copiedTop, setCopiedTop] = useState(false);
  const [oauthStatus, setOauthStatus] = useState<{
    oauthConfigured: boolean;
    connectedLogin: string | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/github/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setOauthStatus({
          oauthConfigured: Boolean(data.oauthConfigured),
          connectedLogin: typeof data.connectedLogin === "string" ? data.connectedLogin : null,
        });
      })
      .catch(() => undefined);

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const connected = params.get("gh_connected");
      if (connected) {
        setUsername((prev) => prev || connected);
        params.delete("gh_connected");
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}`;
        window.history.replaceState({}, "", nextUrl);
      }
    }
    return () => {
      active = false;
    };
  }, []);

  // Responsive breakpoint check for desktop projected overlay vs mobile stacked passport
  const [isMobileLayout, setIsMobileLayout] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const usernameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const check = () => {
      setIsMobileLayout(window.innerWidth < 880 || window.innerHeight < 580);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Generate halftone dithered portrait whenever report profile changes
  useEffect(() => {
    if (!report?.profile) {
      setHalftonePortraitUrl(null);
      return;
    }
    let cancelled = false;
    generateHalftonePortrait(report.profile.avatarUrl, report.profile.login).then((url) => {
      if (!cancelled) setHalftonePortraitUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [report?.profile]);

  const maxSpread: SpreadIndex = report ? 6 : 0;

  const goToSpread = useCallback(
    (target: number) => {
      const clamped = Math.max(0, Math.min(maxSpread, target)) as SpreadIndex;
      if (clamped === spread) return;
      setDirection(clamped > spread ? 1 : -1);
      setSpread(clamped);
    },
    [maxSpread, spread],
  );

  // Keyboard navigation
  useEffect(() => {
    if (!report || coverageOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        goToSpread(spread + 1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        goToSpread(spread - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        goToSpread(0);
      } else if (e.key === "End") {
        e.preventDefault();
        goToSpread(6);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [report, coverageOpen, spread, goToSpread]);

  // Honest pipeline stage hints while awaiting server completion
  useEffect(() => {
    if (!loading) {
      setLoadingStep(0);
      return;
    }
    const t1 = setTimeout(() => setLoadingStep(1), 900);
    const t2 = setTimeout(() => setLoadingStep(2), 2300);
    const t3 = setTimeout(() => setLoadingStep(3), 4200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [loading]);

  const submitUsername = async (rawHandle: string) => {
    const clean = rawHandle.trim().replace(/^@/, "");
    if (!clean) {
      setError("Enter a GitHub username to build your passport.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const now = new Date();
      const year = periodMode === "current" ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
      const periodStart = `${year}-01-01`;
      const periodEnd =
        periodMode === "current" ? now.toISOString().slice(0, 10) : `${year}-12-31`;

      const res = await fetch("/api/analysis/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: clean, periodStart, periodEnd }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Could not assemble this passport.");
      }
      setReport(data as YearbookReportSnapshot);
      setUsername(data.profile.login);
      setDirection(1);
      setSpread(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach GitHub right now.");
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitUsername(username);
  };

  const handleCopyTopShare = async () => {
    if (!report) return;
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}${report.reportUrl}`
        : report.reportUrl;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedTop(true);
      setTimeout(() => setCopiedTop(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const stages: LoadingStage[] = [
    { label: "Resolving public GitHub profile", done: loadingStep > 0, active: loadingStep === 0 },
    { label: "Collecting repositories, PRs & issues", done: loadingStep > 1, active: loadingStep === 1 },
    { label: "Computing deterministic stamps & cadence", done: loadingStep > 2, active: loadingStep === 2 },
    { label: "Generating evidence-linked prose", done: false, active: loadingStep >= 3 },
  ];

  const showDesktopSpread =
    !isMobileLayout &&
    !inspect3D &&
    webglReady &&
    bookRect.ready &&
    !isFlipping &&
    report !== null &&
    spread >= 1 &&
    spread <= 5 &&
    bookRect.width > 340;

  const showDesktopKeepsake =
    !isMobileLayout &&
    !inspect3D &&
    webglReady &&
    bookRect.ready &&
    !isFlipping &&
    report !== null &&
    spread === 6 &&
    bookRect.keepsakeWidth > 180;

  const focusLandingForm = useCallback(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    }
    setTimeout(() => usernameInputRef.current?.focus(), reduceMotion ? 0 : 280);
  }, [reduceMotion]);

  return (
    <main
      className={`passport-stage-root ${!report ? "is-landing" : ""}`}
      onTouchStart={(e) => {
        if (!report || e.touches.length !== 1) return;
        touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        if (!report || !touchStartRef.current || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
        const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
        touchStartRef.current = null;
        if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0 && spread < maxSpread) goToSpread(spread + 1);
          if (dx > 0 && spread > 0) goToSpread(spread - 1);
        }
      }}
    >
      {/* 1. Three.js Sunlit Cutting Mat + 3D Passport Scene */}
      <PassportDeskCanvas
        spread={spread}
        direction={direction}
        report={report}
        halftonePortraitUrl={halftonePortraitUrl}
        reduceMotion={reduceMotion}
        hideBook={isMobileLayout && spread >= 1}
        inspect3D={inspect3D && !isMobileLayout}
        onFlipStateChange={setIsFlipping}
        onRectChange={setBookRect}
        onWebGLReadyChange={setWebglReady}
      />

      {/* Ambient Canopy Light Dapple Veil uniting DOM & WebGL seamlessly */}
      <div
        className={`canopy-dapple-veil ${reduceMotion ? "is-reduced" : ""}`}
        aria-hidden="true"
      />

      {/* 2. Top Architectural Masthead (flat editorial chrome, no pills or dots) */}
      <header className="desk-topbar">
        <div className="desk-brand-group">
          <Link
            href="/"
            className="desk-brand-wordmark"
            onClick={(e) => {
              if (!isPublicReport) {
                e.preventDefault();
                setSpread(0);
              }
            }}
          >
            <span>OPENSOURCE WRAPPED</span>
            <i>PADDOCK // {currentYear}</i>
          </Link>

          {report && (
            <button
              type="button"
              className="desk-bar-btn"
              onClick={() => setCoverageOpen(true)}
            >
              Data scope
            </button>
          )}

          {report && !isPublicReport && (
            <button
              type="button"
              className="desk-bar-btn"
              onClick={() => {
                setReport(null);
                setSpread(0);
                setError("");
              }}
            >
              Another handle
            </button>
          )}
        </div>

        <div className="desk-actions-group">
          <span className="desk-scope-note">PUBLIC GITHUB</span>

          {!isMobileLayout && webglReady && (
            <button
              type="button"
              className={`desk-bar-btn ${inspect3D ? "is-active-3d" : ""}`}
              onClick={() => setInspect3D((v) => !v)}
              aria-pressed={inspect3D}
            >
              {inspect3D ? "Flat view" : "Inspect 3D"}
            </button>
          )}

          {report && (
            <button
              type="button"
              className="desk-bar-cta"
              onClick={handleCopyTopShare}
            >
              {copiedTop ? <Check size={13} /> : null}
              <span>{copiedTop ? "Link copied" : "Share link"}</span>
            </button>
          )}
        </div>
      </header>

      {/* 3. Spread 0: Cover & Entry Dock */}
      {spread === 0 && (
        <section
          className={`cover-hud ${!report ? "is-split-desktop is-landing-hero" : "is-ready-bottom"}`}
          aria-label="OpenSource Passport cover"
        >
          <div className="cover-dock">
            {!report ? (
              <>
                <p className="cover-kicker">PADDOCK EDITION · PUBLIC GITHUB TELEMETRY</p>
                <h1>
                  Your GitHub season, <em>timed like a Grand Prix.</em>
                </h1>
                <p className="cover-sub">
                  Enter any GitHub handle to assemble a six-chapter interactive Paddock Pass
                  from your public repositories, organizations, pull requests, and monthly cadence.
                </p>

                <form className="passport-entry-form" onSubmit={handleFormSubmit}>
                  <div className="passport-input-box">
                    <Github size={16} aria-hidden="true" />
                    <span className="gh-prefix">github.com/</span>
                    <input
                      id="passport-handle-input"
                      ref={usernameInputRef}
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        setError("");
                      }}
                      placeholder="github-username"
                      aria-label="GitHub username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      disabled={loading}
                    />
                  </div>

                  <div className="passport-form-controls">
                    <div className="period-segmented" role="group" aria-label="Report period">
                      <button
                        type="button"
                        className={periodMode === "current" ? "is-selected" : ""}
                        onClick={() => setPeriodMode("current")}
                        disabled={loading}
                      >
                        {currentYear} YTD
                      </button>
                      <button
                        type="button"
                        className={periodMode === "previous" ? "is-selected" : ""}
                        onClick={() => setPeriodMode("previous")}
                        disabled={loading}
                      >
                        {currentYear - 1}
                      </button>
                    </div>

                    <button type="submit" className="open-passport-btn" disabled={loading}>
                      {loading ? "Timing season…" : "Build Paddock Pass"}
                      <ArrowUpRight size={16} />
                    </button>
                  </div>
                </form>

                {!loading && (
                  <p className="cover-open-note">
                    Works live for any public GitHub account. Nothing preloaded.
                  </p>
                )}

                {!loading && oauthStatus?.oauthConfigured && (
                  <div className="cover-oauth-bar">
                    {oauthStatus.connectedLogin ? (
                      <>
                        <span>
                          Signed in as <strong>@{oauthStatus.connectedLogin}</strong> (private counts enabled)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setUsername(oauthStatus.connectedLogin!);
                            void submitUsername(oauthStatus.connectedLogin!);
                          }}
                        >
                          Use my handle
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void fetch("/api/auth/github/logout", { method: "POST" }).then(() => {
                              setOauthStatus((prev) => (prev ? { ...prev, connectedLogin: null } : prev));
                            });
                          }}
                        >
                          Disconnect
                        </button>
                      </>
                    ) : (
                      <>
                        <a href="/api/auth/github/login" className="cover-oauth-link">
                          Connect GitHub (read:user)
                        </a>
                        <span>Optional — adds private contribution counts only</span>
                      </>
                    )}
                  </div>
                )}

                {loading && (
                  <div className="pipeline-ledger" role="status" aria-live="polite">
                    {stages.map((st) => (
                      <div
                        key={st.label}
                        className={`pipeline-step ${st.done ? "is-done" : st.active ? "is-active" : ""}`}
                      >
                        <span className="step-dot" aria-hidden="true" />
                        <span>{st.label}</span>
                      </div>
                    ))}
                  </div>
                )}

                {error && (
                  <p className="cover-error" role="alert">
                    {error}
                  </p>
                )}
              </>
            ) : (
              <div className="cover-ready-card">
                <p className="cover-kicker">PASSPORT READY · {report.period.start.slice(0, 4)}</p>
                <h2>{report.profile.name || `@${report.profile.login}`}</h2>
                <p className="cover-sub">
                  @{report.profile.login} · {report.metrics.publicRepositories} public repos ·{" "}
                  {report.metrics.authoredPullRequests} authored PRs
                </p>
                <div className="cover-ready-actions">
                  <button
                    type="button"
                    className="open-passport-btn"
                    onClick={() => goToSpread(1)}
                  >
                    Open pages <ArrowRight size={16} />
                  </button>
                  {!isPublicReport && (
                    <button
                      type="button"
                      className="desk-pill-btn-dark"
                      onClick={() => {
                        setReport(null);
                        setError("");
                      }}
                    >
                      Change user
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3B. Below-the-fold editorial showcase when browsing the landing page */}
      {!report && <LandingSections onFocusForm={focusLandingForm} />}

      {/* 4. Desktop Projected Crisp Interactive Spreads (1..5) */}
      {showDesktopSpread && report && (
        <section
          className="passport-projected-spread"
          aria-label={`Passport spread ${SPREAD_META[spread].label}`}
          style={{
            left: `${bookRect.left}px`,
            top: `${bookRect.top}px`,
            width: `${bookRect.width}px`,
            height: `${bookRect.height}px`,
          }}
        >
          <PassportSpreadOverlay
            spread={spread}
            report={report}
            halftonePortraitUrl={halftonePortraitUrl}
            onGoToSpread={goToSpread}
            onOpenCoverage={() => setCoverageOpen(true)}
            allowReset={!isPublicReport}
          />
        </section>
      )}

      {/* 5. Desktop Projected Keepsake Card (Spread 6) */}
      {showDesktopKeepsake && report && (
        <section
          className="passport-projected-keepsake"
          aria-label="Closing keepsake card"
          style={{
            left: `${bookRect.keepsakeLeft}px`,
            top: `${bookRect.keepsakeTop}px`,
            width: `${bookRect.keepsakeWidth}px`,
            height: `${bookRect.keepsakeHeight}px`,
          }}
        >
          <PassportSpreadOverlay
            spread={6}
            report={report}
            halftonePortraitUrl={halftonePortraitUrl}
            onGoToSpread={goToSpread}
            onOpenCoverage={() => setCoverageOpen(true)}
            allowReset={!isPublicReport}
            onResetToCover={() => {
              setReport(null);
              setSpread(0);
              setError("");
            }}
          />
        </section>
      )}

      {/* 6. Mobile / Compact Fallback Stacked Passport Deck */}
      {(isMobileLayout || !webglReady) && report && spread >= 1 && (
        <section
          className="passport-mobile-deck"
          aria-label={`Passport spread ${SPREAD_META[spread].label}`}
        >
          <PassportSpreadOverlay
            spread={spread}
            report={report}
            halftonePortraitUrl={halftonePortraitUrl}
            onGoToSpread={goToSpread}
            onOpenCoverage={() => setCoverageOpen(true)}
            allowReset={!isPublicReport}
            onResetToCover={() => {
              setReport(null);
              setSpread(0);
              setError("");
            }}
          />
        </section>
      )}

      {/* 7. Floating Circular Desk Navigation Arrows (Reference 1..8) */}
      {report && spread > 0 && !isMobileLayout && (
        <button
          type="button"
          className="desk-nav-circle is-left"
          onClick={() => goToSpread(spread - 1)}
          aria-label="Previous passport spread"
        >
          <ArrowLeft size={18} />
        </button>
      )}

      {report && spread < 6 && !isMobileLayout && (
        <button
          type="button"
          className="desk-nav-circle is-right"
          onClick={() => goToSpread(spread + 1)}
          aria-label="Next passport spread"
        >
          <ArrowRight size={18} />
        </button>
      )}

      {/* 8. Bottom Desk Spread Switcher Rail */}
      {report && (
        <nav className="desk-bottom-rail" aria-label="Passport spread navigation">
          <div className="rail-inner">
            <button
              type="button"
              className="rail-arrow-btn"
              onClick={() => goToSpread(spread - 1)}
              disabled={spread === 0}
              aria-label="Previous spread"
            >
              <ArrowLeft size={15} />
            </button>

            <div className="rail-pills">
              {SPREAD_META.map((item) => (
                <button
                  key={item.index}
                  type="button"
                  className={`rail-pill ${spread === item.index ? "is-active" : ""}`}
                  onClick={() => goToSpread(item.index)}
                  aria-current={spread === item.index ? "step" : undefined}
                >
                  <span className="rail-num">0{item.index}</span>
                  <span className="rail-name">{item.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="rail-arrow-btn"
              onClick={() => goToSpread(spread + 1)}
              disabled={spread === 6}
              aria-label="Next spread"
            >
              <ArrowRight size={15} />
            </button>
          </div>
        </nav>
      )}

      {report && (
        <CoverageModal
          open={coverageOpen}
          onClose={() => setCoverageOpen(false)}
          report={report}
        />
      )}
    </main>
  );
}
