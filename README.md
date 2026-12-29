# Jesus Reigns

Responsive static frontend for Jesus Reigns, connected to Supabase Auth and Postgres.

## Features
- Email/password registration and login using Supabase Auth.
- Cloud journal with per-user Row Level Security.
- Bible search UI backed by `bible_books` and `bible_verses`.
- Bible story cards and database-backed daily devotion with fallback devotion.
- Purple, gold, white and black responsive UI.

## Supabase
Project ref: `qwctlbcpesrmhoxsifio`.

The schema migration is in `supabase/migrations/202612290001_jesus_reigns_core.sql`.
The publishable key in `supabase-config.js` is designed for browser use. Never put a Supabase service-role/secret key in frontend code.

### Instant signup (no email confirmation)
In Supabase Dashboard → Authentication → Providers → Email, turn OFF **Confirm email**. This is an Auth project setting and must be verified in the dashboard. This app uses only email and password.

## Bible text
The database schema and search UI are ready, but the full KJV verse dataset has not been imported. Add a translation dataset only after verifying its license and provenance. Do not assume a Bible API's terms permit redistribution.

## Cloudflare Pages
The GitHub Actions workflow `.github/workflows/deploy-cloudflare.yml` deploys the static site to the Cloudflare Pages project `jesus-reigns` on pushes to `main`.

Add these GitHub Actions repository secrets:
- `CLOUDFLARE_API_TOKEN` — Cloudflare API token with Cloudflare Pages edit permissions.
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account ID.

Create the Pages project `jesus-reigns` in Cloudflare once (or change the workflow project name to your existing Pages project). Then push to `main` or run the workflow manually.

## Local preview
Open `index.html` in a browser or serve this folder with any static file server.
