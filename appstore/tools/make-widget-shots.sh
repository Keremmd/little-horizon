#!/bin/bash
# Renders the widget views for the App Store "widgets" screenshot.
#   ./make-widget-shots.sh [simulator-udid]   (default: the first booted simulator)
# Run `node screenshots.js capture` first: it writes the city pictures and widget data this uses.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
RAW="$ROOT/appstore/screenshots/raw"
DEV="${1:-$(xcrun simctl list devices booted | grep -oE '[0-9A-F-]{36}' | head -1)}"
[[ -z "$DEV" ]] && { echo "Boot a simulator first (open -a Simulator)"; exit 1; }
BUILD="$(mktemp -d)"
sed -e 's/^private //' -e 's/^@main$//' "$ROOT/ios/LittleHorizonWidget/LittleHorizonWidget.swift" > "$BUILD/W.swift"
xcrun -sdk iphonesimulator swiftc -target arm64-apple-ios17.0-simulator -O -o "$BUILD/wshot" "$BUILD/W.swift" "$HERE/widget-shots/main.swift"
# the simulator process works in a temp folder (it may not read ~/Desktop or ~/Documents)
mkdir -p "$BUILD/raw"
cp "$RAW"/postcard-*.jpg "$RAW"/widget-*.json "$BUILD/raw/"
for L in tr en; do
  xcrun simctl spawn "$DEV" "$BUILD/wshot" "$BUILD/raw" "$L" 2>/dev/null
  rm -rf "$RAW/widgets-$L"; cp -R "$BUILD/raw/widgets-$L" "$RAW/"
done
rm -rf "$BUILD"
