# Shrek's Mission Control Center

A Next.js news dashboard that pulls live RSS feeds from multiple sources into
one screen, with:

- A main dashboard with source tiles and clickable article cards.
- A 24-hour fallback summary rollup (no AI key required).
- A dedicated U.S./Iran page with a daily rollup, a past-6-hours rollup, and
  a notes panel.
- A social media tab with official platform links for each source.

## Deploying to Vercel (recommended)

This app is built to run as a normal website on Vercel — no Electron, no
desktop install. Anyone with the URL can open it in a browser on Mac,
Windows, or mobile.

1. Push this project to a GitHub repository.
2. Go to https://vercel.com, sign in, and click **Add New Project**.
3. Import the GitHub repo. Vercel auto-detects Next.js — no config needed.
4. Click **Deploy**.
5. Once deployed, Vercel gives you a public URL (e.g.
   `https://your-project.vercel.app`). Share that link — that's it.

### Optional environment variable

- `NEXT_PUBLIC_REFRESH_SECONDS` — how often the dashboard auto-refreshes, in
  seconds. Defaults to 900 (15 minutes). Set this in Vercel under
  **Settings > Environment Variables** if you want to change it.

## Local development

```bash
npm install
npm run dev
```

Then open http://localhost:3000

## News sources

Configured in `lib/sources.ts`. Currently: The Hill, ABC News, NBC News,
Axios, NPR, Reuters, AP News, and POLITICO. To change the lineup, edit that
file — each source needs an `id`, `name`, `homepage`, an RSS feed URL, and
(optionally) social links and U.S./Iran keyword matches for the Iran page
filter.

## Notes panel

The U.S./Iran page's notes panel saves to the browser's local storage. Notes
are per-device/per-browser — they won't sync between, say, a phone and a
laptop.

## Social media tab

This tab is a launcher with official platform links per source, not a live
feed puller. Real-time post ingestion from Facebook, X, Instagram, TikTok,
etc. requires official platform APIs or a paid aggregation service, which
isn't included here.
