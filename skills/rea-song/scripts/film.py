#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10,<3.15"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3", "playwright>=1.49,<2"]
# ///
"""Export a Studio director pass with binaural audio from the original stems."""
from pathlib import Path
import argparse
import base64
import json
import math
import shutil
import subprocess
import tempfile

import numpy as np
from scipy import signal
from playwright.sync_api import sync_playwright, Error as PlaywrightError

ASSETS = Path(__file__).resolve().parents[1] / 'assets' / 'studio'
RATE, PRE, POST, BLOCK = 44100, 44100, 4410, 12
LANGS = ('zh-Hans', 'zh-Hant', 'en', 'ja')
FFMPEG = ['ffmpeg', '-nostdin', '-v', 'error']


def size(value):
    try:
        w, h = (int(s) for s in value.lower().split('x'))
    except ValueError:
        raise argparse.ArgumentTypeError('Use WIDTHxHEIGHT, e.g. 1080x1920') from None
    if any(v % 2 or not 320 <= v <= 4096 for v in (w, h)):
        raise argparse.ArgumentTypeError('Both dimensions must be even and in 320–4096')
    return w, h


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def copy_for_language(data, lang):
    if not isinstance(data, dict):
        raise ValueError('Expected a text object')
    block = data.get(lang, data)
    if not isinstance(block, dict) or set(block) - {'title', 'subtitle', 'cover', 'captions', 'views'}:
        raise ValueError(f'Missing or malformed text for {lang}')
    if not all(isinstance(block.get(k, ''), str) for k in ('title', 'subtitle', 'cover')):
        raise ValueError('Titles must be text')
    end = 0.
    cues = block.get('captions', [])
    if not isinstance(cues, list):
        raise ValueError('Captions must be a list')
    for cue in cues:
        if (not isinstance(cue, list) or len(cue) != 3 or
                not all(type(x) in (float, int) and math.isfinite(x) for x in cue[:2]) or
                not end <= cue[0] < cue[1] or not isinstance(cue[2], str)):
            raise ValueError('Expected ordered, non-overlapping [start, end, text] captions')
        end = cue[1]
    views = block.get('views', [])
    if not isinstance(views, list):
        raise ValueError('Views must be a list')
    prev = -1
    for pair in views:
        if (not isinstance(pair, list) or len(pair) != 2 or type(pair[0]) not in (float, int) or
                not math.isfinite(pair[0]) or pair[0] < 0 or pair[0]-prev < .36 or pair[1] not in ('wave', 'stage')):
            raise ValueError('Use [seconds, "stage" or "wave"] at least 0.36 seconds apart')
        prev = pair[0]
    return block


def launch(pw):
    args = ['--mute-audio', '--enable-webgl', '--enable-gpu', '--enable-unsafe-swiftshader',
            '--disable-background-timer-throttling']
    try:
        return pw.chromium.launch(channel='chrome', headless=True, args=args)
    except PlaywrightError:
        return pw.chromium.launch(headless=True, args=args)


def stereo_audio(path, expected):
    raw = subprocess.check_output(FFMPEG + ['-protocol_whitelist', 'file,pipe', '-i', str(path.resolve()),
                                  '-map', '0:a:0', '-ac', '2', '-ar', str(RATE), '-f', 'f32le', '-'])
    stereo = np.frombuffer(raw, '<f4').reshape(-1, 2)
    if not np.isfinite(stereo).all() or abs(len(stereo)-expected) > RATE*.1:
        raise ValueError(f'Stem length or data mismatch: {path.name}')
    if len(stereo) < expected:
        return np.pad(stereo, ((0, expected-len(stereo)), (0, 0)))
    return stereo[:expected]


