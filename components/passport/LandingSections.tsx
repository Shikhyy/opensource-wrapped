"use client";

import { useState } from "react";
import { ArrowUp } from "lucide-react";

type SpecimenItem = {
  id: string;
  label: string;
  num: string;
  title: string;
  plateTone: "cream" | "coral" | "ochre" | "cobalt" | "meadow";
  summary: string;
  sources: string[];
  details: string[];
};

const SPECIMENS: SpecimenItem[] = [
  {
    id: "credential",
    label: "CREDENTIAL",
    num: "01",
    title: "Driver Credential & 12 Race Rounds",
    plateTone: "cream",
    summary:
      "Full-clarity driver portrait, machine-readable scrutineering strip, and twelve ink-ring race rounds marking every active month.",
    sources: ["GET /users/{login}", "GraphQL contributionsCollection", "REST PR & issue timestamps"],
    details: [
      "Monthly contribution count & active-day tally",
      "Peak month highlighted in Rosso Corsa red",
      "Optional read:user private count disclosure",
    ],
  },
  {
    id: "constructors",
    label: "CONSTRUCTORS",
    num: "02",
    title: "Constructors & Contributed Circuits",
    plateTone: "coral",
    summary:
      "Separates external open-source organizations and upstream repositories you shipped to from passive profile memberships.",
    sources: ["GraphQL commit/PR/review by repository", "GET /users/{login}/orgs", "REST authored search"],
    details: [
      "External organizations ranked by live activity signals",
      "Per-repo breakdown: PRs, commits, and issues",
      "12-sector vertical telemetry barcode timeline",
    ],
  },
  {
    id: "stewards",
    label: "STEWARDS LOG",
    num: "03",
    title: "Race Highlights & Milestones",
    plateTone: "ochre",
    summary:
      "Captures your first pull request of the season, most-discussed PR thread, and verifiable MERGED, OPEN, or CLOSED states.",
    sources: ["GraphQL firstPullRequestContribution", "GraphQL popularPullRequestContribution", "REST /pulls/{number}"],
    details: [
      "Filterable stewards timeline: ALL, PRs, ISSUES",
      "Direct links back to live GitHub discussions",
      "Zero invented rankings or percentile claims",
    ],
  },
  {
    id: "telemetry",
    label: "TELEMETRY",
    num: "04",
    title: "Power Unit Stack & Circuit Map",
    plateTone: "cream",
    summary:
      "Primary language distribution observed across non-fork owned and contributed repositories alongside a Grand Prix sector trace.",
    sources: ["GET /users/{login}/repos", "GraphQL primaryLanguage"],
    details: [
      "Repository count share & engine spectrum bar",
      "Top public repos ordered by stars & recency",
      "Explicit note on what repo metadata does not imply",
    ],
  },
  {
    id: "pitwall",
    label: "PIT WALL",
    num: "05",
    title: "24-Hour Qualifying Clock & Stints",
    plateTone: "cobalt",
    summary:
      "Radial UTC timing dial showing publishing hours, longest consecutive contribution streak, and 7-day cadence archetype.",
    sources: ["GraphQL contributionCalendar", "REST /events/public", "PR & issue created_at UTC"],
    details: [
      "Interactive hover inspection on every day & hour",
      "Longest consecutive contribution streak dates",
      "Clear coverage disclosure when token is absent",
    ],
  },
  {
    id: "podium",
    label: "PODIUM PASS",
    num: "06",
    title: "Checkered Keepsake & Share Link",
    plateTone: "meadow",
    summary:
      "Perforated podium keepsake card backed by a permanent /r/[slug] snapshot in Netlify Database and downloadable PNG artwork.",
    sources: ["Netlify Database (PostgreSQL)", "Netlify AI Gateway (evidence-bound prose)", "Client 2D canvas PNG export"],
    details: [
      "Works live for any public GitHub username",
      "AI field notes strictly cite supplied evidence IDs",
      "Portable permalink & high-resolution PNG card",
    ],
  },
];

type Props = {
  onFocusForm: () => void;
};

