#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
ff=${FILM_FFMPEG:-../node_modules/.bin/ffmpeg}
[[ -x "$ff" ]] || ff=ffmpeg
dir=out/lost
"$ff" -loglevel error -y -f s16le -ar 44100 -ac 2 -i assets/trail-wind.raw \
 -af 'atrim=start=0.30:end=10.7,asetpts=PTS-STARTPTS,aloop=loop=6:size=264600:start=194040,asetpts=N/SR/TB,apad,atrim=duration=40,afade=t=in:d=0.12,afade=t=out:st=39:d=1,volume=3.2' "$dir/bed.wav"
if [[ -f "$dir/picture.mp4" ]]; then
 "$ff" -loglevel error -y -i "$dir/picture.mp4" -i "$dir/bed.wav" -c:v copy -c:a aac -b:a 192k -t 40 -movflags +faststart "$dir/Lost-in-the-Forest.mp4"
fi
