#!/bin/sh
# Egy kiadás letölthető fájljai a release mappába: a jegyzet PDF-je, valamint a gyakorló szerver és a webshop egy zipben.
# Használat: sh tools/release.sh 0.16.0
# A zip a legutóbbi commitból készül (git archive), ezért commit után futtasd.
set -e
cd "$(dirname "$0")/.."
V="$1"
if [ -z "$V" ]; then echo "Használat: sh tools/release.sh <verzió, például 0.16.0>"; exit 1; fi
mkdir -p release
sh tools/build.sh
mv angular-basics.pdf "release/AngularBasicsNotes2027ByJZv$V.pdf"
git archive --format=zip -o "release/AngularBasicsFiles2027ByJZv$V.zip" HEAD server webshop LICENSE
ls -l release