def mono_stem(path, expected, cymbals=()):
    stereo = stereo_audio(path, expected)
    # Studio presents an older split drum kit as one source. Sum the
    # time-aligned pair in stereo before the common phase / RMS correction.
    if cymbals:
        stereo = stereo.copy()
        for extra in cymbals:
            stereo += stereo_audio(extra, expected)
    # Same phase-safe point source and stereo power correction as Studio's pack_part.
    power = np.mean(stereo**2, dtype=np.float64)
    mono = (stereo[:, 0] + stereo[:, 1]) * .5
    if np.mean(mono**2, dtype=np.float64) < .25*power:
        mono = stereo[:, int(np.argmax(np.sum(stereo**2, axis=0)))].copy()
    if power < 1e-18:
        raise ValueError(f'Silent stem: {path.name}')
    mono *= np.sqrt(power / np.mean(mono**2, dtype=np.float64))
    return mono


def prepare_stems(scene, meta, start, length, folder):
    tracks = read(scene)['tracks']
    if [[t['name'].strip(), t.get('icon', 'layer')] for t in tracks] != meta['names']:
        raise ValueError('The source scene and player track order, names or icons do not match')
    stems = {}
    for i, t in enumerate(tracks):
        if not t.get('path'):
            raise ValueError('Use the source scene.json containing stem paths, not the player summary')
        path = scene.parent / t['path']
        cymbals = []
        if 'cymbalPans' in t and 'cymbals' not in t:
            raise ValueError('cymbalPans requires two cymbal files')
        if 'cymbals' in t:
            pair = t['cymbals']
            if (t.get('icon') != 'drums' or not isinstance(pair, list) or len(pair) != 2 or
                    not all(isinstance(item, str) and item.strip() for item in pair)):
                raise ValueError('Expected two drum cymbal paths')
            cymbals = [scene.parent / item for item in pair]
        audio = mono_stem(path, round(meta['duration'] * RATE), cymbals)
        # Save just the requested window. The preroll primes both the HRTF and the room.
        first = start - PRE
        lo, hi = max(0, first), min(len(audio), start + length + POST)
        if hi <= lo or not np.any(audio[lo:hi]):
            continue
        tmp = folder / f'{i}.f32'
        clip = np.memmap(tmp, mode='w+', shape=(PRE+length+POST,), dtype='<f4')
        clip[lo-first:hi-first] = audio[lo:hi]
        stems[i] = clip
        del audio
    if not stems:
        raise ValueError('No playing parts in this interval')
    return stems


