#!/bin/bash
# Build: needs java. Downloads apktool + uber-apk-signer from GitHub on first run.
# Usage: ./build.sh [keystore alias storepass keypass]  (no args = debug key)
set -e
cd "$(dirname "$0")"; mkdir -p tools
[ -f tools/apktool.jar ] || curl -sL -o tools/apktool.jar https://github.com/iBotPeaches/Apktool/releases/download/v2.10.0/apktool_2.10.0.jar
[ -f tools/uas.jar ] || curl -sL -o tools/uas.jar https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar
rm -rf android/assets out; cp -r www android/assets
java -jar tools/apktool.jar b -o out-unsigned.apk android
if [ -n "$1" ]; then java -jar tools/uas.jar -a out-unsigned.apk -o out --ks "$1" --ksAlias "$2" --ksPass "$3" --ksKeyPass "$4"
else java -jar tools/uas.jar -a out-unsigned.apk -o out; fi
rm -rf android/assets out-unsigned.apk
