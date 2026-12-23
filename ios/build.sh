#!/bin/bash
# Builds an UNSIGNED iOS app + .ipa on macOS (no Xcode project needed). Output: build-ios/AlamTabreed.ipa
# Install it with Sideloadly / AltStore, which sign it with your Apple ID. Version numbers live in ios/Info.plist.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=build-ios; APP=$OUT/Payload/AlamTabreed.app
rm -rf "$OUT"; mkdir -p "$APP"
SDK=$(xcrun --sdk iphoneos --show-sdk-path)
xcrun --sdk iphoneos swiftc -sdk "$SDK" -target arm64-apple-ios15.0 -O -parse-as-library -module-name AlamTabreed ios/Sources/*.swift -o "$APP/AlamTabreed"
cp ios/Info.plist "$APP/Info.plist"
cp -R www "$APP/www"; rm -rf "$APP/www/ocr"   # OCR assets are Android only (13 MB)
cp ios/icons/*.png "$APP/"
plutil -lint "$APP/Info.plist"
(cd "$OUT" && zip -qry AlamTabreed.ipa Payload)
ls -l "$OUT/AlamTabreed.ipa"
