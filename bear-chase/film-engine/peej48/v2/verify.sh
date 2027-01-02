set -eu
cd "$(dirname "$0")"
export FILM_CHROMIUM="${FILM_CHROMIUM:-$(find ~/Library/Caches/ms-playwright -name chrome-headless-shell|head -1)}"
node build.mjs
