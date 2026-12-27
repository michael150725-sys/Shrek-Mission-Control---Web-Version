# AngryMaleVet Mission Control

A private news and research dashboard. Next.js 16 (App Router), deployed on Vercel (free Hobby plan), with Supabase for saved data.

## Tabs

- Dashboard: 24-hour rollup ranked by how many outlets cover a story (no AI), with numbered source links, plus per-outlet headline feeds from 8 outlets and a pin button on every article
- Military: placeholder (currently shows the U.S./Iran board); situation cards are next
- Follow the Money, Studio, Resources: placeholders for upcoming builds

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

Two tables, both with row level security on and no public policies (server access only): `pins` and `login_attempts`.
