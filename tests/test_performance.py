"""Offline regression tests. No private sample or audio device is used."""
import sys
from pathlib import Path
import tempfile
import unittest
import json

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'skills/rea-song/scripts'))
import perform
from performance import RATE, STYLES, render_events, resolve_style


def note(at, pitch=60, length=.16, **options):
    return dict(at=at, note=pitch, length=length, art='short', velocity=88, **options)


def sample(e):
    leading = np.zeros(round(RATE*e.get('silence', .022)))
    tone = .13*np.cos(np.arange(round(.48*RATE))*2*np.pi*261.625/RATE)
    return np.concatenate([leading,tone]), 'recording'


def play(events, **settings):
    return render_events(events,sample,2*RATE,**settings)


class TestPerformance(unittest.TestCase):
    def test_presets_and_determinism(self):
        events=[note(.1),note(.285),note(.475,62)]
        waves=[]
        for style in STYLES:
            a, report=play(events,style=style)
            self.assertEqual(report['style'],style)
            self.assertEqual(report['counts']['joined'],1)
            self.assertEqual(report['counts']['repeated'],1)
            self.assertEqual(report['events'][0]['score_frame'],4410)
            self.assertTrue(np.array_equal(a,play(events,style=style)[0]))
            waves.append(a.tobytes())
        self.assertEqual(len(set(waves)),5)
        self.assertEqual(resolve_style('auto','strings'),'symphonic')
        self.assertEqual(resolve_style('auto','generic'),'pop')
        self.assertEqual(resolve_style('auto','strings','Hip-Hop'),'rap')
        self.assertEqual(resolve_style('auto','generic','爵士'),'jazz')
        self.assertEqual(resolve_style('rock','strings','rap'),'rock')

    def test_attack_and_connected_notes(self):
        y,r=play([note(.1,silence=.19),note(.286,silence=.046),note(.47,62)])
        for e in r['events']:
            self.assertLessEqual(abs(e['attack_frame']-e['score_frame']),round(.006*RATE))
        # No 5 ms block is digital silence at either repeated or moving notes.
        windows=np.array_split(y[6000:23000],80)
        self.assertTrue(all(np.max(abs(w))>1e-5 for w in windows))

    def test_rest_and_phrase_boundary(self):
        for e in (note(.12,phrase='A'),note(.12,link=False)):
            following=note(.34,phrase='B') if 'phrase' in e else note(.34)
            _,r=play([e,following])
            self.assertIsNone(r['events'][0]['link_to'])
        y,r=play([note(.1,link=True), note(.96)])
        self.assertFalse(np.any(y[int(RATE*.5):int(RATE*.8)]))
        self.assertIsNone(r['events'][0]['link_to'])

    def test_chords_overlap_and_named_lines(self):
        _,r=play([note(.1),note(.1,67),note(.3,62)])
        self.assertEqual(r['ambiguous_notes'],2)
        self.assertFalse(any(e['link_to'] is not None for e in r['events']))
        _,r=play([note(.1,length=.66),note(.25,68),note(.44,70)])
        self.assertEqual(r['ambiguous_notes'],3)
        _,r=play([note(.28,69,voice='top'),note(.10,60,voice='low'),
                  note(.10,67,voice='top'),note(.28,62,voice='low')])
        self.assertEqual([e['link_to'] for e in r['events']],[3,0,None,None])

    def test_percussion_releases_do_not_follow_the_melody(self):
        y,r=play([note(.1,length=.02),note(.13,length=.02)],family='percussion')
        self.assertTrue(np.any(y[round(RATE*.4):]))
        self.assertFalse(any(e['link_to'] is not None for e in r['events']))
        y,_=play([note(.1,length=.02,release=.025)],family='percussion')
        self.assertFalse(np.any(y[round(RATE*.15):]))

    def test_insufficient_and_silent_material(self):
        _,r=play([note(.2,length=.65),note(.86)])
        self.assertEqual(r['counts']['short'],1)
        self.assertEqual(r['counts']['tail_shortfall'],1)
        with self.assertRaises(ValueError):
            render_events([note(.1)],lambda _: (np.zeros(3000),'silent'),RATE)
        for settings in ({'family':'unknown'},{'style':'unknown'}):
            with self.assertRaises(ValueError):
                play([note(.1)],**settings)
        with self.assertRaises(ValueError):
            play([note(.1,link='yes')])

    def test_existing_json_layer_round_robin_and_exclusive_writes(self):
        with tempfile.TemporaryDirectory() as temp:
            folder=Path(temp)
            files=['take1.wav','take2.wav']
            for name in files:
                wavfile.write(folder/name,RATE,sample({})[0].astype('f'))
            score=dict(duration=1, samples=[dict(path=f,art='short',velocity=85,root=60) for f in files],
                       notes=[note(.10),note(.28),note(.46)])
            src=folder/'score.json'; out=folder/'render.wav'; log=folder/'hits.json'
            src.write_text(json.dumps(score))
            perform.render(src,out,report=log)
            report=json.loads(log.read_text())
            self.assertEqual([e['sample'] for e in report['events']],files+files[:1])
            rate,a=wavfile.read(out)
            self.assertEqual((rate,*a.shape),(RATE,RATE,2))
            self.assertEqual(a.dtype,np.dtype('float32'))
            self.assertLessEqual(float(np.max(abs(a))),perform.CEILING+1e-6)
            with self.assertRaises(FileExistsError):
                perform.render(src,out)
            with self.assertRaises(ValueError):
                perform.render(src,folder/files[0])

if __name__=='__main__':
    unittest.main()
