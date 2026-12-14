# Netlify Deployment & Submission Setup

Follow these steps to connect **OpenSource Wrapped** to Netlify Database, Netlify AI Gateway, and your GitHub repository before submitting to **Netlify Unwrapped 2026 (Track 2: Year in Review)**.

## 1. Push to GitHub

```bash
git init
git add .
git commit -m "feat: OpenSource Wrapped 3D Passport"
gh repo create opensource-wrapped --public --source=. --push
```

## 2. Connect to Netlify & Provision Primitives

1. Install or run the Netlify CLI (`npx netlify@latest login`) and link/initialize your site:
   ```bash
   npx netlify@latest init
   ```
2. In your Netlify Site Dashboard:
   - **Netlify Database:** Provision Netlify Database (powered by `@netlify/database` + `netlify/database/migrations/0001_yearbook_reports.sql`, applied automatically on deploy).
   - **Netlify AI Gateway:** Trigger at least one **production deploy** so Netlify injects `OPENAI_API_KEY` and `OPENAI_BASE_URL` into the Next.js server runtime.
   - **GitHub API Token (Recommended):** Under **Site configuration -> Environment variables**, add a server-only read-only public `GITHUB_TOKEN` (no `NEXT_PUBLIC_` prefix). This raises GitHub limits from 60/hr to 5,000/hr and enables the full GraphQL 365-day contribution calendar, streak, and PR review counts for every visitor.

## 3. Verify Before Submitting

1. Visit `https://<your-site>.netlify.app/api/health` and confirm:
   - `"netlifyDatabase": "connected"`
   - `"netlifyAiGateway": "configured"`
   - `"githubApi": "authenticated"`
2. Generate a passport for any public GitHub username on `https://opensource-wrapped.netlify.app`, open **Data scope** to confirm live Database + AI Gateway status, and verify the `/r/[slug]` share link in an incognito browser window.
3. Freeze production deploys before **December 14, 2026 (11:59 PM PT)** until winners are announced on December 18.
