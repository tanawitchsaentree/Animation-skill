set -eu
for i in "$@"; do
 if node film.mjs check "$m/$i.json" > "$m/$i.log" 2>&1 && node film.mjs preview "$m/$i.json" "$m/out/$i.html" > "$m/$i.preview" 2>&1;then echo "$i ok";else rg '^Error|TypeError' "$m/$i.log" "$m/$i.preview" 2>/dev/null|cut -c1-190;fi
done
