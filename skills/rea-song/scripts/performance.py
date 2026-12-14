"""B2 timing and dynamics for recorded takes, independent of sample format.

The loader is called once per note in stable time order. Return (wave, name),
wave at 44.1 kHz after pitch and mic processing, before note envelopes.
No time stretching, synthesized sustain, tempo change or sample looping.
"""
from collections import defaultdict, Counter
from dataclasses import dataclass, asdict
import math
import numpy as np
from scipy.ndimage import uniform_filter1d

RATE = 44100
FAMILIES = ('generic', 'strings', 'woodwinds', 'brass', 'bass', 'keys', 'plucked', 'percussion')


@dataclass(frozen=True)
class Style:
    max_gap_ms: float
    overlap_ms: float
    repeat_ratio: float
    phrase_db: float
    tail_ms: float
    beat_offset_ms: float


STYLES = {
    'symphonic': Style(105, 48, .79, 1.35, 144, 7),
    'pop':       Style(75, 37, .73, .88, 103, 5),
    'rock':      Style(61, 29, .65, 1.05, 90, 3),
    'jazz':      Style(88, 43, .69, 1.48, 123, 9),
    'rap':       Style(51, 32, .64, .75, 85, 3),
}


def resolve_style(style, family, genre=''):
    if family not in FAMILIES:
        raise ValueError(f"Unknown family {family}. Expected {FAMILIES}")
    if style != 'auto':
        if style not in STYLES:
            raise ValueError("style must be auto, symphonic, pop, rock, jazz or rap")
        return style
    normalized = genre.lower().replace('-', '').replace(' ', '')
    for candidate, hints in (
        ('rap', ('rap', 'hiphop', '说唱', '嘻哈')),
        ('jazz', ('jazz', 'swing', '爵士')),
        ('rock', ('rock', 'metal', '摇滚')),
        ('symphonic', ('orchestra', 'classical', 'symphony', 'symphonic', '交响', '古典')),
        ('pop', ('pop', '流行')),
    ):
        if any(t in normalized for t in hints):
            return candidate
    return 'symphonic' if family in ('strings', 'woodwinds', 'brass') else 'pop'


def _pair_notes(events, preset, family):
    # Ambiguous polyphony in a lane is never tied. A chord ending with a
    # short top note must not lead into a different, still-sounding part.
    lanes = defaultdict(list)
    for i,e in enumerate(events):
        if type(e.get('voice', 0)) not in (str, int) or type(e.get('phrase', 0)) not in (str, int):
            raise ValueError('voice and phrase must be strings or integers')
        if 'link' in e and type(e['link']) is not bool:
            raise ValueError('link must be a boolean')
        lanes[e.get('voice', 0)].append(i)
    links, ambiguous = {}, set()
    for lane in lanes.values():
        until = -1.
        for k,i in enumerate(lane):
            e = events[i]
            if k and (e['at'] < until - .018 or e['at'] - events[lane[k-1]]['at'] <= .008):
                ambiguous.update((lane[k-1], i))
            until = max(until, e['at']+e['length'])
        for i,j in zip(lane, lane[1:]):
            a,b = events[i],events[j]
            if (i in ambiguous or j in ambiguous or family=='percussion'
                    or a.get('link') is False or a.get('phrase') != b.get('phrase')):
                continue
            delta = b['at'] - a['at']
            gap = delta-a['length']
            cap = min(.15,delta*.45) if a.get('link') else min(preset.max_gap_ms/1000,delta*.30)
            if gap <= cap and abs(a['note']-b['note']) <= 12:
                links[i] = j
    return links, ambiguous


def _rise(wave, duration, drum):
    """First RMS crossing at -10 dB of attack power, measured after transposition."""
    stop = min(len(wave), round(RATE * (.12 if drum else min(.40, duration+.14))))
    region = wave[:stop].astype('float64',copy=False)
    power = np.mean(region*region,axis=1)
    smoothed = uniform_filter1d(power, min(stop,44 if drum else 221),mode='constant')
    if smoothed.max() <= 1e-18:
        # Some long, untrimmed banks have several hundred ms of leading silence.
        raw = np.max(np.abs(wave),axis=1)
        if raw.max() <= 1e-9:
            raise ValueError('Silent sample')
        start = int(np.argmax(raw >= raw.max()*.01))
        return start
    return int(np.argmax(smoothed >= smoothed.max()*.10))


def _ramp(n):
    return np.sin(np.linspace(0,np.pi/2,n))**2


