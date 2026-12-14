# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "numpy==2.4.3",
#   "torch==2.10.0",
#   "torchaudio==2.10.0",
#   "demucs==4.0.1",
# ]
# ///
"""Local four-part music separation using Meta's single HTDemucs checkpoint."""

import hashlib
import io
import json
import os
from fractions import Fraction
from pathlib import Path
import subprocess
import sys
import tempfile

import numpy as np
import torch
from demucs.apply import apply_model
from demucs.htdemucs import HTDemucs
from demucs.states import load_model

RATE = 44100
CHECKPOINT = "955717e8-8726e21a.th"
URL = "https://dl.fbaipublicfiles.com/demucs/hybrid_transformer/" + CHECKPOINT
SHA256 = "8726e21a993978c7ba086d3872e7608d7d5bfca646ca4aca459ffda844faa8b4"
PARTS = {
    "drums": ("鼓组", "drums"),
    "bass": ("贝斯", "bass"),
    "vocals": ("人声", "mic"),
    "other": ("其他伴奏", "layer"),
}
FFMPEG = ["ffmpeg", "-nostdin", "-loglevel", "error", "-xerror"]


def get_model():
    cache = Path(torch.hub.get_dir()) / "checkpoints" / CHECKPOINT
    if not cache.exists():
        if os.environ.get("UV_OFFLINE", "").lower() in {"1", "true", "yes"}:
            raise SystemExit(f"离线模式缺少模型 {cache}")
        cache.parent.mkdir(parents=True, exist_ok=True)
        print("首次下载 HTDemucs 模型（84 MB）", file=sys.stderr)
        torch.hub.download_url_to_file(URL, str(cache), hash_prefix=SHA256)
    data = cache.read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise SystemExit(f"HTDemucs 模型校验失败，请检查 {cache}")

    # Demucs v4 stores the model class, segment fraction and a NumPy scalar.
    # Keep torch's restricted loader enabled for the original, verified file.
    globals_ = [
        HTDemucs, Fraction, np.dtype, np.dtypes.Float64DType,
        (np._core.multiarray.scalar, "numpy.core.multiarray.scalar"),
    ]
    with torch.serialization.safe_globals(globals_):
        package = torch.load(io.BytesIO(data), map_location="cpu", weights_only=True)
    return load_model(package).eval()


def separate(audio):
    raw = subprocess.check_output(FFMPEG + [
        "-protocol_whitelist", "file,pipe", "-i", str(audio.resolve()),
        "-map", "0:a:0", "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-",
    ])
    frames = np.frombuffer(raw, dtype="<f4").reshape(-1, 2)
    if len(frames) < RATE or not np.isfinite(frames).all():
        raise SystemExit("输入音频无效或长度不足一秒")
    mix = torch.from_numpy(frames.T.copy())
    del frames, raw
    center = mix.mean(0)
    offset, scale = center.mean(), center.std()
    if scale < 1e-7:  # Opposite-polarity channels can cancel on downmix.
        scale = mix.std()
    if scale < 1e-7:
        raise SystemExit("输入音频无声")
    model = get_model()
    with torch.inference_mode():
        estimates = apply_model(model, ((mix - offset) / scale)[None],
                                shifts=0, split=True, overlap=0.25, progress=True)[0]
        estimates.mul_(scale)
        # Preserve the original stereo mix and gain when all stems are summed.
        estimates[model.sources.index("other")] += mix - estimates.sum(0)
        if not torch.isfinite(estimates).all():
            raise SystemExit("分轨数据异常")
    return dict(zip(model.sources, estimates.numpy(), strict=True))


def main(audio, destination):
    if destination.exists() or destination.is_symlink():
        raise SystemExit(f"请指定新的输出目录 {destination}")
    tracks = separate(audio)
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        folder = Path(tmp) / "stems"
        folder.mkdir()
        scene = {
            "description": "HTDemucs 估算了四组声部。伴奏可能包含多件乐器，声部之间可能有串音。Live 站位与深度为模拟，参考模式估算声像。",
            "tracks": [],
        }
        for key, (name, icon) in PARTS.items():
            filename = f"{key}.wav"
            # Float WAV avoids clipping and independent per-stem normalization.
            subprocess.run(FFMPEG + [
                "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0",
                "-c:a", "pcm_f32le", str(folder / filename),
            ], input=tracks[key].T.tobytes(), check=True)
            scene["tracks"].append(dict(path=filename, name=name, icon=icon))
        (folder / "scene.json").write_text(
            json.dumps(scene, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        folder.rename(destination)
    print(destination / "scene.json")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
