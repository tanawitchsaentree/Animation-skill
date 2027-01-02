#!/bin/bash
set -eu
cd "$(dirname "$0")/../.."
ff=../node_modules/.bin/ffmpeg
v=../../../Peej-Forest-Wildlife-v4.mp4
"$ff" -y -loglevel error -i "$v" -vf "select='between(n,221,257)*not(mod(n-221,6))+between(n,539,575)*not(mod(n-539,6))+between(n,766,802)*not(mod(n-766,6))',scale=135:240,tile=7x3" -frames:v 1 -q:v 2 /tmp/wind50.jpg
"$ff" -y -loglevel error -ss 21.45 -i "$v" -vf 'fps=4,crop=290:505:353:388,scale=203:354,tile=4x2' -frames:v 1 -q:v 2 /tmp/birds50.jpg
"$ff" -y -loglevel error -i "$v" -vf "select='eq(n,105)+eq(n,299)+eq(n,688)+eq(n,1380)',scale=378:672,tile=4x1" -frames:v 1 -q:v 2 ../../../Peej-Forest-Wildlife-v4.jpg
"$ff" -nostats -i "$v" -af volumedetect -f null - 2>&1|grep -E 'Duration|Video: h264|Audio: aac|volume:|frame='
export FILM_CHROMIUM=$(find ~/Library/Caches/ms-playwright -name chrome-headless-shell|head -1)
node peej48/v4/verify.mjs
