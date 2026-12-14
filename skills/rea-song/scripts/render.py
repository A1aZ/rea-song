#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10,<3.15"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Build one local, portable listening scene. All processing is offline."""
from pathlib import Path
import argparse, base64, json, math, os, shutil, subprocess, tempfile
import numpy as np
from scipy import signal, ndimage

HOME = Path(__file__).resolve().parent.parent
ASSETS = HOME / "assets"
RATE = 44100
def decode(path):
    raw=subprocess.check_output(['ffmpeg','-nostdin','-loglevel','error','-protocol_whitelist','file,pipe','-i',str(path.resolve()),
        '-map','0:a:0','-ac','2','-ar',str(RATE),'-f','f32le','-'])
    x=np.frombuffer(raw,'<f4').reshape(-1,2)
    if len(x)<RATE or not np.isfinite(x).all(): raise ValueError(f'无效或过短的音频 {path.name}')
    return x
def rms(x):
    return float(np.sqrt(np.mean(np.square(x),dtype=np.float64)))
def measure(x):
    l,r=rms(x[:,0]),rms(x[:,1])
    return round((r-l)/(r+l+1e-10),4)
def point(stereo):
    # Bias towards the dominant channel. Hard-panned and out-of-phase
    # material would lose energy in a simple arithmetic downmix.
    pan=measure(stereo)
    w=.5+.44*np.tanh(pan*3.)
    y=stereo[:,0]*(1-w)+stereo[:,1]*w
    amp=rms(stereo)
    if rms(y)<amp*.46: y=stereo[:,int(pan>0)].copy()
    return (y*amp/max(1e-9,rms(y))).astype('f')
def split_mix(x):
    """Additive fallback for any style, including mono. Names describe textures."""
    # Process with overlap so memory does not scale with spectrogram length.
    n=len(x)
    layers=np.zeros((4,n,2),np.float32)
    step=RATE*18
    for pos in range(0,n,step):
        a=max(0,pos-RATE); b=min(n,pos+step+RATE)
        f,_,X=signal.stft(x[a:b].T,fs=RATE,nperseg=4096,noverlap=3072)
        mag=np.abs(X)
        together=mag.sum(axis=0)+1e-10
        pan=ndimage.gaussian_filter((mag[1]-mag[0])/together,(1.2,1.5))
        harm=ndimage.median_filter(together,(1,13))
        drum=ndimage.median_filter(together,(17,1))
        attack=drum**2/(drum**2+harm**2+1e-18)
        low=1/(1+(f[:,None]/180)**3)
        bright=1/(1+(1700/(1+f[:,None]))**2)
        left=1/(1+np.exp(7*pan))
        weights=np.stack([
            (.08+1.75*left**2+.52*bright)*(1-low)*(1-.78*attack),
            (.2+1.3*np.exp(-(pan/.31)**2))*(1-.9*low)*(1-.85*attack)*(1-.8*bright),
            (.85+1.1*(1-left))*low,
            (.04+(1-left)**2*.96+2.3*attack+.62*bright)*(1-.75*low)
        ]).astype('f')
        weights/=weights.sum(0)+1e-12
        count=min(n-pos,step)
        for j,w in enumerate(weights):
            y=signal.istft(X*w,fs=RATE,nperseg=4096,noverlap=3072)[1].T
            layers[j,pos:pos+count]=y[pos-a:pos-a+count]
    names=['左侧泛音','中部旋律','低频','节奏与高频']
    if np.max(np.abs(x[:,0]-x[:,1]))<1e-5: names[:2]=['泛音','中频']
    return [(dict(name=name,icon='layer'),s) for name,s in zip(names,layers)]
def encode(x,path):
    channels=1 if x.ndim==1 else 2
    peak=float(np.max(np.abs(x)))
    norm=max(1.,peak/.93)
    data=(x/norm).astype('<f4').tobytes()
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(RATE),'-ac',str(channels),
        '-i','pipe:0','-c:a','libmp3lame','-b:a','160k' if channels==1 else '256k',
        '-write_xing','1',str(path)],input=data,check=True)
    return norm
