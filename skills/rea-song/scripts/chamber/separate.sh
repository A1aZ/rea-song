#!/usr/bin/env bash
set -euo pipefail
if [[ $# -ne 2 ]]; then
  printf 'Usage: bash %s input_audio new_output_dir\n' "$0" >&2
  exit 2
fi
for tool in uv ffmpeg curl; do
  command -v "$tool" >/dev/null || { echo "Missing required executable: $tool" >&2; exit 1; }
done
here="$(cd "$(dirname "$0")" && pwd)"
# Keep all environments and dependency caches outside the skill.
exec uv run --no-project --python 3.12 --with 'torch==2.15.0' --with 'numpy==2.5.5' \
  --with 'soundfile==0.14.0' python -B "$here/separate.py" "$1" "$2"
