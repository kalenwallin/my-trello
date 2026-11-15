#!/bin/zsh
# Builds a modded copy of the Mac App Store Trello app. The original in /Applications is never touched.
# Re-run after Trello updates to rebuild from the new version.
#   usage: ./patch-trello.sh [output.app]
set -euo pipefail

SRC="/Applications/Trello.app"
HERE="${0:A:h}"
OUT="${1:-$HOME/Applications/Trello Modded.app}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

mkdir -p "${OUT:h}"
rm -rf "$OUT"
cp -R "$SRC" "$OUT"
chmod -R u+w "$OUT"
rm -rf "$OUT/Contents/_MASReceipt"

# 1. Add the loader to app.asar and make it the entry point.
(cd "$WORK" && npx --yes @electron/asar extract "$OUT/Contents/Resources/app.asar" "$WORK/app")
cp "$HERE/mods-loader.js" "$WORK/app/mods-loader.js"
node -e '
  const fs = require("fs"), f = process.argv[1];
  const p = JSON.parse(fs.readFileSync(f, "utf8"));
  p.main = "mods-loader.js";
  fs.writeFileSync(f, JSON.stringify(p, null, 2));
' "$WORK/app/package.json"
(cd "$WORK" && npx --yes @electron/asar pack "$WORK/app" "$OUT/Contents/Resources/app.asar")

# 2. The asar changed, so turn off Electron's embedded integrity check.
(cd "$WORK" && npx --yes @electron/fuses write --app "$OUT" EnableEmbeddedAsarIntegrityValidation=off)

# 3. New identity so macOS treats it as a separate app.
/usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier com.atlassian.trello.modded" "$OUT/Contents/Info.plist"
# Display name only: CFBundleName must stay "Trello" or Electron cannot find its helper apps.
/usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string Trello Modded" "$OUT/Contents/Info.plist" 2>/dev/null \
  || /usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName Trello Modded" "$OUT/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Delete :ElectronAsarIntegrity" "$OUT/Contents/Info.plist" 2>/dev/null || true

# 4. Ad-hoc re-sign without the App Store sandbox entitlements.
codesign --force --deep --sign - "$OUT"
codesign --verify --deep "$OUT"

# 5. Point the app's mods folder at this repo's mods/ so edits here apply on reload.
MODS="$HOME/Library/Application Support/Trello Modded/mods"
mkdir -p "${MODS:h}"
if [[ -e "$MODS" && ! -L "$MODS" ]]; then
  echo "Leaving existing $MODS in place (not a symlink)."
else
  ln -sfn "$HERE/mods" "$MODS"
fi
# 6. Register with LaunchServices/Spotlight so launchers (Raycast, Spotlight) find it.
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$OUT"
mdimport "$OUT"
echo "Built: $OUT"
echo "Mods:  $HERE/mods/style.css and script.js"
