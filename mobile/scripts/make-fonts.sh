#!/usr/bin/env sh
set -eu

here="$(cd "$(dirname "$0")" && pwd)"
mobile="$(dirname "$here")"
src="$mobile/../app/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2"
out="$mobile/assets/fonts"
py="${PYTHON:-python3}"

mkdir -p "$out"

instance() {
  "$py" -m fontTools.varLib.instancer "$src" "wght=$2" "wdth=$3" --static -o "$out/$1.ttf"
}

instance Archivo-400 400 100
instance Archivo-600 600 100
instance Archivo-700 700 100
instance Archivo-750 750 100
instance Archivo-800 800 100
instance ArchivoCond-700 700 82
instance ArchivoCond-800 800 82
instance ArchivoXCond-800 800 72
instance ArchivoXCond-850 850 72
