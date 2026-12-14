#!/bin/bash
# Usage: bash scripts/make.sh <input> <new-output-dir> <chamber|pop|layers|scene> [render.py options]
set -euo pipefail
if [ "$#" -lt 3 ]; then
  echo "Usage: $0 <input> <new-output-dir> <chamber|pop|layers|scene> [--scene FILE] [--title T] [--subtitle S] [--theme studio|lake] [--lang zh-Hans|zh-Hant|en|ja] [--mac]" >&2
  exit 64
fi
audio="$1"; dest="$2"; profile="$3"
shift 3
here="$(cd "$(dirname "$0")" && pwd)"
for command in uv ffmpeg; do
  command -v "$command" >/dev/null || { echo "需要 $command" >&2; exit 69; }
done
[[ -f "$audio" && ! -e "$dest" && ! -L "$dest" ]] || { echo '请检查输入文件并选用新目录' >&2; exit 1; }
for option in "$@"; do
  if [[ "$option" == --mac ]]; then
    xcrun --find swiftc >/dev/null || exit 1
  fi
done
tmp="$(mktemp -d "${TMPDIR:-/tmp}/rea-song.XXXXXXXX")"
trap 'rm -rf "$tmp"' EXIT
args=()
case "$profile" in
  pop|chamber)
    bash "$here/$profile/separate.sh" "$audio" "$tmp/tracks"
    args+=(--scene "$tmp/tracks/scene.json")
    ;;
  scene)
    [[ "${1:-}" == --scene && -f "${2:-}" ]] || { echo 'scene 模式需要紧接 --scene 文件路径' >&2; exit 64; }
    ;;
  layers) ;;
  *) echo '可选模式为 chamber, pop, layers, scene' >&2; exit 64 ;;
esac
uv run --quiet --no-project --python 3.12 --script "$here/render.py" "$audio" --out "$dest" "${args[@]}" "$@"
if [[ -d "$dest/REA-SONG.app" ]]; then
  "$dest/REA-SONG.app/Contents/MacOS/REA-SONG" --self-test
fi
