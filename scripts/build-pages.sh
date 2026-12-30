#!/usr/bin/env bash
set -euo pipefail

# Publish only the website runtime. Source archives, documentation, and Supabase
# migrations remain in GitHub but are intentionally excluded from the public site.
# Cloudflare Pages serves only the dist/ directory produced by this script.
rm -rf dist
mkdir -p dist

cp index.html app.js styles.css pwa.js service-worker.js manifest.webmanifest offline.html supabase-config.js logo.png 1798554320373.png dist/
cp -R assets dist/assets

echo "Prepared Pages output:"
find dist -type f | wc -l
du -sh dist
