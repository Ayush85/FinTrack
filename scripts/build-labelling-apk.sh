#!/usr/bin/env bash
# Builds the labelling test APK: the release app, signed with the public React Native debug
# key, installed as a separate app ("FinTrack Labels", com.infoharness.fintrack.labelling) with
# "Export SMS for labelling" in Settings. Never upload it to Play.
#
# Usage (from the repo root, after npm ci): scripts/build-labelling-apk.sh [architectures]
# Default architectures: arm64-v8a,armeabi-v7a. Output: FinTrack-labelling.apk
set -euo pipefail
cd "$(dirname "$0")/.."
ARCHS="${1:-arm64-v8a,armeabi-v7a}"
FILES="src/buildFlags.ts android/app/build.gradle android/app/src/main/res/values/strings.xml"

restore() { git checkout -- $FILES; }
trap restore EXIT

perl -pi -e 's/LABELLING_BUILD = false/LABELLING_BUILD = true/' src/buildFlags.ts
perl -pi -e 's/applicationId "com\.infoharness\.fintrack"/applicationId "com.infoharness.fintrack.labelling"/' android/app/build.gradle
perl -pi -e 's#<string name="app_name">FinTrack</string>#<string name="app_name">FinTrack Labels</string>#' android/app/src/main/res/values/strings.xml
grep -q "LABELLING_BUILD = true" src/buildFlags.ts

(
  cd android
  MYAPP_UPLOAD_STORE_FILE=debug.keystore \
  MYAPP_UPLOAD_STORE_PASSWORD=android \
  MYAPP_UPLOAD_KEY_ALIAS=androiddebugkey \
  MYAPP_UPLOAD_KEY_PASSWORD=android \
    ./gradlew assembleRelease -PreactNativeArchitectures="$ARCHS" --no-daemon
)
cp android/app/build/outputs/apk/release/app-release.apk FinTrack-labelling.apk
echo "Built FinTrack-labelling.apk"
