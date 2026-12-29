#!/bin/bash
cd "/Users/tanawitch.saentree/Downloads/claude stickman/bear-chase"
out=$1; page=$2; shift 2; ins=(); i=0
for t in "$@"; do node render.mjs --w 1080 --h 1920 --page $page --frame $t --samples 1 2>&1 | grep -iE "error" | head -2; cp out/still.jpg out/v_$t.jpg; ins+=(-i out/v_$t.jpg); i=$((i+1)); done
f=""; for ((j=0;j<i;j++)); do f+="[$j]scale=360:640[s$j];"; done; row=""; for ((j=0;j<i;j++)); do row+="[s$j]"; done
~/.local/bin/ffmpeg -y -loglevel error "${ins[@]}" -filter_complex "${f}${row}hstack=$i[o]" -map "[o]" $out
