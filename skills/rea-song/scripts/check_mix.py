#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy==2.2.6"]
# ///
"""Null-test stereo WAV deliveries at unity gain, before any independent mastering.

This checks two sums only. It cannot establish the provenance of a performance,
detect instrument leakage inside a vocal stem, or measure intersample peaks.
"""
import argparse
from contextlib import ExitStack, contextmanager
from fractions import Fraction
import json
import math
from pathlib import Path
import subprocess
import sys

import numpy as np


BLOCK = 32768  # stereo frames
CODECS = {"pcm_s16le", "pcm_s24le", "pcm_s32le", "pcm_f32le", "pcm_f64le"}
WAV_INPUT = ["-v", "error", "-protocol_whitelist", "file,pipe", "-f", "wav"]


def probe(path):
    if not path.is_file():
        raise ValueError(f"找不到 WAV 文件 {path}")
    output = subprocess.check_output([
        "ffprobe", *WAV_INPUT, "-show_entries",
        "stream=codec_name,sample_rate,channels,duration_ts,time_base",
        "-of", "json", "-i", str(path.resolve()),
    ])
    streams = json.loads(output).get("streams", [])
    if len(streams) != 1 or streams[0].get("codec_name") not in CODECS:
        raise ValueError(f"{path.name} 需要 16/24/32 位 PCM 或 32/64 位浮点 WAV")
    stream = streams[0]
    rate = int(stream["sample_rate"])
    if stream["channels"] != 2 or rate <= 0:
        raise ValueError(f"{path.name} 需要有效的双声道音频")
    frames = None
    if "duration_ts" in stream:
        n = int(stream["duration_ts"]) * Fraction(stream["time_base"]) * rate
        if n.denominator == 1:
            frames = int(n)
    return {"file": path.name, "codec": stream["codec_name"], "rate": rate,
            "channels": 2, "declared_frames": frames}


@contextmanager
def reader(path):
    # Avoid resampling, channel conversion, gain adjustment and automatic padding.
    command = ["ffmpeg", "-nostdin", "-xerror", *WAV_INPUT, "-threads", "1",
               "-i", str(path.resolve()), "-map", "0:a:0", "-threads", "1",
               "-c:a", "pcm_f64le", "-f", "f64le", "pipe:1"]
    with subprocess.Popen(command, stdout=subprocess.PIPE) as proc:
        try:
            yield proc.stdout
            if proc.wait() != 0:
                raise ValueError(f"{path.name} 解码失败")
        finally:
            # A validation error may occur while other decoders are blocked on a full pipe.
            if proc.poll() is None:
                proc.kill()
                proc.wait()


def db(value):
    return round(20 * math.log10(value), 6) if value else "-inf"


