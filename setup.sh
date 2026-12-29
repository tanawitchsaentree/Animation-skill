#!/bin/bash
# one-time setup (needs node >= 20, ffmpeg on PATH or ~/.local/bin/ffmpeg)
set -e
cd "$(dirname "$0")/amazon" && npm install
cd ../bear-chase && npm install three playwright && npx playwright install chromium
echo "done. read CLAUDE.md"
