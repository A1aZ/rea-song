#!/usr/bin/env python3
# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Render one instrument from a local sample map and timed notes. No time stretching.

Each JSON requires duration (s), samples [{path, root, art, velocity}] and
notes [{at, length, note, art, velocity}]. MIDI pitches and velocities are
integers. Optional fields: max_shift (semitones, default 4), trim (seconds
from sample head), and gain_db on either samples or notes.
Performance controls include style, genre, family and per-note voice, phrase, link, release.
Set family=percussion for full recorded decays instead of melodic phrasing.
"""
import argparse
from collections import Counter
from fractions import Fraction
from functools import lru_cache
import json
import math
from pathlib import Path
import subprocess

import numpy as np
from scipy.io import wavfile
from performance import FAMILIES, STYLES, render_events
from scipy.signal import resample_poly

RATE = 44100
CEILING = 10 ** (-1 / 20)


def number(value, key, low, high, integer=False):
    if (type(value) not in (int, float) or (integer and type(value) is not int)
            or not low <= value <= high):
        kind = "整数" if integer else "数值"
        raise ValueError(f"{key} 需要 {low} 至 {high} 的{kind}")
    return value


def text(value, key):
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{key} 需要非空字符串")
    return value.strip()


def rows(score, section):
    entries = score.get(section)
    if not isinstance(entries, list) or not entries:
        raise ValueError(f"{section} 需要非空列表")
    for i, row in enumerate(entries):
        tag = f"{section}[{i}]"
        if not isinstance(row, dict):
            raise ValueError(f"{tag} 需要对象")
        art = text(row.get("art"), tag + ".art")
        velocity = number(row.get("velocity"), tag + ".velocity", 1, 127, True)
        gain = 10 ** (number(row.get("gain_db", 0), tag + ".gain_db", -120, 36) / 20)
        yield tag, row, art, velocity, gain


@lru_cache(maxsize=12)
def decode(path):
    source = ["-v", "error", "-protocol_whitelist", "file,pipe", "-i", str(path)]
    raw = subprocess.check_output(["ffprobe", "-select_streams", "a:0", "-show_entries",
                                   "stream=channels", "-of", "csv=p=0", *source])
    if raw.strip() not in (b"1", b"2"):
        raise ValueError(f"需要单声道或双声道采样 {path}")
    channels = int(raw)
    data = subprocess.check_output(["ffmpeg", "-nostdin", "-xerror", *source,
                                    "-map", "0:a:0", "-ar", str(RATE), "-f", "f32le", "-"])
    audio = np.frombuffer(data, "<f4").reshape(-1, channels)
    if not len(audio) or not np.isfinite(audio).all():
        raise ValueError(f"空白或无效采样 {path}")
    # Keep stereo intact. Mono broadcasts equally into both output channels.
    return audio


@lru_cache(maxsize=24)
def pitched(path, trim, shift):
    audio = decode(path)[trim:]
    if len(audio) < 8:
        raise ValueError(f"采样过短或 trim 越界 {path}")
    if not shift:
        return audio
    ratio = Fraction(2 ** (-shift / 12)).limit_denominator(2048)
    return resample_poly(audio, ratio.numerator, ratio.denominator,
                         axis=0, window=("kaiser", 9.0))


def render(source, output, style=None, report=None):
    score = json.loads(source.read_text(encoding="utf-8-sig"))
    if not isinstance(score, dict):
        raise ValueError("乐谱需要 JSON 对象")
    if output.suffix.lower() != ".wav" or output == source:
        raise ValueError("输出需为独立的 .wav 文件")
    duration = number(score.get("duration"), "duration", 8 / RATE, (2**32 - 1024) / (8 * RATE))
    frames = round(duration * RATE)
    limit = number(score.get("max_shift", 4), "max_shift", 0, 12, True)
    style = style if style is not None else text(score.get("style","auto"),"style")
    family = text(score.get("family","generic"),"family")
    genre = score.get("genre","")
    if family not in FAMILIES or not isinstance(genre,str):
        raise ValueError(f"family 应取 {FAMILIES} 之一，genre 应为字符串")
    if report is not None:
        report = Path(report)
        if report.exists() or report.is_symlink() or report.resolve() in (output.resolve(),source.resolve()):
            raise ValueError("报告需为新文件")
    bank = {}
    for tag, row, art, vel, gain in rows(score, "samples"):
        root = number(row.get("root"), tag + ".root", 0, 127, True)
        trim = number(row.get("trim", 0), tag + ".trim", 0, 86400)
        rel = Path(text(row.get("path"), tag + ".path"))
        path = (source.parent / rel).resolve()
        if rel.is_absolute() or not path.is_file():
            raise ValueError(f"{tag}.path 需要相对 JSON 的本地文件 {rel}")
        if path == output or (output.exists() and output.samefile(path)):
            raise ValueError(f"输出不能覆盖采样 {path}")
        layer = bank.setdefault(art, {}).setdefault(root, {}).setdefault(vel, [])
        layer.append((path, round(trim * RATE), gain))

    events = []
    for tag, row, art, vel, gain in rows(score, "notes"):
        note = number(row.get("note"), tag + ".note", 0, 127, True)
        at = number(row.get("at"), tag + ".at", 0, duration)
        length = number(row.get("length"), tag + ".length", 8 / RATE, duration)
        start, end = round(at * RATE), round((at + length) * RATE)
        if end > frames or end - start < 8:
            raise ValueError(f"{tag} 超出乐曲时长或过短")
        if art not in bank:
            raise ValueError(f"{tag} 没有奏法映射 {art}")
        root = min(bank[art], key=lambda k: (abs(k - note), k))
        if abs(note - root) > limit:
            raise ValueError(f"{tag} 音高 {note} 与最近 {art} 采样 {root} 相差超过 {limit} 半音")
        layer = min(bank[art][root], key=lambda k: (abs(k - vel), k))
        e = dict(at=at,length=length,note=note,art=art,root=root,layer=layer,
                 gain=gain*math.sqrt(vel/127))
        for key in ("voice", "phrase", "link", "release"):
            if key in row:
                e[key] = row[key]
        if 'release' in row:
            number(row['release'],tag+'.release',0,60)
        events.append(e)

    uses = Counter()
    def load_take(event):
        art,root,layer = (event[k] for k in ('art','root','layer'))
        key = art,root,layer
        pool = bank[art][root][layer]
        path,trim,adjustment = pool[uses[key] % len(pool)]
        uses[key] += 1
        raw = pitched(path,trim,event['note']-root)
        return raw*adjustment, path.relative_to(source.parent) if path.is_relative_to(source.parent) else path.name

    mix, details = render_events(events,load_take,frames,style=style,family=family,genre=genre)
    short = details['counts']['short']
    peak = float(np.max(np.abs(mix)))
    if not math.isfinite(peak) or not peak:
        raise ValueError("演奏结果无效或静音，请核对采样及 trim")
    scale = min(1.0, CEILING / peak)
    mix *= scale
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("xb") as stream:
        wavfile.write(stream, RATE, mix)
    details.update(frames=frames, rate=RATE, scale=float(scale))
    if report is not None:
        report.parent.mkdir(parents=True,exist_ok=True)
        with report.open('x',encoding='utf-8') as f:
            json.dump(details,f,ensure_ascii=False,indent=2)
    print(f"{output} · {details['style']} · {frames} 帧 · {len(events)} 个音符 · 采样提前结束 {short} 次 · "
          f"整体增益 {20 * math.log10(scale):.2f} dB · 采样峰值 {20 * math.log10(peak * scale):.2f} dBFS")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("instrument", type=Path, help="单件乐器乐谱 JSON")
    parser.add_argument("output", type=Path, help="44.1 kHz 双声道浮点 WAV")
    parser.add_argument("--style",choices=["auto",*STYLES],help="覆盖 JSON 风格预设")
    parser.add_argument("--report",type=Path,help="另存逐音起声、连断与采样记录 JSON")
    args = parser.parse_args()
    try:
        if args.output.is_symlink() or args.output.exists():
            parser.error("请使用新的输出文件名")
        render(args.instrument.resolve(), args.output.resolve(),args.style,args.report)
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        parser.error(str(exc))