def check(args, report):
    entries = [("mix", args.mix), ("instrumental", args.instrumental)]
    entries.extend(("vocal", path) for path in args.vocal)
    entries.extend(("stem", path) for path in args.stem)
    files = report["files"] = []
    rate, expected = args.rate, args.frames
    for role, path in entries:
        metadata = probe(path)
        files.append({"role": role, **metadata})
        rate = rate or metadata["rate"]
        if metadata["rate"] != rate:
            raise ValueError(f"{path.name} 采样率与预期 {rate} Hz 不符")
        declared = metadata["declared_frames"]
        if declared is not None:
            if expected is None:
                expected = declared
            if declared != expected:
                raise ValueError(f"{path.name} 有 {declared} 帧，预期 {expected} 帧")
    report.update(rate=rate, channels=2, rms_limit_dbfs=args.rms_db,
                  residual_peak_limit_dbfs=args.residual_peak_db)
    peaks = np.zeros(len(entries))
    residual_peak = np.zeros((2, 2))
    squared = np.zeros((2, 2))
    frames = 0
    with ExitStack() as stack:
        sources = [stack.enter_context(reader(path)) for _, path in entries]
        while True:
            # Keep just two residual buffers plus the current source block in memory.
            for i, ((role, path), source) in enumerate(zip(entries, sources)):
                raw = source.read(BLOCK * 16)
                if len(raw) % 16:
                    raise ValueError(f"{path.name} 出现不完整的立体声帧")
                samples = np.frombuffer(raw, "<f8").reshape(-1, 2)
                if i == 0:
                    count = len(samples)
                    residual = np.zeros((2, count, 2))
                if len(samples) != count:
                    raise ValueError(f"{path.name} 与全混解码后的帧数不同")
                if not count:
                    continue
                peak = float(np.abs(samples).max())
                if not math.isfinite(peak) or peak > 1.0:
                    raise ValueError(f"{path.name} 含非有限样本或样本峰值超过 0 dBFS ({peak})")
                peaks[i] = max(peaks[i], peak)
                if role == "mix":
                    residual[0] += samples
                elif role == "instrumental":
                    residual[0] -= samples
                    residual[1] += samples
                elif role == "vocal":
                    residual[0] -= samples
                else:
                    residual[1] -= samples
            if not count:
                break
            frames += count
            squared += np.einsum("ijk,ijk->ik", residual, residual)
            residual_peak = np.maximum(residual_peak, np.abs(residual).max(axis=1))

    if frames == 0 or (expected is not None and frames != expected):
        raise ValueError(f"实际解码 {frames} 帧，预期 {expected or '非空音频'}")
    report.update(frames=frames, seconds=frames / rate)
    for info, peak in zip(files, peaks):
        info.update(peak_dbfs=db(peak), frames=frames)
        if not peak:
            report["errors"].append(f"{info['file']} 全程静音")
    checks = report["checks"] = {}
    for i, name in enumerate(["mix_minus_instrumental_minus_vocals", "instrumental_minus_stems"]):
        rms = np.sqrt(squared[i] / frames)
        peak = residual_peak[i]
        passed = bool(rms.max() <= 10 ** (args.rms_db / 20) and
                      peak.max() <= 10 ** (args.residual_peak_db / 20))
        checks[name] = {"ok": passed, "rms_dbfs_LR": list(map(db, rms)),
                        "peak_dbfs_LR": list(map(db, peak))}
        if not passed:
            report["errors"].append(f"{name} 残差超过阈值")


def main():
    p = argparse.ArgumentParser(description="校验立体声 WAV 的单位增益求和。不能据此确认录音来源。")
    p.add_argument("--mix", type=Path, required=True, help="全混 WAV")
    p.add_argument("--instrumental", type=Path, required=True, help="纯伴奏 WAV")
    p.add_argument("--vocal", type=Path, required=True, nargs="+", action="extend", help="一条或多条人声")
    p.add_argument("--stem", type=Path, required=True, nargs="+", action="extend", help="全部器乐和音效分轨")
    p.add_argument("--rate", type=int, help="预期采样率，默认与全混一致")
    p.add_argument("--frames", type=int, help="预期每声道样本数，默认与全混一致")
    p.add_argument("--rms-db", type=float, default=-100, help="每声道残差 RMS 上限，默认 -100 dBFS")
    p.add_argument("--residual-peak-db", type=float, default=-80, help="残差样本峰值上限，默认 -80 dBFS")
    args = p.parse_args()
    if any(v is not None and v <= 0 for v in (args.rate, args.frames)):
        p.error("采样率和帧数应大于零")
    if not all(math.isfinite(v) and v < 0 for v in (args.rms_db, args.residual_peak_db)):
        p.error("阈值必须是有限负数")
    report = {"errors": [], "scope": "unity-gain stereo WAV sums only"}
    try:
        check(args, report)
    except (ValueError, OSError, subprocess.SubprocessError, KeyError, ZeroDivisionError) as exc:
        report["errors"].append(str(exc))
    report["ok"] = not report["errors"]
    print(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
