#!/bin/bash
set -eu
cd "$(dirname "$0")/../.."
ff=../node_modules/.bin/ffmpeg
dir=peej48/v4
dest=../../../Peej-Forest-Wildlife-v4
node "$dir/gusts.mjs"
voice=(../../../../ElevenLabs_2026-12-31T05_28_43_Peej*.mp3)
"$ff" -y -loglevel error -i "$dir/A.mp4" -i "$dir/B.mp4" -i "$dir/C.mp4" -i "$dir/D.mp4" \
 -framerate 30 -i "peej48/v3/out/wind0/%d.png" -i "${voice[0]}" -f s16le -ar 44100 -ac 2 -i assets/trail-wind.raw \
 -f lavfi -i 'anoisesrc=r=44100:d=8.6:c=pink:seed=459' \
 -framerate 30 -i "peej48/v3/out/wind1/%d.png" -framerate 30 -i "peej48/v3/out/wind2/%d.png" \
 -f s16le -ar 44100 -ac 2 -i "$dir/out/gusts.raw" \
 -filter_complex "
 [0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0,settb=1/30,setpts=N[base];
 [4:v]format=yuva444p,gblur=sigma=1.65:steps=2,setpts=PTS+215/30/TB[x];
 [8:v]format=yuva444p,gblur=sigma=1.65:steps=2,setpts=PTS+533/30/TB[y];
 [9:v]format=yuva444p,gblur=sigma=1.65:steps=2,setpts=PTS+760/30/TB[z];
 [base][x]overlay=eof_action=pass[u];[u][y]overlay=eof_action=pass[v];[v][z]overlay=eof_action=pass,setsar=1[picture];
 [5:a]aformat=channel_layouts=stereo[voice];
 [6:a]aloop=loop=5:size=1014300,atrim=duration=48.51,afade=in:d=0.5,afade=out:st=47.35:d=1.15,volume=1.62[air];
 [7:a]highpass=f=130,lowpass=f=4700,volume=0.14,afade=in:d=1,afade=out:st=7.65:d=0.9,adelay=18050:all=1[river];
 [10:a]volume=2.9[gusts]; [voice][air][river][gusts]amix=inputs=4:duration=first:normalize=0,alimiter=limit=0.93:level=false:attack=2[mix]" \
 -map '[picture]' -map '[mix]' -c:v libx264 -crf 17 -preset fast -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -t 48.51 -metadata comment="Rabbit rigged by FourthGreen https://sketchfab.com/3d-models/rabbit-rigged-e7213589744d436b9d96e2dbb31198a5 and Eurasian Robin by Nestaeric https://sketchfab.com/3d-models/eurasian-robin-free-download-1fe1c2ba2c854eaca7703cce3c296b57 (scaled and animated, https://creativecommons.org/licenses/by/4.0/)" -movflags +faststart "$dest.mp4"
