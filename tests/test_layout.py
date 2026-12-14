"""Run with python3 tests/test_layout.py.

Set REA_TEST_PACK=1 to build players with ffmpeg and uv. Set both
REA_TEST_PACK=1 and REA_TEST_BROWSER=1 to open each build in the browser tests.
"""
import base64
import itertools
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / 'skills' / 'rea-song' / 'scripts'
sys.path.insert(0, str(SCRIPTS))
from layout import ICONS, position, prepare

DUO = ['nylon', 'acoustic']
BAND = 'mic nylon acoustic drums clarinet perc'.split()
MIXED = 'mic nylon violin1 flute layer drums bass'.split()
ORCHESTRA = 'violin1 violin2 viola cello contrabass flute oboe clarinet bassoon horn trumpet trombone timpani triangle crash bassdrum snare'.split()
FULL = sorted(ICONS) + ['layer', 'mic']


def inputs(icons):
    return [dict(name=f'{icon} {i}', icon=icon) for i, icon in enumerate(icons)]


def layout(sources):
    tracks, ensemble = prepare(sources)
    position(tracks, ensemble)
    return tracks


def xyz(t):
    return 18*(t['x']-.5), 24*(t['z']-.36), t['platform']


class TestLayout(unittest.TestCase):
    def check_stands(self, tracks, gap=0):
        for t in tracks:
            self.assertTrue(.9 <= t['radius'] <= 2.1)
            self.assertTrue(.08 <= t['platform'] <= 2)
        for a, b in itertools.combinations(tracks, 2):
            d = math.dist(xyz(a)[:2], xyz(b)[:2])
            self.assertGreaterEqual(d + 1e-8, a['radius'] + b['radius'] + gap)

    def test_classic(self):
        for icons in (DUO, BAND, ['layer']*6, ['violin', 'viola', 'cello', 'clarinet']):
            self.assertIs(prepare(inputs(icons))[1], False)
        left, right = layout(inputs(DUO))
        self.assertAlmostEqual(xyz(left)[0], -4.94)
        self.assertAlmostEqual(xyz(right)[0], 4.90)
        band = layout(inputs(BAND))
        self.assertAlmostEqual(xyz(band[0])[1], 2.42)
        self.assertAlmostEqual(xyz(band[3])[1], -4.46)
        self.assertEqual([t['radius'] for t in band], [1.18, 1.44, 1.44, 2.02, 1.70, 1.38])
        self.check_stands(band)

    def test_all_sizes(self):
        self.assertEqual(len(FULL), 30)
        for n in range(2, 31):
            with self.subTest(n=n):
                sources = inputs(FULL[:n])
                tracks = layout(sources)
                self.assertEqual([t['name'] for t in tracks], [s['name'] for s in sources])
                self.assertEqual(tracks, layout(sources[::-1])[::-1])
                rows = {t['z'] for t in tracks}
                self.assertLessEqual(len(rows), 5)
                for z in rows:
                    self.assertLessEqual(sum(t['z'] == z for t in tracks), 6)
                for t in tracks:
                    x, z, _ = xyz(t)
                    self.assertTrue(abs(x) <= 6.6 and -6.2 <= z <= (4.7 if len(rows) == 5 else 3.1))
                self.check_stands(tracks, .45)

    def test_zones(self):
        mixed = layout(inputs(MIXED))
        self.assertEqual(mixed[0]['z'], max(t['z'] for t in mixed))
        self.assertEqual(mixed[5]['z'], min(t['z'] for t in mixed))
        self.assertEqual(mixed[0]['x'], .5)
        tracks = layout(inputs(ORCHESTRA))
        self.assertEqual([t['seats'] for t in tracks], [10, 8, 6, 6, 4]+[2]*7+[1]*5)
        self.assertEqual([t['family'] for t in tracks],
                         ['strings']*5+['woodwinds']*4+['brass']*3+['percussion']*5)
        rows = sorted({t['z'] for t in tracks}, reverse=True)
        self.assertEqual([sum(t['z'] == z for t in tracks) for z in rows], [4, 5, 3, 5])
        self.assertEqual(tracks[4]['z'], tracks[5]['z'])
        self.assertGreater(tracks[4]['x'], tracks[8]['x'])
        self.assertTrue(all(a['platform'] < b['platform'] for a,b in itertools.combinations(tracks, 2)
                            if a['z'] > b['z']))

    def test_overrides(self):
        sources = [dict(name='A', icon='violin', family='other', seats=12),
                   dict(name='B', icon='clarinet', seats=2)]
        tracks, ensemble = prepare(sources)
        self.assertIs(ensemble, True)
        self.assertEqual([t['seats'] for t in tracks], [12, 2])
        self.assertEqual(tracks[0]['family'], 'other')
        self.assertIs(prepare(inputs(['layer', 'snare']))[1], True)
        self.assertIs(prepare(inputs(['layer']*7))[1], True)

    def test_pinned(self):
        manual = [dict(name='A', x=.5, z=.0854, platform=1.99, radius=1.32),
                  dict(name='B', x=.26, z=.48, platform=.23, radius=2.1)]
        for t, s in zip(layout(manual), manual):
            self.assertTrue(s.items() <= t.items())
        for icons in (DUO, BAND, MIXED, ORCHESTRA, FULL):
            sources = inputs(icons)
            target = layout(sources)[1]
            sources[0].update(x=target['x'], z=target['z'], platform=.53)
            tracks = layout(sources)
            self.assertTrue(sources[0].items() <= tracks[0].items())
            self.check_stands(tracks)

    def test_full_with_one_off_grid_pin(self):
        sources = inputs(FULL)
        sources[0].update(x=.194259, z=.272693)
        tracks = layout(sources)
        self.assertTrue(sources[0].items() <= tracks[0].items())
        self.check_stands(tracks, .17)

    def test_invalid(self):
        for sources in (None, {}, [], inputs(['mic']), inputs(['mic']*31), [None]*2):
            with self.assertRaises(ValueError):
                prepare(sources)
        bad = [dict(icon='piano'), dict(icon=[]), dict(family='unknown'), dict(family=[]),
               dict(icon='viola', seats=13), dict(icon='flute', seats=3), dict(seats=True),
               dict(icon='violin', seats=2.0), dict(icon='snare', seats=2), dict(seats=0),
               dict(icon='layer', family='strings', seats=2), dict(x=.5), dict(z=.4),
               dict(platform=.07), dict(platform=2.01), dict(radius=.89), dict(radius=2.11),
               dict(x=.97, z=.3), dict(x=.4, z=.07), dict(radius=float('nan'))]
        for fields in bad:
            with self.subTest(fields=fields), self.assertRaises(ValueError):
                prepare([dict(name='A', **fields), dict(name='B')])
        with self.assertRaisesRegex(ValueError, '重叠'):
            layout([dict(name='A', x=.3, z=.3), dict(name='B', x=.31, z=.3)])

    @unittest.skipUnless(os.environ.get('REA_TEST_PACK') == '1', 'set REA_TEST_PACK=1 for ffmpeg and uv')
    def test_players(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for i in range(31):
                subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', f'sine=f={210+20*i}:d=1.2:r=44100',
                                '-ac', '2', str(root/f'{i}.wav')], check=True)
            for icons in (DUO, BAND, MIXED, ORCHESTRA, FULL):
                n = len(icons)
                scene = root/'scene.json'
                sources = inputs(icons)
                for i, part in enumerate(sources, 1):
                    part['path'] = f'{i}.wav'
                scene.write_text(json.dumps(dict(title='Local ensemble <&>', tracks=sources)))
                for theme in ('studio', 'lake'):
                    with self.subTest(n=n, theme=theme):
                        self.check_player(root, scene, sources, theme)

    def check_player(self, root, scene, sources, theme):
        n = len(sources)
        out = root/f'{n}-{theme}'
        command = ['uv', 'run', '--quiet', '--no-project', '--python', '3.12', '--script',
                   str(SCRIPTS/'render.py'), '0.wav', '--out', str(out), '--scene', str(scene)]
        if theme == 'lake':
            command += ['--theme', 'lake']
        subprocess.run(command, cwd=root, check=True, stdout=subprocess.PIPE)
        report = json.loads((out/'scene.json').read_text())
        self.assertIs(report['ensemble'], n > 6)
        self.assertEqual(report['channels'][1:], [s['name'] for s in sources])
        self.check_stands(report['tracks'])
        page = (out/'index.html').read_text()
        if theme == 'studio':
            self.assertIn('<h1>Local ensemble &lt;&amp;&gt;</h1>', page)
            self.assertEqual(report['languages'], ['zh-Hans', 'zh-Hant', 'en', 'ja'])
            master = re.search('src="data:audio/mpeg;base64,([^"]+)"', page)[1]
            manifest = json.loads(re.search(r'<script id="stems"[^>]*>(.*?)</script>', page, re.S)[1])
            data = [master] + [t['mp3'] for t in manifest['tracks']]
        else:
            data = re.search(r'<script id="data"[^>]*>(.*?)</script>', page, re.S)[1].split()
        self.assertEqual(len(set(data)), n+1)
        for i, blob in enumerate(data):
            encoded = base64.b64decode(blob, validate=True)
            vbr = i > 0 if theme == 'studio' else n > 6
            self.assertIn(b'Xing' if vbr else b'Info', encoded[:256])
        if os.environ.get('REA_TEST_BROWSER') == '1':
            test = 'studio.cjs' if theme == 'studio' else 'browser.cjs'
            subprocess.run(['node', str(Path(__file__).resolve().with_name(test)),
                            str(out/'index.html')], check=True)


if __name__ == '__main__':
    unittest.main()
