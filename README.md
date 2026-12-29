# Jesus Reigns — Complete Repair Source

This package contains the repaired responsive single-page app for the existing Cloudflare Pages project and Supabase backend.

## Files
- `index.html` — application structure and navigation.
- `app.js` — resilient initialization, authentication, Bible search, stories, devotion, private journal, prayer network, privacy-safe map, and admin dashboard.
- `styles.css` — responsive Gold / White / Black / Purple theme.
- `supabase-config.js` — public Supabase project URL and publishable key. A publishable key is intended for browser use; database access must remain protected by RLS.
- `supabase/migrations/202612290001_jesus_reigns_core.sql` — original core schema snapshot supplied in the source ZIP; it is retained for reference and is not automatically re-applied.

## Existing backend assumptions verified against the connected project
- Tables: `bible_books`, `bible_verses`, `bible_stories`, `devotions`, `intercessor_commitments`, `journal_entries`, `profiles`.
- Public Bible reads and published story/devotion reads are RLS-protected.
- Journal entries are private to the signed-in owner.
- Intercessor registrations can be submitted publicly; personal records are restricted to administrators.
- Public map data comes from `intercessor_public_locations()` and is aggregated at community level with a minimum-count privacy threshold.
- Admin status is checked with `is_jesus_reigns_admin()`.

## Important configuration note
The app uses Supabase email/password authentication. If new accounts must be auto-approved without email confirmation, disable email confirmations in Supabase Authentication settings. The browser client cannot safely override a project-level confirmation policy.

## Testing notes
- JavaScript syntax check: passed with `node --check app.js`.
- HTML parser check: passed.
- All direct JavaScript element-ID references were checked against `index.html`; no missing IDs found.
- A full authenticated browser test and production smoke test still require a real browser session connected to the live Supabase project.