export default function LandingSections({ onFocusForm }: Props) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const specimen = SPECIMENS[selectedIdx];

  return (
    <section className="landing-editorial-band" aria-label="Inside OpenSource Wrapped">
      <div className="landing-inner">
        <header className="landing-section-head">
          <div>
            <span className="landing-eyebrow">RACE TELEMETRY INDEX / SIX BOUND SPREADS</span>
            <h2>Timed like a Grand Prix, verified against GitHub.</h2>
          </div>
          <p>
            Every metric is calculated deterministically on the server from live GitHub REST and
            GraphQL data. Enter your own username above to inspect your season with zero presaved state.
          </p>
        </header>

        <div className="landing-asymmetric-grid">
          {/* Left 60%: Interactive F1 Print-Plate Specimen Preview */}
          <div className="specimen-showcase">
            <div className="specimen-tabs" role="tablist" aria-label="Paddock pass spread specimens">
              {SPECIMENS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedIdx === idx}
                  className={selectedIdx === idx ? "is-active" : ""}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <span>{item.num}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <div className={`specimen-plate tone-${specimen.plateTone}`}>
              <div className="specimen-plate-top">
                <span>PADDOCK SPECIMEN {specimen.num} / 06</span>
                <span>LIVE STRUCTURE PREVIEW</span>
              </div>

              <div className="specimen-plate-body">
                <div className="specimen-copy">
                  <h3>{specimen.title}</h3>
                  <p>{specimen.summary}</p>
                  <ul className="specimen-bullets">
                    {specimen.details.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>

                <div className="specimen-visual" aria-hidden="true">
                  {specimen.id === "credential" && (
                    <div className="mini-imprint-grid">
                      <div className="mini-portrait-box">DRIVER PHOTO</div>
                      <div className="mini-stamps-rows">
                        {["R01", "R02", "R03", "R04", "R05", "R06", "R07", "R08", "R09", "R10", "R11", "R12"].map(
                          (m, i) => (
                            <span key={m} className={i === 4 || i === 10 ? "is-hit" : ""}>
                              {m}
                            </span>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                  {specimen.id === "constructors" && (
                    <div className="mini-terrain-plate">
                      <div className="mini-org-tags">
                        <span>@ORG-01</span>
                        <span>@ORG-02</span>
                        <span>@CIRCUIT</span>
                      </div>
                      <div className="mini-barcode-lines">
                        {Array.from({ length: 12 }, (_, r) => (
                          <div key={r} className="mini-bar-row">
                            <span style={{ width: `${30 + ((r * 23) % 62)}%` }} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {specimen.id === "stewards" && (
                    <div className="mini-work-plate">
                      <div>
                        <b>PR</b>
                        <span>MERGED</span>
                      </div>
                      <div>
                        <b>PR</b>
                        <span>LIGHTS OUT</span>
                      </div>
                      <div>
                        <b>ISSUE</b>
                        <span>THREAD LINK</span>
                      </div>
                    </div>
                  )}
                  {specimen.id === "telemetry" && (
                    <div className="mini-dna-plate">
                      <div className="mini-mountain" />
                      <div className="mini-spectrum">
                        <span style={{ width: "44%", background: "#D92B2B" }} />
                        <span style={{ width: "28%", background: "#3178C6" }} />
                        <span style={{ width: "16%", background: "#E5BC38" }} />
                        <span style={{ width: "12%", background: "#15171A" }} />
                      </div>
                    </div>
                  )}
                  {specimen.id === "pitwall" && (
                    <div className="mini-rhythm-plate">
                      <div className="mini-clock-ring">24H UTC</div>
                      <div className="mini-week-bars">
                        {[42, 68, 95, 74, 82, 34, 26].map((h, idx) => (
                          <span key={idx} style={{ height: `${h}%` }} />
                        ))}
                      </div>
                    </div>
                  )}
                  {specimen.id === "podium" && (
                    <div className="mini-meadow-plate">
                      <div className="mini-meadow-dots" />
                      <span>CHECKERED PNG + /r/slug</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="specimen-sources-bar">
                <span>DATA SOURCES:</span>
                {specimen.sources.map((src) => (
                  <code key={src}>{src}</code>
                ))}
              </div>
            </div>

            <div className="specimen-action-strip">
              <span>Built dynamically on demand for any public GitHub handle.</span>
              <button type="button" onClick={onFocusForm}>
                Enter your username <ArrowUp size={14} />
              </button>
            </div>
          </div>

          {/* Right 40%: Universal Access Ledger */}
          <aside className="access-ledger">
            <div className="access-ledger-item">
              <span className="ledger-num">01 / OPEN TO EVERY CONTRIBUTOR</span>
              <h3>Any public GitHub handle, live on demand.</h3>
              <p>
                Nothing is pre-seeded or locked to a single account. Enter any username and pick
                your season window; the server handles GraphQL, REST pagination, retry backoff,
                and request deduplication automatically.
              </p>
            </div>

            <div className="access-ledger-item">
              <span className="ledger-num">02 / OPTIONAL READ:USER SIGN-IN</span>
              <h3>Add private contribution counts safely.</h3>
              <p>
                When GitHub OAuth is configured, account owners can optionally authorize{" "}
                <code>read:user</code> to fold private contribution counts into their telemetry
                without exposing private code or repository names.
              </p>
            </div>

            <div className="access-ledger-item">
              <span className="ledger-num">03 / PERSISTED &amp; EVIDENCE-BOUND</span>
              <h3>Saved to PostgreSQL, narrated with receipts.</h3>
              <p>
                Every pass saves to Netlify Database at a shareable <code>/r/[slug]</code> URL.
                Netlify AI Gateway summarizes only verified evidence IDs with zero invented counts.
              </p>
            </div>
          </aside>
        </div>

        <footer className="landing-footer-bar">
          <div>
            <strong>OpenSource Wrapped — Paddock Edition</strong>
            <span>
              Public GitHub REST &amp; GraphQL · Three.js 3D Paddock Pass · Netlify Database · Netlify AI Gateway
            </span>
          </div>
          <button type="button" onClick={onFocusForm}>
            Time your GitHub season <ArrowUp size={14} />
          </button>
        </footer>
      </div>
    </section>
  );
}
