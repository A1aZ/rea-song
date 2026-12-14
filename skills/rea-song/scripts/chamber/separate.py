"""Render four additive stereo parts from local chamber music."""
import io
import json
import os
import subprocess
import sys
import tempfile
from contextlib import ExitStack
from pathlib import Path

import numpy as np
import soundfile as sf
import torch

from weights import verified_weights
from x_umx import XUMX

SR, WINDOW, HOP = 44100, 4096, 1024
STEP, CONTEXT = 960 * HOP, 48 * HOP
PARTS = {
    "violin": ("小提琴", ["Violin"]),
    "viola": ("中提琴", ["Viola"]),
    "clarinet": ("木管", ["Clarinet", "Flute", "Oboe", "Bassoon"]),
    "cello": ("低弦", ["Cello", "Bass"]),
}


def load(family):
    # The original checkpoint includes a NumPy int64 and PyTorch version.
    safe_types = [torch.torch_version.TorchVersion, np.dtype, type(np.dtype(np.int64)),
                  (np._core.multiarray.scalar, "numpy.core.multiarray.scalar")]
    with torch.serialization.safe_globals(safe_types):
        ckpt = torch.load(io.BytesIO(verified_weights(family)),
                          map_location="cpu", weights_only=True)
    model = XUMX(**ckpt["model_args"])
    model.load_state_dict(ckpt["state_dict"])
    return model.eval()


@torch.inference_mode()
def render(block, models):
    """Use the same mask on both channels to retain the original stereo cues."""
    audio = torch.from_numpy(block.copy().T)
    window = torch.hann_window(WINDOW)
    spec = torch.stft(audio, WINDOW, HOP, window=window, return_complex=True)
    mag = spec.abs().mean(0).T[:, None, None, :]
    raw = {}
    for model in models:
        masks = model.forward_masker(mag.clone())[:, :, 0, 0, :].transpose(1, 2)
        raw.update(zip(model.sources, masks))
    grouped = {key: sum(raw[name] for name in names) for key, (_, names) in PARTS.items()}
    # Share zero-mask bins equally. All four masks sum to unity in every bin.
    denom = sum(grouped.values()) + len(grouped) * 1e-7
    for key, mask in grouped.items():
        gain = (mask + 1e-7) / denom
        result = torch.istft(spec * gain, WINDOW, HOP, window=window, length=len(block))
        yield key, result.T.numpy()


def split(source, dest):
    # The output directory is published only after all four files are complete.
    pcm = dest / "decoded.f32"
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-protocol_whitelist", "file,pipe",
                    "-i", str(source), "-map", "0:a:0", "-ar", str(SR), "-ac", "2",
                    "-f", "f32le", str(pcm)], check=True)
    if pcm.stat().st_size <= WINDOW * 8:
        raise ValueError("Audio must be longer than 4096 frames at 44.1 kHz")
    mix = np.memmap(pcm, dtype="<f4", mode="r").reshape(-1, 2)
    models = [load("strings"), load("woodwinds")]
    tracks = [{"path": key + ".wav", "name": title, "icon": key}
              for key, (title, _) in PARTS.items()]
    print(f"Separating {len(mix)/SR:.1f}s locally on CPU…", flush=True)
    with ExitStack() as stack:
        sinks = {key: stack.enter_context(sf.SoundFile(dest / (key + ".wav"),
                 mode="w", samplerate=SR, channels=2, subtype="FLOAT")) for key in PARTS}
        for pos in range(0, len(mix), STEP):
            end = min(pos + STEP, len(mix))
            # Overlapping context keeps bidirectional masks stable at boundaries.
            lo, hi = max(0, pos - CONTEXT), min(end + CONTEXT, len(mix))
            for key, part in render(mix[lo:hi], models):
                sinks[key].write(part[pos-lo:end-lo])
            print(f"{end / len(mix):.0%}", flush=True)
    del mix
    pcm.unlink()
    scene = {"description": "由 SynthSOD 模型估算四组声部，可能有串音。乐器分组与舞台位置仅供试听。",
             "subtitle": "室内乐", "tracks": tracks}
    (dest / "scene.json").write_text(json.dumps(scene, ensure_ascii=False, indent=2)
                                     + "\n", encoding="utf-8")


def main(source, target):
    if not source.is_file():
        raise SystemExit(f"Local audio file not found: {source}")
    if target.is_symlink() or (target.exists() and
                               (not target.is_dir() or any(target.iterdir()))):
        raise SystemExit(f"Use a new or empty output directory: {target}")
    torch.set_num_threads(min(4, os.cpu_count() or 1))
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent, prefix=".chamber-") as tmp:
        split(source.resolve(), Path(tmp))
        Path(tmp).rename(target)
    print(target / "scene.json")


if __name__ == "__main__":
    main(*(Path(arg).expanduser() for arg in sys.argv[1:]))
