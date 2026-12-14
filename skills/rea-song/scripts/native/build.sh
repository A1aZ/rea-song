#!/bin/bash
# Build a local, ad-hoc signed macOS bundle for the host architecture.
set -euo pipefail

if [[ $# -ne 2 || ! -f "$1" || "$2" != *.app ]]; then
  echo "Usage: $0 input-page.html output.app" >&2
  exit 64
fi
src="$(cd "$(dirname "$0")" && pwd -P)"
page="$1"
dest="$2"
[[ "$dest" = /* ]] || dest="$PWD/$dest"
if [[ -e "$dest" || -L "$dest" ]]; then
  echo "Refusing to replace existing path: $dest" >&2
  exit 73
fi

# Build beside the destination and publish only after all checks have passed.
parent="$(dirname "$dest")"
mkdir -p "$parent"
stage="$(mktemp -d "$parent/.rea-build.XXXXXXXX")"
trap 'rm -rf "$stage"' EXIT
bundle="$stage/REA-SONG.app"
contents="$bundle/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources"
cp "$page" "$contents/Resources/index.html"
cp "$src/../../LICENSE" "$contents/Resources/LICENSE"
cp "$src/Info.plist" "$contents/Info.plist"
for locale in zh-Hans zh-Hant en ja; do
  resources="$contents/Resources/$locale.lproj"
  mkdir -p "$resources"
  for table in Localizable InfoPlist; do
    cp "$src/$locale.lproj/$table.strings" "$resources/"
    plutil -lint -s "$resources/$table.strings"
  done
done
if [[ -f "$src/AppIcon.icns" ]]; then
  cp "$src/AppIcon.icns" "$contents/Resources/AppIcon.icns"
  plutil -insert CFBundleIconFile -string AppIcon.icns "$contents/Info.plist"
fi
plutil -lint "$contents/Info.plist"
xcrun --sdk macosx swiftc -O -target "$(uname -m)-apple-macosx14.0" \
  -framework AppKit -framework WebKit -framework CoreMotion \
  "$src/main.swift" -o "$contents/MacOS/REA-SONG"
codesign --force --sign - --timestamp=none "$bundle"
codesign --verify --strict --verbose=2 "$bundle"
# On macOS -h prevents following a link to a directory, -n disables replacement.
if [[ -e "$dest" || -L "$dest" ]]; then exit 73; fi
mv -hn "$bundle" "$dest"
[[ ! -e "$bundle" ]]
printf '%s\n' "$dest"
