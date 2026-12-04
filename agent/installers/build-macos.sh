#!/bin/sh
# Builds "AUZslab Agent.app" and a .dmg on macOS. Usage: installers/build-macos.sh <binary> [out-dir]
# Optional signing: set MAC_SIGN_ID ("Developer ID Application: ...") and, to notarize, APPLE_ID, APPLE_TEAM_ID, APPLE_APP_PASSWORD.
set -e
BIN=${1:?path to the auzslab-agent binary}; OUT=${2:-target/macos}
V=$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1)
APP="$OUT/AUZslab Agent.app"; rm -rf "$OUT"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
install -m 0755 "$BIN" "$APP/Contents/MacOS/auzslab-agent"
cat > "$APP/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>AUZslab Agent</string>
<key>CFBundleIdentifier</key><string>in.auzslab.agent</string>
<key>CFBundleExecutable</key><string>auzslab-agent</string>
<key>CFBundleVersion</key><string>$V</string><key>CFBundleShortVersionString</key><string>$V</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>LSUIElement</key><true/>
<key>LSMinimumSystemVersion</key><string>11.0</string>
</dict></plist>
P
if [ -n "$MAC_SIGN_ID" ]; then codesign --force --options runtime --timestamp --sign "$MAC_SIGN_ID" "$APP"; fi
ln -s /Applications "$OUT/Applications"
hdiutil create -volname "AUZslab Agent" -srcfolder "$OUT" -ov -format UDZO "$OUT/AUZslab-Agent-$V.dmg" >/dev/null
if [ -n "$MAC_SIGN_ID" ] && [ -n "$APPLE_ID" ]; then
  codesign --force --timestamp --sign "$MAC_SIGN_ID" "$OUT/AUZslab-Agent-$V.dmg"
  xcrun notarytool submit "$OUT/AUZslab-Agent-$V.dmg" --apple-id "$APPLE_ID" --team-id "$APPLE_TEAM_ID" --password "$APPLE_APP_PASSWORD" --wait
  xcrun stapler staple "$OUT/AUZslab-Agent-$V.dmg"
fi
echo "$OUT/AUZslab-Agent-$V.dmg"
