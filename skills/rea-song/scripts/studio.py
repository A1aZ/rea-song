"""Portable light stage with matching stereo, per-part HRTF and motion envelopes."""
import base64
from html import escape
import json
from pathlib import Path
import re
import subprocess
import tempfile
import numpy as np
from layout import position, number

RATE, FPS = 44100, 30
LANGUAGES = ('zh-Hans', 'zh-Hant', 'en', 'ja')


def js(data):
    return json.dumps(data, ensure_ascii=True, allow_nan=False, separators=(',', ':')).replace('<', r'\u003c')


def levels(audio):
    step = RATE // FPS
    starts = np.arange(0, len(audio), step)
    power = np.mean(audio*audio, axis=1, dtype=np.float64)
    blocks = np.add.reduceat(power, starts) / np.minimum(step, len(audio) - starts)
    db = 10*np.log10(np.maximum(blocks, 1e-16))
    active = db[db > -100]
    if not len(active):
        raise ValueError('Empty part. Remove silent stems before building a stage.')
    top = np.percentile(active, 99.6)
    gate = max(-100., top-32.)
    intensity = np.clip((db-gate)/(top-gate), 0, 1)**1.75
    attack, release = 1-np.exp(-1/(FPS*np.array([.020, .078])))
    out, current, quiet = [], 0., 0
    for x in intensity:
        current += (x-current)*(attack if x > current else release)
        quiet = quiet+1 if x < .002 else 0
        if quiet >= 9 or current < .009:
            current = 0.
        out.append(round(255*current))
    return out


def compress(audio, path, channels):
    opts = ['-b:a','192k'] if channels == 2 else ['-q:a','2']
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','f32le','-ar',str(RATE),
                    '-ac',str(channels),'-i','pipe:0','-codec:a','libmp3lame',*opts,
                    '-write_xing','1',str(path)], input=audio.astype('<f4',copy=False).tobytes(), check=True)
    return base64.b64encode(path.read_bytes()).decode('ascii')


def pack_part(s, path, track):
    power = np.mean(s**2, dtype=np.float64)
    mono = (s[:,0]+s[:,1])*.5
    if np.mean(mono**2,dtype=np.float64) < .25*power:
        mono = s[:,int(np.argmax(np.sum(s*s,axis=0)))].copy()
    rms = np.sqrt(np.mean(mono**2,dtype=np.float64))
    peak = float(np.max(np.abs(mono)))
    if peak <= 1e-9:
        raise ValueError('Silent track '+track['name'])
    gain = float(peak/.8*np.sqrt(power)/rms)
    mono *= .8/peak
    mask = np.abs(mono) > 0
    start = max(0, int(np.argmax(mask))-RATE//10)
    stop = min(len(mono), len(mono)-int(np.argmax(mask[::-1]))+RATE//10)
    mono = mono[start:stop]
    at = int(np.clip(np.argmax(abs(mono))-2048, 2048, len(mono)-6144))
    sig = np.rint(mono[at:at+4096:8]*10000).astype(int).tolist()
    return dict(icon=track['icon'],gain=gain,start=start,frames=len(mono),at=at,sig=sig,
                mp3=compress(mono,path,1))


def translations(source, field):
    value=source.get(field,{})
    if not isinstance(value,dict) or any(k not in LANGUAGES or not isinstance(v,str) for k,v in value.items()):
        raise ValueError(field+' must map language codes to text')
    return value


def publish(args,work,scene,sources,meta,mix,get_audio,home):
    tracks=meta['tracks']
    if not all(isinstance(meta.get(k),str) for k in ('title','subtitle','description')):
        raise ValueError('title, subtitle and description must be plain text')
    if not meta['sections']:
        meta['sections']=[[0,meta['title']]]
    meta.update(theme='studio',lang=args.lang,languages=list(LANGUAGES),fps=FPS,
                titles=translations(scene,'titles'),subtitles=translations(scene,'subtitles'))
    # A command-line override always names the initially selected edition.
    if args.title:
        meta['titles'][args.lang]=args.title
    if args.subtitle:
        meta['subtitles'][args.lang]=args.subtitle
    meta['labels']=scene.get('labels',{})
    if not isinstance(meta['labels'],dict):
        raise ValueError('labels must be a map')
    for key in meta['labels']:
        translations(meta['labels'],key)
    payload=dict(rate=RATE,frames=len(mix),tracks=[])
    with tempfile.TemporaryDirectory(dir=work) as folder:
        mp3=Path(folder)/'track.mp3'
        master=compress(mix,mp3,2)
        for i,(source,track) in enumerate(zip(sources,tracks)):
            s=get_audio(i)
            l,r=np.sqrt(np.mean(s*s,axis=0,dtype=np.float64))
            pan=round(float((r-l)/(r+l+1e-12)),4)
            role=source.get('role','vocal' if track['icon']=='mic' else 'instrument')
            if role not in ('vocal','instrument','effect'):
                raise ValueError('role must be vocal, instrument or effect')
            track.update(pan=pan,referencePan=number(source.get('referencePan',pan),-1,1,'referencePan'),
                         names=translations(source,'names'),role=role,values=levels(s))
            payload['tracks'].append(pack_part(s,mp3,track))
            meta['channels'].append(track['name'])
            del s
    position(tracks,meta['ensemble'])
    report={k:v for k,v in meta.items() if k not in ('wave','prints','tracks')}
    report['tracks']=[{k:v for k,v in t.items() if k!='values'} for t in tracks]
    (work/'scene.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    data={k:v for k,v in meta.items() if k not in ('wave','prints')}
    dest = write_page(home, work, data, master, payload)
    if args.mac:
        subprocess.run(['bash',str(home/'scripts/native/build.sh'),str(dest),str(work/'REA-SONG.app')],check=True)
    print(f"Studio · {len(tracks)} parts · {meta['duration']:.2f}s · {dest.stat().st_size/1e6:.1f} MB")


def write_page(home, work, data, master, payload):
    assets=home/'assets'
    studio=assets/'studio'
    def read(name):
        return (studio/name).read_text(encoding='utf-8')
    def bundle(*names):
        return '\n;\n'.join(read(n+'.js') for n in names)
    page=read('view.html')
    page=page.replace('<div id="levels"',read('mixer.html')+'<div id="levels"')
    page=page.replace('<button id="spatial"',read('tracker.html')+'<button id="spatial"')
    license_text=(home/'LICENSE').read_text(encoding='utf-8')
    blocks={
        'TITLE':escape(data['titles'].get(data['lang']) or data['title']),
        'SUBTITLE':escape(data['subtitles'].get(data['lang']) or data['subtitle']),
        'LANG':data['lang'],
        'STYLE':'\n'.join(read(n+'.css') for n in ['space','mixer','tracker','studio']),
        'MP3':master,'STEMS':js(payload),'LEVELS':js(data),
        'THREE':'/*! REA-SONG player code only. Music licensed separately.\n'+license_text+'*/\n'+
                (assets/'live/three.bundle.js').read_text(encoding='utf-8'),
        'DRAWING':bundle('locale','drawing'),
        'GEOMETRY':bundle('models','wind','perc','extra-models','terrace','director','space'),
        'SPATIAL':read('spatial.js'),
        'PLAYER':read('player.js').replace('__QUICK_SOLO__',read('quick-solo.js'))+
                 '\n;\n'+bundle('coach','bridge','mixer','studio','smoke')}
    # One substitution pass keeps even adversarial song names opaque.
    page=re.sub(r'__([A-Z0-9]+)__',lambda m:blocks[m[1]],page)
    dest=work/'index.html'
    dest.write_text(page,encoding='utf-8')
    return dest
