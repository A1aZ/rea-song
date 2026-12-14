#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy==2.2.6"]
# ///
"""Make an A then B audition reel with the same start and loudness in each pair."""
import argparse
import math
from pathlib import Path
import re
import subprocess
import tempfile
import numpy as np

RATE = 44100
PCM = ['-f', 'f32le', '-ar', str(RATE), '-ac', '2']
FF = ['ffmpeg', '-nostdin', '-hide_banner', '-nostats']

def segment(source, at, length):
    frame_count = round(length*RATE)
    data = subprocess.check_output(FF + [
        '-loglevel', 'error', '-protocol_whitelist', 'file,pipe', '-ss', str(at),
        '-i', str(source.resolve()), '-t', str(length), '-map', '0:a:0', *PCM, 'pipe:1'])
    x = np.frombuffer(data, dtype='<f4').reshape(-1, 2)[:frame_count].copy()
    if len(x) != frame_count or not np.isfinite(x).all():
        raise ValueError(f'{source.name} 在 {at:g} 秒没有足够的有效音频')
    for y, n in [(x,441), (x[::-1],2646)]:
        y[:n] *= np.linspace(0,1,n)[:,None]
    return x

def loudness(x):
    result = subprocess.run(FF + [*PCM, '-i', 'pipe:0', '-af', 'ebur128=peak=true',
                                  '-f', 'null', '-'], input=x.astype('<f4').tobytes(),
                            capture_output=True, check=True)
    levels = re.findall(rb'I:\s+(-?\d+\.?\d*) LUFS',result.stderr)
    if not levels or float(levels[-1])<=-69:
        raise ValueError('选段无有效响度，请选两版均有声音的片段')
    return float(levels[-1])

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('before',type=Path)
    parser.add_argument('after',type=Path)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--at',nargs='+',type=float,required=True)
    parser.add_argument('--length',type=float,default=5.)
    args = parser.parse_args()
    if not 1<=args.length<=60 or not all(math.isfinite(s) and s>=0 for s in args.at):
        parser.error('每段长度为 1 至 60 秒，起点为非负秒数')
    if args.out.suffix.lower()!='.wav' or args.out.exists() or args.out.is_symlink():
        parser.error('请选择未使用的 WAV 文件名')
    args.out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.out.parent) as temp:
        path = Path(temp)/'audition.f32'
        with path.open('wb') as dst:
            for at in args.at:
                pair = [segment(src,at,args.length) for src in (args.before,args.after)]
                for x in pair:
                    x *= 10**((-17-loudness(x))/20)
                # Keep the pair matched if one side needs additional headroom.
                scale = min(1., .87/max(np.max(np.abs(x)) for x in pair))
                for label, x in zip('AB', pair):
                    x *= scale
                    print(f'{at:g}s {label} {loudness(x):.1f} LUFS')
                    dst.write(x.astype('<f4').tobytes())
        subprocess.run(FF + ['-v','error','-n',*PCM,'-i',str(path),
                             '-c:a','pcm_s24le',str(args.out.resolve())],check=True)

if __name__ == '__main__':
    main()
