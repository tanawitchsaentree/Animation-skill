#!/bin/bash
# grid.sh out.jpg page t1 t2 t3 t4 (2x2)
cd "/Users/tanawitch.saentree/Downloads/claude stickman/bear-chase"
out=$1; page=$2; shift 2; ins=(); i=0
for t in "$@"; do node render.mjs --w 1920 --h 1080 --page $page --frame $t --samples 1 2>&1 | grep -iE "error" | head -2; cp out/still.jpg out/g_$t.jpg; ins+=(-i out/g_$t.jpg); i=$((i+1)); done
f=""; for ((j=0;j<i;j++)); do f+="[$j]scale=960:540[s$j];"; done
~/.local/bin/ffmpeg -y -loglevel error "${ins[@]}" -filter_complex "${f}[s0][s1]hstack=2[a];[s2][s3]hstack=2[b];[a][b]vstack=2[o]" -map "[o]" $out
