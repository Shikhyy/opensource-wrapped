# OpenSource Wrapped — Paddock Edition

> **Your GitHub season, timed like a Grand Prix.**
>
> An interactive **3D F1 Paddock Pass** built with **Three.js**, **Next.js App Router**, **Netlify Database**, and **Netlify AI Gateway** that turns any public GitHub contributor's activity into a six-chapter printed yearbook backed by verifiable source receipts.

**Live Production App:** [https://opensource-wrapped.netlify.app](https://opensource-wrapped.netlify.app)  
**Runtime Health Endpoint:** [`/api/health`](https://opensource-wrapped.netlify.app/api/health)  
**Hackathon Track:** Netlify Unwrapped 2026 — Track 2: Year in Review

---

![OpenSource Wrapped — 3D F1 Paddock Pass on Pit-Lane Timing Desk](docs/screenshots/01-hero-paddock-pass.png)

## Visual Tour

### Interactive Landing & Six-Spread Specimen Index
Visitors land directly on the **Pit-Lane Asphalt Timing Desk** with a real-time WebGL **OpenSource Paddock Pass** (matte carbon & Rosso Corsa spine stripe, titanium corner protectors, racing circuit contours, and peeking pit-lane ephemera) paired with a live six-chapter specimen explorer. Enter any public GitHub handle—nothing is preloaded or tied to a demo account.

![Six-Spread Specimen Explorer](docs/screenshots/02-landing-specimen-index.png)

### Inside the Six Bound Spreads

<table>
  <tr>
    <td width="50%">
      <strong>01 · Driver Credential &amp; 12 Rounds, Stamped</strong><br />
      <img src="docs/screenshots/03-spread-credential.png" alt="Spread 1 — Driver Credential and 12 Rounds" />
      <p>Full-clarity driver portrait, public repository &amp; PR totals, scrutineering MRZ strip, and 12 monthly race rounds highlighting peak momentum.</p>
    </td>
    <td width="50%">
      <strong>02 · Constructors &amp; Contributed Circuits</strong><br />
      <img src="docs/screenshots/04-spread-constructors.png" alt="Spread 2 — Constructors and Contributed Circuits" />
      <p>Rosso Corsa telemetry spread separating external organizations and upstream repositories contributed to from passive profile memberships, plus a 12-sector density barcode.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>04 · Power Unit &amp; Telemetry</strong><br />
      <img src="docs/screenshots/05-spread-telemetry.png" alt="Spread 4 — Technical DNA and Circuit Plate" />
      <p>Primary language distribution across non-fork owned &amp; contributed repositories, stacked engine spectrum bar, top repositories, and an engraved Grand Prix circuit plate.</p>
    </td>
    <td width="50%">
      <strong>05 · Pit Wall Cadence &amp; Qualifying Clock</strong><br />
      <img src="docs/screenshots/06-spread-pit-wall.png" alt="Spread 5 — 24h UTC Clock and Weekday Bars" />
      <p>Radial 24-hour UTC timing dial, single-seater telemetry blueprint Polaroid, consecutive active-day streak, and 7-day cadence bars.</p>
    </td>
  </tr>
</table>

### 06 · Podium Keepsake Pass & Permanent Share Links

![Spread 6 — Checkered Podium Keepsake Pass](docs/screenshots/07-spread-podium-keepsake.png)

Every generated Paddock Pass closes on a perforated checkered-flag keepsake card with one-click **PNG export**, **public `/r/[slug]` permalink** backed by Netlify Database, and a **Data scope** drawer inspecting live API coverage.

---

## Architecture & Netlify Primitives

```mermaid
flowchart TD
  U["Visitor Browser (Three.js 3D Desk)"] -->|POST username + window| API["POST /api/analysis/start"]
  OAuth["Optional GitHub OAuth (read:user)"] -.->|Encrypted HTTP-only Cookie| API

  API -->|1. Check Recent Cache| DB[("Netlify Database (PostgreSQL)")]
  API -->|2. Deduplicate In-Flight Requests| GH["GitHub Data Ingestion"]

  GH -->|GraphQL contributionsCollection| GQL["GitHub GraphQL API"]
  GH -->|REST Profile, Repos, Orgs, PR Merge Details| REST["GitHub REST API"]

  GQL --> ANALYTICS["Deterministic Telemetry Engine (lib/analytics.ts)"]
  REST --> ANALYTICS

  ANALYTICS -->|Structured Evidence Pack + Metrics| AI["Netlify AI Gateway (OpenAI SDK)"]
  AI -->|Validate 6 Chapters + Evidence IDs| SNAP["Immutable Report Snapshot"]
  ANALYTICS --> SNAP

  SNAP -->|Save /r/slug| DB
  SNAP -->|Render 6 Spreads & PNG Keepsake| U
```

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitor Browser
  participant S as Next.js API (/api/analysis/start)
  participant D as Netlify Database
  participant G as GitHub REST & GraphQL
  participant A as Netlify AI Gateway

  V->>S: POST { username, periodStart, periodEnd }
  S->>D: findRecentReport(username, period)
  alt Fresh cached snapshot exists
    D-->>S: Return saved snapshot
    S-->>V: 200 OK (immutable /r/slug)
  else Cache miss (coalesced by in-flight key)
    S->>D: createRun(id, status)
    par Parallel GitHub Fetch with Backoff
      S->>G: Profile, Orgs, Repos, Authored PRs & Issues
      S->>G: GraphQL Calendar, Milestones & Repo Signals
    end
    G-->>S: Verified GitHub Records
    S->>S: Compute Deterministic Analytics & Evidence Pack
    S->>A: Generate 6 Chapters (Strict Evidence IDs, Zero Numbers)
    A-->>S: Narrative JSON (or Deterministic Fallback)
    S->>D: saveReport(slug, snapshot)
    S-->>V: 200 OK (Render 3D Paddock Pass)
  end
```

| Layer | Technology | Responsibility |
|---|---|---|
| **3D Desk & Book Engine** | Three.js + WebGL2 | Procedural pit-lane asphalt grid, gantry lighting, matte carbon & Rosso Corsa covers, vertex-deformed 3D page curls (`pageCurl.ts`), and responsive DOM spread projection |
| **GitHub Ingestion** | Next.js Route Handlers + Zod | Server-side REST pagination with retry/backoff, in-flight request deduplication, optional GraphQL `contributionsCollection` (`restrictedContributionsCount`, `firstPullRequestContribution`, `popularPullRequestContribution`), and optional `read:user` OAuth |
| **Persistence (`Netlify Database`)** | `@netlify/database` + `pg` | Native PostgreSQL migrations (`netlify/database/migrations/0001_yearbook_reports.sql`) storing `analysis_runs`, coverage metadata, deterministic analytics, evidence references, and immutable `/r/[slug]` snapshots |
| **Narrative Engine (`Netlify AI Gateway`)** | `openai` SDK (injected gateway env) | Synthesizes six concise chapters + closing line strictly from verified evidence IDs; rejects invented numeric claims and falls back gracefully if unavailable |

### Deterministic Integrity Rules
- **Code owns every number:** Metrics, streaks, organizations, languages, and PR merge states are computed deterministically in [`lib/analytics.ts`](lib/analytics.ts).
- **Evidence-bound AI prose:** [`lib/analysis.ts`](lib/analysis.ts) validates that every chapter cites valid IDs from the supplied evidence pack and strips unverified numeric claims.
- **Explicit partial/unavailable disclosure:** Missing GraphQL fields (when running without `GITHUB_TOKEN` or `read:user` OAuth) stay `null` / `"unavailable"` and are surfaced openly in the UI rather than converted to zeros.

---

## Submission Assets Included

Ready-to-upload screenshots for the hackathon form are saved directly in [`docs/screenshots/`](docs/screenshots/):
- `01-hero-paddock-pass.png` — 3D F1 Paddock Pass & Pit-Lane Timing Desk
- `02-landing-specimen-index.png` — Six-Spread Specimen Explorer
- `03-spread-credential.png` — Driver Credential & 12 Race Rounds
- `04-spread-constructors.png` — Constructors & Contributed Circuits
- `05-spread-telemetry.png` — Power Unit & Grand Prix Circuit Telemetry
- `06-spread-pit-wall.png` — 24h UTC Qualifying Dial & Pit Wall Cadence
- `07-spread-podium-keepsake.png` — Checkered Podium Keepsake Pass

---

## Local Development

```bash
npm install
npx netlify dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables (Server-Side Only)
See [`.env.example`](.env.example):
- `GITHUB_TOKEN` *(recommended)*: Server-only read-only public token raising GitHub limits from `60/hr` to `5,000/hr` and unlocking GraphQL 365-day contribution calendars, streaks, milestone PRs, and review counts. Never prefix with `NEXT_PUBLIC_`.
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `AUTH_SECRET` *(optional)*: Enables optional `Connect GitHub (read:user)` on the cover so signed-in visitors can include private contribution counts without exposing private repository contents.
- `NETLIFY_DB_URL` / `OPENAI_API_KEY` / `OPENAI_BASE_URL`: Automatically injected by Netlify CLI (`netlify dev`) and Netlify production runtimes.

### Verification Commands

```bash
npm test
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/eslint .
npm run build
```

---

## Repository Map

```text
app/                         Next.js App Router pages, API routes, & global styles
  api/analysis/start/        GitHub ingestion, deduplication, analytics & AI narrative pipeline
  api/auth/github/           Optional read:user OAuth login, callback, status, & logout routes
  api/github/avatar/         CORS-safe avatar proxy with CDN query-key isolation
  api/health/                Database, AI Gateway, & GitHub auth readiness check
  r/[slug]/                  Public shareable Paddock Pass route
components/passport/         Three.js 3D desk, interactive spreads, landing showcase, coverage modal
lib/                         Deterministic analytics, GitHub client, OAuth crypto, DB & AI gateway
  passport/                  Procedural F1 textures, portrait processor, 3D curl math, 2D spread canvas
netlify/database/migrations/ Auto-applied Netlify Database SQL migrations
docs/                        Architecture specs, acceptance criteria, & submission screenshots
```
