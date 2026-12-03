#!/bin/bash
# Builds a Release archive and exports it for the App Store.
#   ./scripts/archive.sh            -> build/export/LittleHorizon.ipa (upload with Transporter or Xcode Organizer)
#   ./scripts/archive.sh upload     -> uploads straight to App Store Connect (Xcode must be signed in to your account)
#   add --bump to raise the build number first (every upload needs a new one)
set -euo pipefail
cd "$(dirname "$0")/.."
MODE=export
for a in "$@"; do
  case "$a" in
    upload) MODE=upload ;;
    --bump)
      CUR=$(grep -m1 -o 'CURRENT_PROJECT_VERSION = [0-9]*' LittleHorizon.xcodeproj/project.pbxproj | grep -o '[0-9]*$')
      NEXT=$((CUR + 1))
      sed -i '' "s/CURRENT_PROJECT_VERSION = [0-9]*;/CURRENT_PROJECT_VERSION = $NEXT;/g" LittleHorizon.xcodeproj/project.pbxproj
      echo "Build number $CUR -> $NEXT" ;;
  esac
done
if ! grep -q "DEVELOPMENT_TEAM = " LittleHorizon.xcodeproj/project.pbxproj; then
  echo "No team yet: run ./scripts/configure.sh <TEAM_ID> first"; exit 1
fi
rm -rf build/LittleHorizon.xcarchive build/export
xcodebuild -project LittleHorizon.xcodeproj -scheme LittleHorizon -configuration Release \
  -destination 'generic/platform=iOS' -archivePath build/LittleHorizon.xcarchive \
  -allowProvisioningUpdates archive
OPTS=ExportOptions.plist
if [[ "$MODE" == upload ]]; then
  sed 's#<string>export</string>#<string>upload</string>#' ExportOptions.plist > build/ExportOptions-upload.plist
  OPTS=build/ExportOptions-upload.plist
fi
xcodebuild -exportArchive -archivePath build/LittleHorizon.xcarchive -exportPath build/export \
  -exportOptionsPlist "$OPTS" -allowProvisioningUpdates
[[ "$MODE" == upload ]] && echo "Uploaded. It shows up in App Store Connect > TestFlight in 5-30 minutes." || echo "IPA: build/export/"
