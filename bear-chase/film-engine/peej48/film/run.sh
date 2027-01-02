set -e
export FILM_CHROMIUM=$(find ~/Library/Caches/ms-playwright -name chrome-headless-shell|head -1)
export FILM_SINGLE_PROCESS=1 FILM_FFMPEG="$PWD/../node_modules/.bin/ffmpeg"
base=peej48/film
for id in ${2:-A B C D}; do
 out=""
 if [ "$1" = render ]; then out="$base/$id.mp4"; fi
 node film.mjs "$1" "$base/$id.json" $out >"/tmp/p48$id$1.log" 2>&1 || { tail -12 "/tmp/p48$id$1.log";exit 1; }
 echo "$id $1"
done
