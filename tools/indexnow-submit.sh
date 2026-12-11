#!/usr/bin/env bash
# Pings the IndexNow API (Bing, Yandex and other participants) with every URL in
# site/sitemap.xml, so a new or changed page gets picked up in minutes/hours instead
# of waiting for the next crawl. The key file it proves ownership with lives at
# site/<key>.txt (served at https://auzslab.in/<key>.txt) -- don't delete or rotate
# that file without updating KEY below to match, or submissions will be rejected.
# Run this by hand after publishing new/changed marketing pages. No cron job: content
# here doesn't change often enough to justify one, and IndexNow itself asks you not
# to submit unchanged URLs repeatedly.
set -euo pipefail
cd "$(dirname "$0")/.."

KEY="58be01f4caf7d7024e79750063d9b365"
HOST="auzslab.in"
KEY_LOCATION="https://${HOST}/${KEY}.txt"

urls=$(grep -o '<loc>[^<]*</loc>' site/sitemap.xml | sed -e 's/<loc>//' -e 's#</loc>##')
url_count=$(echo "$urls" | wc -l)
json_urls=$(echo "$urls" | sed 's/.*/"&"/' | paste -sd, -)

curl -sS -X POST "https://api.indexnow.org/indexnow" \
  -H "Content-Type: application/json; charset=utf-8" \
  -d "{\"host\":\"${HOST}\",\"key\":\"${KEY}\",\"keyLocation\":\"${KEY_LOCATION}\",\"urlList\":[${json_urls}]}" \
  -w "\nHTTP status: %{http_code}\n"

echo "Submitted ${url_count} URLs to IndexNow."
