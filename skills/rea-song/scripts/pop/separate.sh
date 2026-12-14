#!/bin/bash
# Run in uv's isolated, per-user script environment. No project or global installs.
set -euo pipefail
if [[ $# -ne 2 ]]; then
  echo 'Usage: bash separate.sh input_audio output_dir' >&2
  exit 2
fi
[[ -f "$1" && -r "$1" ]] || { echo "无法读取音频 $1" >&2; exit 1; }
[[ ! -e "$2" && ! -L "$2" ]] || { echo "请指定新的输出目录 $2" >&2; exit 1; }
for tool in uv ffmpeg; do
  command -v "$tool" >/dev/null || { echo "需要 $tool" >&2; exit 1; }
done
here="$(cd "$(dirname "$0")" && pwd)"
exec uv run --quiet --python 3.12 --script "$here/separate.py" "$1" "$2"
