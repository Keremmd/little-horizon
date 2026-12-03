#!/bin/bash
# Sets your Apple Developer Team ID and (optionally) a new bundle id everywhere it is used.
#   ./scripts/configure.sh <TEAM_ID> [new.bundle.id]
# Example: ./scripts/configure.sh AB12CD34EF com.keremdurmus.littlehorizon
# The widget becomes <bundle>.widget and the App Group group.<bundle>.
set -euo pipefail
cd "$(dirname "$0")/.."
TEAM="${1:-}"
NEW="${2:-}"
if [[ -z "$TEAM" ]]; then echo "usage: $0 <TEAM_ID> [new.bundle.id]"; exit 1; fi
if ! [[ "$TEAM" =~ ^[A-Z0-9]{10}$ ]]; then echo "Team ID is 10 letters/digits (developer.apple.com > Membership)"; exit 1; fi
PBX=LittleHorizon.xcodeproj/project.pbxproj

# team: drop any old value, then add one after every CODE_SIGN_STYLE line (app + widget, Debug + Release)
sed -i '' '/DEVELOPMENT_TEAM = /d' "$PBX"
sed -i '' "s/\(^[[:space:]]*\)CODE_SIGN_STYLE = Automatic;/\1CODE_SIGN_STYLE = Automatic;\\
\1DEVELOPMENT_TEAM = $TEAM;/" "$PBX"
echo "Team set to $TEAM ($(grep -c "DEVELOPMENT_TEAM = $TEAM" "$PBX") build configurations)"

if [[ -n "$NEW" ]]; then
  if ! [[ "$NEW" =~ ^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$ ]]; then echo "bundle id looks wrong: $NEW"; exit 1; fi
  OLD=$(grep -m1 -o 'PRODUCT_BUNDLE_IDENTIFIER = [^;.]*\.[^;]*;' "$PBX" | grep -v widget | sed -E 's/PRODUCT_BUNDLE_IDENTIFIER = (.*);/\1/')
  OLD=${OLD%.widget}
  for f in "$PBX" LittleHorizon/GameView.swift LittleHorizon/Info.plist LittleHorizon/LittleHorizon.entitlements \
           LittleHorizonWidget/LittleHorizonWidget.entitlements LittleHorizonWidget/LittleHorizonWidget.swift; do
    sed -i '' "s/$(printf '%s' "$OLD" | sed 's/\./\\./g')/$NEW/g" "$f"
  done
  echo "Bundle id: $OLD -> $NEW (widget $NEW.widget, App Group group.$NEW)"
fi