def audio_pass(browser, stage, stems, meta, fps, count):
    # The uncompressed audio is sent only to an empty, isolated page. No
    # AudioContext runs in real time, and the user's device volume is untouched.
    page = browser.new_page(offline=True)
    graph = (ASSETS/'film-audio.js').read_text()
    latency = page.evaluate("""async rate=>{
      const ac=new OfflineAudioContext(2,4096,rate), b=ac.createBuffer(1,4096,rate);
      b.getChannelData(0)[0]=1;
      const src=ac.createBufferSource(), pan=ac.createPanner();
      src.buffer=b;pan.panningModel='HRTF';pan.positionZ.value=-1;
      src.connect(pan).connect(ac.destination);src.start(0);
      const y=(await ac.startRendering()).getChannelData(0);
      let k=0;for(let i=1;i<y.length;i++) if(Math.abs(y[i])>Math.abs(y[k])) k=i;
      if(Math.abs(y[k])<1e-5) throw Error('HRTF calibration failed');
      return k;
    }""", RATE)
    frames = round(count*RATE/fps)
    output = np.zeros((frames, 2), dtype='f')
    # Keep chunk starts aligned to video frames and whole seconds. Each chunk
    # includes the previous second, longer than the complete room response.
    for k in range(0, count, BLOCK*fps):
        stop = min(count, k+BLOCK*fps)
        a, b = round(k*RATE/fps), round(stop*RATE/fps)
        n = PRE + b-a + POST
        poses = stage.evaluate('([k,n])=>window.filmPoses(k,n)', [k-fps, math.ceil(n*fps/RATE)])
        page.evaluate(graph, dict(rate=RATE, fps=fps, length=n, frames=poses, sources=meta['sources']))
        for index, track in stems.items():
            buf = track[a:a+n]
            if not np.any(buf):
                continue
            page.evaluate('v=>window.addVoice(v)', dict(index=index, pcm=base64.b64encode(buf).decode()))
        channels = page.evaluate('()=>window.finishVoices()')
        for j, raw in enumerate(channels):
            y = np.frombuffer(base64.b64decode(raw), '<f4')
            if len(y) != n or not np.isfinite(y).all():
                raise ValueError('Invalid binaural output')
            output[a:b, j] = y[PRE+latency:PRE+latency+b-a]
    page.close()
    # One common gain over the whole excerpt. Keep stereo placement intact.
    for edge, seconds in [(output, .013), (output[::-1], .065)]:
        fade = min(round(seconds*RATE), len(output)//3)
        edge[:fade] *= np.sin(np.linspace(0, np.pi/2, fade))[:, None]**2
    rms = float(np.sqrt(np.mean(output**2, dtype=np.float64)))
    if rms < 1e-8:
        raise ValueError('Selected passage is silent')
    peak = 0.
    for a in range(0, len(output), RATE*5):
        part = output[max(a-128, 0):a+RATE*5+128]
        peak = max(peak, float(np.abs(signal.resample_poly(part, 4, 1, axis=0)).max()))
    gain = min(.82/peak, .126/rms)
    output *= gain
    info = dict(mode='HRTF', sample_rate=RATE, delay_frames=latency, active_stems=list(stems),
                peak_4x=peak*gain, rms=rms*gain, side_rms=float(np.std((output[:, 0]-output[:, 1])*.5)))
    return output, info


def encode_video(page, args, count, audio, target):
    cmd = FFMPEG + ['-f', 'image2pipe', '-framerate', str(args.fps), '-vcodec', 'mjpeg', '-i', 'pipe:0',
        '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', str(audio),
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-color_primaries', 'bt709', '-colorspace', 'bt709', '-color_trc', 'bt709',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-c:a', 'aac', '-b:a', '256k',
        '-ar', '48000', '-movflags', '+faststart', str(target)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        try:
            for i in range(count):
                jpg = page.evaluate('n=>window.filmFrame(n)', i)
                proc.stdin.write(base64.b64decode(jpg))
                if (i+1) % (args.fps*3) == 0:
                    print(f'{i+1}/{count}', flush=True)
            proc.stdin.close()
            if proc.wait():
                raise RuntimeError('Video encoder failed')
        finally:
            if proc.poll() is None:
                proc.kill()
    streams = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams',
                                                '-of', 'json', str(target)]))['streams']
    video, audio = streams
    if (video['codec_name'] != 'h264' or (video['width'], video['height']) != args.size or
            int(video['nb_frames']) != count or audio['codec_name'] != 'aac' or audio['channels'] != 2 or
            abs(float(video['duration'])-float(audio['duration'])) > .035):
        raise ValueError('Encoded stream verification failed')


