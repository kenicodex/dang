#!/usr/bin/env bash
# Creates a local Release archive of the iOS app with the given build number.
# Usage: npm run archive:ios -- <build-number>
set -euo pipefail

BUILD_NUMBER="${1:-}"
if [[ -z "$BUILD_NUMBER" || ! "$BUILD_NUMBER" =~ ^[0-9]+$ ]]; then
  echo "Usage: npm run archive:ios -- <build-number>   (e.g. 18)" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ARCHIVE_PATH="$ROOT/build/dang-$BUILD_NUMBER.xcarchive"
mkdir -p "$ROOT/build"

echo "Archiving iOS build $BUILD_NUMBER to $ARCHIVE_PATH"
xcodebuild \
  -workspace "$ROOT/ios/dang.xcworkspace" \
  -scheme dang \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE_PATH" \
  CURRENT_PROJECT_VERSION="$BUILD_NUMBER" \
  archive

echo "Done. Open $ARCHIVE_PATH in Xcode Organizer to upload."
