#!/bin/sh
# A jegyzet PDF-jének elkészítése. Használat: sh tools/build.sh   → angular-basics.pdf
set -e
cd "$(dirname "$0")/.."
python3 tools/build_notes.py angular-basics.md
sh tools/pdf/build_collection.sh angular-basics.md "Angular alapok TypeScripttel" "Angular 22" "Angular alapok TypeScripttel" "https://github.com/JuhaszZoltan/AngularBasics2027/blob/main/"
rm -f angular-basics.md
echo "kész: angular-basics.pdf"
