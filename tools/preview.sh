#!/bin/sh
# Writes a copy of index.html for publishing as a preview page.
# The copy's build line also names the commit it was made from (plus "+" if there are changes not yet committed),
# so a preview can be told apart from the build on the main page.
# It stops if index.html is behind the files in src/ (run node tools/build.js first).
# Usage: tools/preview.sh OUTPUT_FILE
dir="$(dirname "$0")/.."
node "$dir/tools/build.js" --check || exit 1
commit="$(git -C "$dir" rev-parse --short HEAD 2>/dev/null)"
[ -n "$commit" ] && [ -n "$(git -C "$dir" status --porcelain -- index.html 2>/dev/null)" ] && commit="$commit+"
sed "s/^const BUILD = { number: \([0-9]*\), date: '\([0-9-]*\)', commit: '' };/const BUILD = { number: \1, date: '\2', commit: '$commit' };/" "$dir/index.html" > "$1"
