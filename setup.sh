#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node -e 'if (Number(process.versions.node.split(".")[0]) < 20) throw Error("Use Node 20+")'
case "${1:-all}" in
  all) npm ci --prefix amazon ;;
  film) ;;
  *) echo 'Usage: ./setup.sh [film]' >&2; exit 2 ;;
esac
cd bear-chase
npm ci
npm ci --prefix film-engine
if [[ -z "${FILM_CHROMIUM:-}" ]]; then
  ./node_modules/.bin/playwright install chromium
fi
npm run film:test
echo 'Read AGENTS.md and bear-chase/film-engine/README.md'
