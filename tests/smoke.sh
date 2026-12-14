#!/usr/bin/env bash
# All audio is generated in a temporary directory. No model download for the default run.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
kit="$root/skills/rea-song"
work="$(mktemp -d "${TMPDIR:-/tmp}/rea-song-test.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT
cd "$kit"
for hz in 330 440; do
  ffmpeg -v error -f lavfi -i "sine=f=$hz:d=4:r=44100" -ac 2 "$work/$hz.wav"
done
ffmpeg -v error -i "$work/330.wav" -i "$work/440.wav" \
  -filter_complex 'amix=inputs=2:normalize=0' -ac 2 "$work/mix.wav"
cat > "$work/scene.json" <<'JSON'
{"sections":[[0,"A"],[2,"B"]],"tracks":[
  {"name":"Left","icon":"nylon","path":"330.wav"},
  {"name":"Right","icon":"acoustic","path":"440.wav"}]}
JSON
bash scripts/make.sh "$work/mix.wav" "$work/scene" scene --scene "$work/scene.json" --title "Test" "$@"
bash scripts/make.sh "$work/mix.wav" "$work/layers" layers
if [[ "${REA_TEST_MODELS:-0}" == 1 ]]; then
  for kind in pop chamber; do
    bash scripts/make.sh "$work/mix.wav" "$work/$kind" "$kind"
  done
fi
uv run --quiet --no-project --python 3.12 python - "$work" <<'PY'
import json, os, sys
from pathlib import Path
root = Path(sys.argv[1])
license_text = Path("LICENSE").read_text(encoding="utf-8")
modes = ["scene", "layers"]
if os.getenv("REA_TEST_MODELS") == "1":
    modes += ["pop", "chamber"]
for mode in modes:
    output = root / mode
    scene = json.loads((output / "scene.json").read_text())
    page = (output / "index.html").read_text()
    assert abs(scene["duration"] - 4) < 1 / 44100
    assert len(scene["tracks"]) == (2 if mode == "scene" else 4)
    assert license_text in page and "Copyright © 2010-2023 three.js authors" in page
    bundle = output / "REA-SONG.app"
    if bundle.is_dir():
        assert (bundle / "Contents/Resources/LICENSE").read_text(encoding="utf-8") == license_text
    assert "window.reaSmoke" in page and ("function createAcoustics" in page or "function makeSpatial" in page)
    assert all(k not in page for k in ["__SCENE__", "__AUDIO__", "__MP3__", "__STEMS__", "__LEVELS__", "/*__JS__*/", str(root)])
    if mode == "scene":
        assert scene["sections"] == [[0, "A"], [2, "B"]]
        assert [t["icon"] for t in scene["tracks"]] == ["nylon", "acoustic"]
    print(mode + " passed")
PY
