# AngryMaleVet Mission Control

A private news and research dashboard. Next.js 16 (App Router), deployed on Vercel (free Hobby plan), with Supabase for saved data.

## Tabs

- Dashboard: 24-hour rollup ranked by how many outlets cover a story (no AI), with numbered source links, plus per-outlet headline feeds from 8 outlets and a pin button on every article
- Military: situation cards (Iran, Cuba, Russia/Ukraine, Israel/Gaza, Taiwan Strait/China) that follow a story by keyword, each with a running assessment, a dated notes log, a coverage trend, a day-by-day timeline, and a 60-day heat strip. Below them, topic feeds: U.S. Conflicts, International, Intelligence Community, Veterans & Benefits, Policy
- Follow the Money, Studio (story board, brief builder, ideas and calendar, corrections log) and Resources (curated source links, edit lib/resources.ts)

## Themes

Night Desk, Command Brief, Patriot, Harbor, and Foundry, each with dark and light modes and three text sizes. Saved per browser.

## Access

The whole site sits behind a shared passcode. Visitors without a valid session cookie are redirected to /login, and all API routes return 401. If the passcode settings are missing, nothing is let in.

- 5 wrong tries from one address locks that address out for 15 minutes
- Changing `APP_PASSCODE` signs everyone out

## Environment variables (set in Vercel, never commit)

| Name | What it is |
| --- | --- |
| `APP_PASSCODE` | The passcode you choose |
| `SESSION_SECRET` | A long random string, 32+ characters |
| `SUPABASE_URL` | https://ftlbnhxhxhjxgiteoxyv.supabase.co |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (Project Settings, API Keys) |
| `CRON_SECRET` | Optional. Any long random string. Lets the daily snapshot and money jobs run on a schedule |
| `FEC_API_KEY` | Optional. Free key from api.data.gov. Without it a shared demo key is used |
| `BARGO_API_KEY` | Optional but recommended. Free key from bargo.ai for congressional trades |
| `FRED_API_KEY` | Free key from fredaccount.stlouisfed.org/apikeys. Needed for the wealth chart because the public FRED site refuses connections from Vercel |
| `FINNHUB_API_KEY` | Optional. Free key from finnhub.io for the market pills |
| `NEXT_PUBLIC_REFRESH_SECONDS` | Optional, defaults to 900 |

`.env.example` lists the same names with no values.

## Local development

```
npm install
cp .env.example .env.local   # fill in values
npm run dev
```

Set `NEWS_FIXTURE=1` in `.env.local` to show sample headlines when feeds are unreachable. This is ignored in production.

## Database

Tables, all with row level security on and no public policies (server access only): `pins`, `login_attempts`, `situations`, `situation_notes`, `situation_hidden`, and `situation_snapshots`.

## Coverage trend

The trend line, timeline, and heat strip measure coverage intensity (how many matching articles the news produced), not how serious a conflict is. One snapshot is saved per situation per day (UTC). Snapshots are recorded whenever the Military page loads, and also by a daily job (`vercel.json`) when `CRON_SECRET` is set. Archived situations keep recording quietly, so history is there if you revive one.

## Military feeds

Feed addresses live in `lib/military-sources.ts`. A feed that does not respond is skipped, and the footer status names it, so a bad address never breaks the page.

## Follow the Money (pass 1)

The Money tab shows the most active congressional stock traders (top 5 per party, chosen by disclosed trade count only), a profile page for any sitting member of Congress, a chart of who holds U.S. wealth, and a President and Vice President section. The pill bar at the bottom of every page shows the national debt, three market funds, the top 1% wealth share, and new congressional trades this week.

Sources and limits:
- Stock trades come from Bargo (https://www.bargo.ai), which republishes House Clerk and Senate filings. It covers roughly the last 3 months. A visible "Data via Bargo" credit is required and is shown on the Money page and in the pill bar. Their terms are unclear about keeping records in a database, so everything from Bargo is held only as a short cache (about a day). Consider emailing them to confirm.
- Campaign money comes from the FEC (api.open.fec.gov). Donor employers cover itemized contributions only (over $200).
- Wealth shares come from the Federal Reserve Distributional Financial Accounts through FRED CSV downloads (quarterly).
- National debt comes from the U.S. Treasury Debt to the Penny API.
- Market pills use the SPY, DIA and QQQ funds as stand-ins for the three indexes, because the free Finnhub plan has no index values.
- President and Vice President show names and links to the official filings. No wealth numbers are shown until they can be added by hand with a link to the exact filing.
- Members are matched between data sets by chamber, state and last name. If a match is unclear the trader is left out rather than guessed.

Caching: outside responses are cached in memory and in the Supabase table fm_cache (server only). If a source fails, the last saved copy is shown with a note. A daily job (/api/cron/money, 10:00 UTC) warms the cache.

## Time zone

Daily snapshots and the coverage heat strip use U.S. Eastern time (America/New_York), including daylight saving changes. The snapshot job runs at 04:30 UTC, which is 11:30 PM or 12:30 AM Eastern, and labels the snapshot with the Eastern day that just ended.

## Breaking now and PAC money

- The dashboard has a "Breaking now" box at the top. It reads `/api/rollup?hours=6`, shows the newest stories first, and the Last hour tab filters that list in the browser. It re-checks every 3 minutes while the page is open. No new keys or storage.
- Follow the Money has a "top 5 by PAC money" table (House and Senate) and each member page lists their top PAC donors. Both come from the FEC and use the existing `FEC_API_KEY`. Cached 12 hours; the daily money cron pre-warms the top 5 list.
