#!/usr/bin/env bash
# Genera img/diagrams/<diagrama>-<idioma>-<tema>.svg con TALA.
# Uso: bash diagrams/build.sh   (requiere d2 >= 0.10; semillas de TALA fijas para que ES y EN tengan la misma forma)
set -euo pipefail
cd "$(dirname "$0")"
D2="${D2:-d2}"
out=../img/diagrams
mkdir -p "$out"
for d in arquitectura mensaje envio; do
  for lang in es en; do
    for theme in light dark; do
      tmp="_build_${d}_${lang}_${theme}.d2"
      { echo "vars: {"; cat "vars/$lang.d2" "vars/$theme.d2"; echo "}"; cat _clases.d2 "$d.d2"; } > "$tmp"
      tid=0; [ "$theme" = dark ] && tid=200
      # Semilla por diagrama e idioma: la que deja ES y EN con la misma forma.
      seed=3; [ "$d" = arquitectura ] && [ "$lang" = es ] && seed=12
      "$D2" --layout=tala --tala-seeds="$seed" --theme="$tid" --pad=16 "$tmp" "$out/$d-$lang-$theme.svg" >/dev/null
      rm "$tmp"
    done
  done
done
ls "$out"
