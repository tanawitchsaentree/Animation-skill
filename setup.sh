#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node -e 'if (Number(process.versions.node.split(".")[0]) < 20) throw Error("Use Node 20+")'
case "${1:-all}" in
  all) npm ci --prefix amazon ;;
  forest)
    cd bear-chase
    npm ci
    npm ci --prefix film-engine
    npm run doctor
    npm run film:test
    npm run forest:check
    npm run studio:forest
    echo 'Open bear-chase/out/Forest-Studio.html'
    exit 0 ;;
  studio)
    cd bear-chase
    npm ci --omit=optional
    npm ci --prefix film-engine
    npm run studio:test
    npm run studio
    echo 'Open bear-chase/out/Actor-Studio.html in a WebGL 2 browser.'
    exit 0 ;;
  film) ;;
  *) echo 'Usage: ./setup.sh [film|studio|forest]' >&2; exit 2 ;;
esac
cd bear-chase
npm ci
npm ci --prefix film-engine
if [[ -z "${FILM_CHROMIUM:-}" ]]; then
  ./node_modules/.bin/playwright install chromium
fi
npm run film:test
echo 'Read AGENTS.md and bear-chase/film-engine/README.md'