def render_events(events, loader, frames, *, style='auto', family='generic', genre=''):
    """Render one desk. Note timestamps are absolute, lengths and releases in seconds.

    Events carry at, length, note and optional voice, phrase, link, gain,
    target_rms, release. The original input order breaks simultaneous ties.
    Per-note gain is linear; velocity mapping belongs to the caller.
    """
    chosen = resolve_style(style,family,genre)
    preset = STYLES[chosen]
    drum = family=='percussion'
    ordered = sorted(enumerate(events),key=lambda pair:pair[1]['at'])
    rows = [e for _,e in ordered]
    links, ambiguous = _pair_notes(rows,preset,family)
    prev = {j:i for i,j in links.items()}
    pressure = {}
    for i in links:
        if i in prev:
            continue
        phrase = [i]
        while phrase[-1] in links:
            phrase.append(links[phrase[-1]])
        for k,j in enumerate(phrase):
            phase = k/(len(phrase)-1)
            strength = .52*math.sin(math.pi*phase)+.25-.69*phase
            if k and rows[j]['note']==rows[phrase[k-1]]['note']:
                strength += -.43 if k%2 else .12
            pressure[j] = strength*preset.phrase_db

    mix = np.zeros((frames,2),'f')
    pending, log = {}, [None]*len(rows)
    counts = Counter()
    # One pending take per melodic line. Long songs do not cache an audio
    # buffer for every event. The next measured attack determines the tail.
    def finish(i, data, next_hit=None):
        wave,name,lead,hit = data
        e = rows[i]
        nominal = round(e['at']*RATE)
        begin = nominal-lead
        length = round(e['length']*RATE)
        end = length
        repeat = False
        link = i in links
        if link:
            j = links[i]
            repeat = e['note']==rows[j]['note']
            edge = next_hit-nominal
            family_scale = {'bass':.65,'plucked':.67,'woodwinds':.89,'brass':.95}.get(family,1.)
            over = preset.overlap_ms*.001*family_scale*(preset.repeat_ratio if repeat else 1.)
            cross = max(4, min(round(over*RATE),int(edge*.42)))
            # A repeated attack should be audible without a gate-to-zero.
            fall = min(round(cross*(1.60 if repeat else 1.08)),max(4,int(.49*edge)))
            end = max(8, edge+cross)
            release = cross+fall
            counts['repeated' if repeat else 'joined'] += 1
        elif drum:
            # The hit owns its entire natural decay, independent of the next
            # drum. An optional release bounds it for intentional chokes.
            end = len(wave)-lead if 'release' not in e else length+round(e['release']*RATE)
            release = min(round(.045*RATE),max(4,end//6))
        else:
            tail = e.get('release',min(preset.tail_ms*.001,.031+e['length']*.28))
            if i in rests:
                tail = min(tail,max(0.,.56*rests[i]))
            end = length+round(tail*RATE)
            release = round(min(end*.56, (tail+.014)*RATE))
        total = min(len(wave), max(8,lead+end), frames-begin)
        if total < 4:
            raise ValueError(f"Event {ordered[i][0]} has no playable samples")
        short = len(wave)<length+lead
        counts['short'] += int(short)
        y = wave[:total].astype('float32',copy=True)
        attack = min(total//3,12 if drum else max(8,min(180,lead or 44)))
        release = min(total//2,max(2,release))
        y[:attack] *= _ramp(attack)[:,None]
        y[-release:] *= _ramp(release)[::-1,None]
        if not drum and length>RATE*.24:
            shape = np.interp(np.arange(total),[0,.35*total,.74*total,total],
                              [-.66,.31,.09,-.55])*preset.phrase_db
            y *= (10**(shape/20))[:,None]
        amp = e.get('gain',1.)*10**(pressure.get(i,0.)/20)
        if 'target_rms' in e:
            body = y[lead:min(total,lead+length)]
            ref = max(float(np.sqrt(np.mean(body**2,dtype='float64'))),float(np.max(abs(y)))*.066,1e-8)
            amp *= e['target_rms']/ref
        y *= amp
        mix[begin:begin+total] += y
        log[i] = dict(index=ordered[i][0],sample=str(name),note=e['note'],score_frame=nominal,
                      start=begin,attack_frame=hit,end=begin+total,release_frames=release,
                      link_to=ordered[links[i]][0] if link else None,repeat=repeat,
                      ambiguous=i in ambiguous,short=short,gain=float(amp))
        if link and begin+total < next_hit:
            counts['tail_shortfall'] += 1

    rests = {}
    following = {}
    for i in reversed(range(len(rows))):
        e = rows[i]
        v = e.get('voice',0)
        if v in following and following[v]>=e['at']+e['length']:
            rests[i] = following[v]-e['at']-e['length']
        following[v] = e['at']
    for i,e in enumerate(rows):
        wave,name = loader(e)
        wave = np.asarray(wave)
        if wave.ndim==1:
            wave = wave[:,None]
        if (wave.ndim!=2 or wave.shape[1] not in (1,2) or len(wave)<8
                or not np.isfinite(wave).all()):
            raise ValueError(f"Invalid audio for {name}")
        onset = _rise(wave,e['length'],drum)
        at = round(e['at']*RATE)
        latency = round(RATE*(.001 if drum else preset.beat_offset_ms*.001))
        lead = min(at,max(0,onset-latency),round(RATE*(.009 if drum else .085)))
        trim = max(0,onset-lead-latency)
        hit = at+onset-trim-lead
        if i in prev:
            finish(prev[i],pending.pop(prev[i]),hit)
        data = (wave[trim:],name,lead,hit)
        if i in links:
            pending[i] = data
        else:
            finish(i,data)
    if not np.isfinite(mix).all():
        raise ValueError('Non-finite render')
    return mix,dict(engine='B2',style=chosen,family=family,preset=asdict(preset),
                    ambiguous_notes=len(ambiguous),counts=dict(counts),events=log)
