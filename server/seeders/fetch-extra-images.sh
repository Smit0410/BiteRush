#!/usr/bin/env bash
# Pulls a wider pool of real food photos from foodish-api so no two dishes in a
# menu share the same picture. Usage: bash seeders/fetch-extra-images.sh
set -u
cd "$(dirname "$0")/.." || exit 1
OUT="uploads/demo"
mkdir -p "$OUT"

# tag -> foodish category
fetch () {
  tag="$1"; cat="$2"; want="$3"; got=0; n=1
  while [ "$got" -lt "$want" ] && [ "$n" -le 40 ]; do
    url="https://foodish-api.com/images/$cat/$cat$n.jpg"
    tmp="$OUT/.tmp-$tag-$n.jpg"
    code=$(curl -s -m 20 -L -o "$tmp" -w "%{http_code}" "$url")
    size=$(wc -c < "$tmp" 2>/dev/null | tr -d ' ')
    if [ "$code" = "200" ] && [ "${size:-0}" -gt 20000 ]; then
      got=$((got+1))
      mv "$tmp" "$OUT/$tag-x$got.jpg"
      printf '%s %s\n' "$tag" "$tag-x$got.jpg"
    else
      rm -f "$tmp"
    fi
    n=$((n+1))
  done
  echo "-- $tag: $got new photo(s)"
}

fetch pizza pizza 6
fetch burger burger 6
fetch biryani biryani 6
fetch dessert dessert 6
fetch southindian dosa 5
fetch southindian2 idly 4
fetch punjabi butter-chicken 5
fetch streetfood samosa 4
fetch rice rice 4
