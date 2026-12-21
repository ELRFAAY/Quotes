#!/bin/bash
# Build the APK from android/src (Java) + www (web app). No apktool, no Gradle.
# Needs: java, aapt, dalvik-exchange, android-sdk-platform-23, zip  (apt: aapt dalvik-exchange android-sdk-platform-23 zip zipalign)
# Usage: ./build.sh [keystore alias storepass keypass]  (no args = debug key, same as every release so far)
set -e
cd "$(dirname "$0")"; mkdir -p tools
J=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
[ -f tools/uas.jar ] || curl -sL -o tools/uas.jar https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar
rm -rf build out; mkdir -p build/cls
javac -source 8 -target 8 -Xlint:-options -cp "$J" -d build/cls $(find android/src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/cls
cp -r www build/assets
aapt package -f -M android/AndroidManifest.xml -S android/res -A build/assets -I "$J" -F build/unsigned.apk
(cd build && zip -q unsigned.apk classes.dex)
for L in ara eng; do unzip -l build/unsigned.apk | grep -q "assets/ocr/$L.traineddata$" || { echo "OCR language file $L.traineddata missing in the APK (aapt unpacks .gz); see www/ocr/ocr.js"; exit 1; }; done
if [ -n "$1" ]; then java -jar tools/uas.jar -a build/unsigned.apk -o out --ks "$1" --ksAlias "$2" --ksPass "$3" --ksKeyPass "$4"
else java -jar tools/uas.jar -a build/unsigned.apk -o out; fi
rm -rf build
