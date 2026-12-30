# Repository layout

This repository contains the Jesus Reigns web app and its source materials.

- `index.html`, `app.js`, `styles.css` — application shell, interactions, and styling.
- `pwa.js`, `manifest.webmanifest`, `service-worker.js`, `offline.html` — installable app and offline shell.
- `supabase/` — database migrations and Edge Functions.
- `assets/photos/` — optimized ministry photography.
- `assets/bible-stories/genesis/` — processed, deduplicated Genesis story illustrations and catalogue.
- `assets/brand/variants/` — alternate logo exports; the root `logo.png` and `1798554320373.png` remain the active app icon and header logo.
- `archives/bible/genesis-source/` — the 20 original Genesis ZIP source archives. GitHub Actions extracts these into the optimized Genesis asset library.
- `archives/media-source/` — original media source ZIP archive(s).
- `docs/guides/` — installation and usage guides.
- `docs/screenshots/` — project screenshots.
- `docs/REPOSITORY-STRUCTURE.md` — this directory guide.

## Bible translations

The Bible reader loads the public translation catalogue from Bible API at runtime and reads passages by reference. Keyword search remains connected to translations already stored in Supabase. External passage bookmarks are stored locally on the current device; the existing signed-in Supabase bookmarks remain available for locally stored verses.

The public catalogue includes public-domain and openly licensed translations. Copyrighted translations such as NIV and additional language editions (including Cebuano editions) require an authorized provider plan and the relevant publisher/license permissions. Do not copy copyrighted Bible text into this repository without permission.

## Source archive workflow

The workflow at `.github/workflows/inspect-bible-archives.yml` expects 16 original Genesis archives and 4 additions under `archives/bible/genesis-source/`. It preserves the supplied folder hierarchy, deduplicates exact binary matches, and regenerates `assets/bible-stories/genesis/catalog.json`.