def b64(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')
def fingerprint(x):
    # Safari can keep the encoder priming delay even for MP3s with gapless data.
    # A short per-track waveform lets the player detect padding after decoding.
    if x.ndim==1: x=x[:,None]
    channel=int(np.argmax([rms(v) for v in x.T]))
    data=x[:,channel]
    start=int(np.clip(np.argmax(np.abs(data))-4096,0,len(data)-8192))
    samples=data[start:start+8192:8]
    samples=np.rint(samples*30000/max(1e-8,float(np.max(np.abs(samples))))).astype(int)
    return dict(start=start,channel=channel,samples=samples.tolist())

def waveform(x):
    end=len(x)//1200*1200
    y=np.sqrt((x[:end].reshape(1200,-1)**2).mean(1))
    return np.clip(np.round(255*(y/(np.percentile(y,99.5)+1e-10))**.72),0,255).astype(int).tolist()
ICONS = {'violin', 'viola', 'cello', 'clarinet', 'bass', 'drums', 'keys',
         'mic', 'trumpet', 'timpani', 'layer', 'nylon', 'acoustic', 'perc'}
# Audience view, in metres. x runs to the right, z towards the audience, y up.
RISERS = {
    'left': (-4.94, 1.04, .21), 'right': (4.9, 1.05, .21),
    'front': (0, 2.42, .112), 'back': (0, -4.46, 1.41),
    'rearRight': (4.35, -4.31, 1.10), 'rearLeft': (-4.39, -4.19, 1.08),
}
SEATING = {
    'mic': 'front', 'drums': 'back', 'nylon': 'left', 'acoustic': 'right',
    'perc': 'rearLeft', 'bass': 'right', 'violin': 'left',
    'cello': 'right', 'viola': 'rearLeft', 'clarinet': 'rearRight',
    'trumpet': 'rearRight', 'timpani': 'rearLeft', 'keys': 'left',
}
RADII = {'nylon':1.44, 'acoustic':1.44, 'perc':1.38, 'mic': 1.18, 'drums': 2.02, 'bass': 1.51, 'trumpet': 1.87, 'timpani': 1.67}

def number(value, low, high, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not low <= value <= high:
        raise ValueError(f'{name} 需要 {low} 到 {high} 之间的数值')
    return float(value)

def position(tracks):
    available = list(RISERS)
    choices = {}
    for role, slot in SEATING.items():
        for i, t in enumerate(tracks):
            if t['icon'] == role and slot in available:
                choices[i] = slot
                available.remove(slot)
    # Fill unassigned places from left to right by measured stereo balance.
    unassigned = sorted((i for i in range(len(tracks)) if i not in choices),
                        key=lambda i: tracks[i]['pan'])
    vacant = [s for s in ('left','right','rearLeft','rearRight','front','back') if s in available]
    choices.update(zip(unassigned, sorted(vacant[:len(unassigned)], key=lambda s: RISERS[s][0])))
    for i, t in enumerate(tracks):
        x, z, h = RISERS[choices[i]]
        t.setdefault('x', .5 + x / 18)
        t.setdefault('z', .36 + z / 24)
        t.setdefault('platform', h)
        for other in tracks[:i]:
            if math.hypot(18*(t['x']-other['x']),24*(t['z']-other['z'])) < t['radius']+other['radius']:
                raise ValueError(f"舞台重叠，请调整 x、z 或 radius：{t['name']} / {other['name']}")

def chapters(items, duration):
    result = []
    for row in items:
        if not isinstance(row, list) or len(row)!=2 or not isinstance(row[1],str) or not row[1].strip():
            raise ValueError('sections 应为 [秒数, "段落名称"] 的列表')
        at = number(row[0], 0, duration, '段落秒数')
        if at >= duration or (result and at <= result[-1][0]):
            raise ValueError('段落须按起点递增，且早于乐曲结束')
        result.append([at, row[1].strip()])
    return result

def stereo_width(s):
    side = rms((s[:,0]-s[:,1])*.5)
    return min(1., round(side / max(1e-9, rms(s)) * 1.4, 4))

def render_page(meta, audio, dest):
    def read(name):
        return (ASSETS / name).read_text(encoding='utf-8')
    def parts(*names):
        return '\n;\n'.join(read('live/'+name+'.js') for name in names)
    models = parts('three.bundle','band','acoustics','drums','orch','extra-models')
    runtime = (read('stage.js').replace('/*__AUDIO_ENGINE__*/', parts('audio'))
               .replace('/*__SCENE_CODE__*/', parts('shaders','wave','scene'))
               .replace('/*__COACH__*/', parts('coach')))
    page = read('stage.html').replace('/*__STYLE__*/',read('stage.css'))
    # Keep the player notice in the standalone page alongside the Three.js notice.
    license_text = (HOME/'LICENSE').read_text(encoding='utf-8')
    notice = '/*! REA-SONG player code only. Embedded audio is licensed separately.\n' + license_text + '*/\n'
    page = page.replace('/*__JS__*/', notice+models+'\n;\n'+runtime)
    for image in ['mobile', 'lake']:
        page = page.replace('__'+image.upper()+'__', b64(ASSETS/(image+'.webp')))
    page = page.replace('__AUDIO__','\n'.join(audio))
    # Insert titles and labels last. Never interpret metadata as HTML or javascript.
    data = json.dumps(meta, ensure_ascii=True, allow_nan=False, separators=(',',':'))
    dest.write_text(page.replace('__SCENE__',data.replace('<','\\u003c')), encoding='utf-8')

def build(args, work):
    scene = {}
    mix = decode(args.audio)
    n = len(mix)
    if rms(mix)<1e-7:
        raise ValueError('音频无声')
    if args.scene:
        scene = json.loads(args.scene.read_text(encoding='utf-8-sig'))
        sources = scene['tracks']
    else:
        layers = split_mix(mix)
        sources = [info for info, _ in layers]
        scene['description'] = '按频率、起音和左右声道差异估计的四层声音。相近音色可能重叠，舞台深度为模拟。'
    if not 2 <= len(sources) <= 6:
        raise ValueError('支持 2 至 6 组声源')
    meta = dict(title=args.title or args.audio.stem, subtitle=args.subtitle or scene.get('subtitle','3D Live'),
                duration=n/RATE, wave=waveform(mix), tracks=[], channels=['立体声混音'], extras=[],
                sections=chapters(scene.get('sections', []), n/RATE), prints=[],
                description=scene.get('description','Live 模拟舞台站位，声像参考估计左右分布。'))
    audio = []
    def pack(s):
        path = work/'audio.mp3'
        gain = encode(s,path)
        audio.append(b64(path))
        meta['prints'].append(fingerprint(s))
        path.unlink()
        return gain
    def aligned(path):
        s = decode(args.scene.parent/path)
        if abs(len(s)-n) > RATE*.1:
            raise ValueError('分轨必须从同一起点开始且时长一致 '+path)
        if len(s) < n:
            return np.pad(s,((0,n-len(s)),(0,0)))
        return s[:n]
    meta['originalGain'] = pack(mix)
    del mix
    for j, info in enumerate(sources):
        s = aligned(info['path']) if args.scene else layers[j][1]
        pan = measure(s)
        icon = info.get('icon','layer')
        if icon not in ICONS:
            raise ValueError(f'未知乐器 {icon}，通用声层请用 layer')
        name = str(info['name']).strip()
        if not name:
            raise ValueError('缺少声部名称')
        item = dict(name=name, icon=icon, pan=pan,
                    radius=number(info.get('radius',RADII.get(icon,1.70)),.9,2.1,'radius'),
                    referencePan=number(info.get('referencePan',pan),-1,1,'referencePan'),
                    referenceWidth=number(info.get('referenceWidth',stereo_width(s)),0,1,'referenceWidth'))
        if ('x' in info) != ('z' in info):
            raise ValueError('x 和 z 应同时指定')
        if 'x' in info:
            item['x'] = number(info['x'],.04,.96,'x')
            item['z'] = number(info['z'],.1,.9,'z')
        if 'platform' in info:
            item['platform'] = number(info['platform'],.08,2,'platform')
        if 'cymbalPans' in info and 'cymbals' not in info:
            raise ValueError('cymbalPans 需要两条独立的镲片文件')
        if 'cymbals' in info:
            pair = info['cymbals']
            if icon!='drums' or not isinstance(pair,list) or len(pair)!=2 or not all(isinstance(p,str) for p in pair):
                raise ValueError('鼓组可选 cymbals 需提供踩镲、落镲两个文件路径')
            meta['extras'].append(j)
            item['cymbals'] = True
        picture = ASSETS/(icon+'.webp')
        if picture.is_file():
            item['image'] = 'data:image/webp;base64,'+b64(picture)
        elif icon=='trumpet':
            item['image'] = 'data:image/svg+xml;base64,'+b64(ASSETS/'trumpet.svg')
        print(f"{name}  LR {pan:+.3f}  {20*math.log10(max(rms(s),1e-9)):.2f} dBFS")
        if icon=='bass':
            mono = point(s)
            low = signal.sosfiltfilt(signal.butter(2,128,fs=RATE,output='sos'),mono).astype('f')
            s = np.column_stack((low, mono-low))
            del mono, low
        item['correction'] = min(1.24, rms(s)/max(1e-9,rms(s.mean(axis=1))))
        item['gain'] = pack(s)
        meta['tracks'].append(item)
        meta['channels'].append(name)
        del s
    position(meta['tracks'])
    for j in meta['extras']:
        item = meta['tracks'][j]
        pans = sources[j].get('cymbalPans')
        if pans is not None and (not isinstance(pans, list) or len(pans) != 2):
            raise ValueError('cymbalPans 应为踩镲、落镲的两个左右声像值')
        parts, item['cymbalPans'] = [], []
        for k, path in enumerate(sources[j]['cymbals']):
            cymbal = aligned(path)
            pan = measure(cymbal) if pans is None else number(pans[k],-1,1,'cymbalPans')
            item['cymbalPans'].append(pan)
            parts.append(point(cymbal))
            del cymbal
        pair = np.column_stack(parts)
        del parts
        item['cymGain'] = pack(pair)
        meta['channels'].append(item['name']+' · 踩镲与落镲')
        del pair
    dest = work/'index.html'
    render_page(meta, audio, dest)
    report = {k:v for k,v in meta.items() if k not in ('tracks','wave','prints')}
    report['tracks'] = [{k:v for k,v in t.items() if k not in ('gain','image','correction','cymGain')}
                        for t in meta['tracks']]
    (work/'scene.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    if args.mac:
        subprocess.run(['bash',str(HOME/'scripts/native/build.sh'),str(dest),str(work/'REA-SONG.app')],check=True)
    print(f'{n/RATE:.2f}s | {dest.stat().st_size/1e6:.1f} MB | {args.out.resolve()}')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('audio',type=Path)
    p.add_argument('--out',required=True,type=Path)
    p.add_argument('--title')
    p.add_argument('--subtitle')
    p.add_argument('--scene',type=Path)
    p.add_argument('--mac',action='store_true')
    args=p.parse_args()
    if args.out.exists() or args.out.is_symlink(): p.error('请选择新的输出目录，已有文件不会被覆盖')
    if not shutil.which('ffmpeg'): p.error('需要 ffmpeg')
    args.out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.out.parent) as tmp:
        work=Path(tmp)/'song'
        work.mkdir()
        build(args,work)
        work.rename(args.out)
if __name__=='__main__': main()