def export(args, tmp):
    text = copy_for_language(read(args.text), args.lang) if args.text else {}
    w, h = args.size
    errors = []
    with sync_playwright() as pw:
        browser = launch(pw)
        page = browser.new_page(offline=True, viewport=dict(width=w, height=h), device_scale_factor=1)
        page.on('pageerror', lambda e: errors.append(str(e)[:200]))
        page.on('request', lambda r: errors.append('External request') if r.url.startswith(('http:', 'https:')) else None)
        # Avoid a redundant real-time decode of the player's compressed copy.
        page.add_init_script('window.__reaNativeSelfTest=true;')
        page.goto(args.player.resolve().as_uri(), timeout=90000)
        duration = page.evaluate('()=>window.reaFilm?.duration')
        if not duration:
            raise ValueError('Expected a Studio index.html with director support')
        seconds = duration-args.start if args.duration is None else args.duration
        if not math.isfinite(seconds) or seconds <= 0 or args.start+seconds > duration+1e-6:
            raise ValueError('Selected time range is outside the song')
        count = round(seconds*args.fps)
        if count < 1:
            raise ValueError('Selected clip is shorter than one frame')
        meta = page.evaluate((ASSETS/'film.js').read_text(), dict(width=w, height=h, lang=args.lang,
             start=args.start, fps=args.fps, count=count, view=args.view, text=text))
        print(f'{meta["title"]} · {count} frames · {w}×{h} · {args.lang}', flush=True)
        stems = prepare_stems(args.scene, meta, round(args.start*RATE), round(count*RATE/args.fps), tmp)
        audio, levels = audio_pass(browser, page, stems, meta, args.fps, count)
        stems.clear()
        raw = tmp/'audio.raw'
        audio.astype('<f4', copy=False).tofile(raw)
        print(f'HRTF · {len(levels["active_stems"])} sources · RMS {levels["rms"]:.5f}', flush=True)
        if args.cover:
            k = round(args.cover_time*args.fps)
            if not 0 <= k < count:
                raise ValueError('--cover-time is measured from the beginning of the exported clip')
            png = page.evaluate('n=>window.filmFrame(n,true)', k)
            (tmp/'cover.png').write_bytes(base64.b64decode(png))
        encode_video(page, args, count, raw, tmp/'video.mp4')
        browser.close()
    if errors:
        raise ValueError(errors[0])
    report = dict(title=meta['title'], subtitle=meta['subtitle'], lang=args.lang, size=args.size, view=args.view,
                  start=args.start, seconds=count/args.fps, fps=args.fps, frames=count, labels=meta['labels'],
                  shots=[s for s in meta['shots'] if s['end'] > args.start and s['start'] < args.start+count/args.fps],
                  views=text.get('views', []), audio=levels)
    (tmp/'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    for name, target in (('video.mp4', args.out), ('cover.png', args.cover), ('report.json', args.report)):
        if target:
            target.parent.mkdir(parents=True, exist_ok=True)
            with (tmp/name).open('rb') as src, target.open('xb') as dst:
                shutil.copyfileobj(src, dst)
    print(args.out.resolve())


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('player', type=Path, help='Studio index.html')
    p.add_argument('--scene', type=Path, required=True, help='Original source JSON with paths to all stems')
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--start', type=float, default=0)
    p.add_argument('--duration', type=float)
    p.add_argument('--fps', type=int, default=30)
    p.add_argument('--lang', choices=LANGS, default='zh-Hans')
    p.add_argument('--view', choices=('stage', 'wave'), default='stage')
    p.add_argument('--size', type=size, default='1080x1080')
    p.add_argument('--text', type=Path, help='Optional captions and title overrides')
    p.add_argument('--cover', type=Path, help='Optional PNG poster')
    p.add_argument('--cover-time', type=float, default=0, help='Seconds from clip start')
    p.add_argument('--report', type=Path)
    args = p.parse_args()
    if not all(shutil.which(tool) for tool in ('ffmpeg', 'ffprobe')):
        p.error('Install ffmpeg and ffprobe first')
    if not 1 <= args.fps <= 60 or not math.isfinite(args.start) or args.start < 0:
        p.error('Expected a nonnegative start and 1–60 fps')
    if not math.isfinite(args.cover_time) or args.cover_time < 0:
        p.error('Expected a nonnegative cover time')
    for path, ext in ((args.out, '.mp4'), (args.cover, '.png'), (args.report, '.json')):
        if path and (path.exists() or path.is_symlink() or path.suffix.lower() != ext):
            p.error(f'Choose a new {ext} file: {path}')
    args.out.parent.mkdir(parents=True, exist_ok=True)
    try:
        with tempfile.TemporaryDirectory(dir=args.out.parent, prefix='.film-') as folder:
            export(args, Path(folder))
    except (OSError, ValueError, KeyError, RuntimeError, PlaywrightError, subprocess.CalledProcessError) as exc:
        p.error(str(exc))


if __name__ == '__main__':
    main()
