# OpenSource Wrapped — Netlify Unwrapped 2026 Track 2 Submission

**Live App URL:** https://opensource-wrapped.netlify.app  
**Health Check URL:** https://opensource-wrapped.netlify.app/api/health  
**Track:** Netlify Unwrapped 2026 — Track 2: Year in Review  

## Tagline
**Your GitHub season, timed like a Grand Prix.**

## Description
OpenSource Wrapped transforms any public GitHub contributor's year into a tactile **3D F1 Paddock Pass** resting on a charcoal pit-lane asphalt timing desk. Built with Three.js, Next.js App Router, Netlify Database, and Netlify AI Gateway, any visitor can enter a GitHub handle with zero setup and flip through 3D curling spreads backed by verifiable public activity.

Every metric, race-round stamp, contributed organization, vertical telemetry barcode, 24-hour qualifying clock, and 7-day cadence chart is calculated deterministically from live GitHub REST and GraphQL records. Netlify AI Gateway turns the structured evidence pack into grounded field notes bound strictly to cited source IDs, while Netlify Database persists every report under a permanent `/r/[slug]` share link alongside a downloadable PNG podium keepsake card.

## Demo Flow
1. Land on **https://opensource-wrapped.netlify.app**, featuring the pit-lane timing desk, matte carbon & Rosso Corsa **OpenSource Paddock Pass** (`Inspect 3D` interactive tilt), and an interactive six-spread specimen preview.
2. Enter any public GitHub username and choose `2026 YTD` or `2025` (or optionally connect GitHub `read:user` when OAuth is enabled to include private contribution counts without exposing private repositories).
3. Watch the live retrieval ledger collect public profile, repositories, organizations, authored pull requests, authored issues, PR merge state, and (when authenticated) GraphQL 365-day contribution calendar, streaks, first PR, most-discussed PR, and review counts.
4. Flip through the 3D Paddock Pass spreads:
   - **01 · Driver Credential & 12 Rounds, Stamped:** High-clarity driver portrait, verified stats, scrutineering MRZ strip, 12 circular round stamps (`JAN`–`DEC`), and tilted `PADDOCK @handle` sticker.
   - **02 · Constructors & Circuits:** Rosso Corsa spread highlighting external organizations, repositories contributed to, public record seal, and 12-sector telemetry barcode matrix.
   - **03 · Stewards Log (Defining Work):** Championship gold & cream filterable timeline (`ALL` / `PRs` / `ISSUES`), first PR and most-discussed PR milestones, and clickable GitHub threads.
   - **04 · Power Unit & Telemetry:** Observed repository languages, proportion bar, top repositories, and engraved Grand Prix circuit telemetry plate.
   - **05 · Pit Wall Cadence:** Deep pit-slate 24-hour UTC qualifying clock, F1 telemetry Polaroid card, longest consecutive streak, and 7-day (`MON`–`SUN`) cadence bars.
   - **06 · Podium Keepsake Pass:** Closed back cover beside a perforated checkered-flag keepsake card with PNG export and permanent `/r/[slug]` sharing.
5. Open **Data scope** (`CoverageModal`) to inspect live Netlify Database + Netlify AI Gateway runtime health, source coverage status, and clickable source receipts.

## Netlify Primitives

### Netlify Database
**Role:** Primary PostgreSQL persistence layer storing analysis run status, source coverage metadata, deterministic telemetry analytics, evidence references, and immutable `/r/[slug]` snapshots.

**Primitive-use summary for submission form:**
> Netlify Database (`@netlify/database` with native migrations in `netlify/database/migrations/`) persists every GitHub analysis run, source coverage ledger, deterministic telemetry analytics, and immutable `/r/[slug]` Paddock Pass snapshot so shared reports load instantaneously without re-querying GitHub.

### Netlify AI Gateway
**Role:** Server-side narrative engine synthesizing the compact, evidence-ID-indexed activity pack into six grounded chapters and a closing summary without fabricating numbers.

**Primitive-use summary for submission form:**
> Netlify AI Gateway (`new OpenAI()` via Netlify's injected gateway credentials) transforms verified GitHub profile, organization, PR, and cadence evidence into six concise editorial chapters validated strictly against source evidence IDs and deterministic-number guardrails.
