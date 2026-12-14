# /// script
# requires-python = ">=3.10,<3.15"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3", "playwright>=1.49,<2"]
# ///
"""Local film tests. Run with uv run --script tests/test_film.py."""
from pathlib import Path
import json
import subprocess
import sys
import tempfile
import unittest

import numpy as np
from playwright.sync_api import sync_playwright

SCRIPTS = Path(__file__).resolve().parents[1]/'skills'/'rea-song'/'scripts'
sys.path.insert(0, str(SCRIPTS))
sys.dont_write_bytecode = True
import film


class FilmTest(unittest.TestCase):
    def test_validation(self):
        self.assertEqual(film.size('1080x1920'), (1080, 1920))
        for bad in ['1081x1080', 'landscape', '-1x12', '0x320', '8000x900', '320x320x2']:
            with self.assertRaises(film.argparse.ArgumentTypeError):
                film.size(bad)
        for data in [{'views': [[1, 'wave'], [1.1, 'stage']]}, {'views': [[0, 'invalid']]},
                     {'captions': [[0, 2, 'a'], [1, 3, 'b']]}, {'title': 1}, {'en': {}}]:
            with self.assertRaises(ValueError):
                film.copy_for_language(data, 'ja')

    def test_binaural(self):
        # Keeping the same input and rotating the listener must swap the louder ear.
        rate = film.RATE
        signal = np.random.default_rng(13).normal(0, .01, (film.PRE+rate+film.POST,)).astype('f')
        levels = []
        with sync_playwright() as pw:
            browser = film.launch(pw)
            try:
                stage = browser.new_page(offline=True)
                for yaw in (0, np.pi):
                    stage.evaluate('(y)=>{window.filmPoses=(_,n)=>Array.from({length:n},()=>[0,0,0,y,0])}', yaw)
                    result, info = film.audio_pass(browser, stage, {0: signal},
                                                  {'sources': [dict(x=4, y=0, z=0)]}, 24, 24)
                    self.assertEqual(result.shape, (rate, 2))
                    self.assertGreater(info['side_rms'], 1e-4)
                    self.assertGreater(info['delay_frames'], 0)
                    levels.append(np.std(result, axis=0))
            finally:
                browser.close()
        self.assertGreater(levels[0][1], levels[0][0]*1.1)
        self.assertGreater(levels[1][0], levels[1][1]*1.1)

    def test_drum_cymbals(self):
        from scipy.io.wavfile import write
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            expected = np.zeros(film.RATE, dtype='f')
            for i, name in enumerate(('kit.wav', 'hat.wav', 'crash.wav')):
                x = np.zeros(film.RATE-i, dtype='f')
                x[(i+1)*1000] = .125*(i+1)
                expected[:len(x)] += x
                write(work/name, film.RATE, np.column_stack([x, x]))
            drum = dict(name='Kit', path='kit.wav', icon='drums', cymbals=['hat.wav','crash.wav'])
            scene = work/'drums.json'
            scene.write_text(json.dumps(dict(tracks=[drum])))
            meta = dict(names=[['Kit','drums']], duration=1)
            stems = film.prepare_stems(scene, meta, 0, film.RATE, work)
            self.assertEqual(list(stems), [0])
            np.testing.assert_array_equal(stems[0][film.PRE:film.PRE+film.RATE], expected)
            stems.clear()
            drum['cymbals'].pop()
            scene.write_text(json.dumps(dict(tracks=[drum])))
            with self.assertRaises(ValueError):
                film.prepare_stems(scene, meta, 0, film.RATE, work)

    def test_export(self):
        # Two local test tones, with a separate title, chapter and part in each locale.
        labels = dict(zip(film.LANGS, ['测试', '測試', 'Test', 'テスト']))
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            def run(*args):
                subprocess.run(args, check=True)
            for hz in ('220', '660'):
                run(*film.FFMPEG, '-f', 'lavfi', '-i', f'sine=f={hz}:r=44100:d=4', '-ac', '2', work/f'{hz}.wav')
            run(*film.FFMPEG, '-i', work/'220.wav', '-i', work/'660.wav', '-filter_complex',
                'amix=inputs=2:normalize=0', work/'mix.wav')
            scene = dict(titles=labels, subtitles=labels, sections=[[0, 'A'], [2, 'B']], labels={'A': labels},
                         tracks=[dict(name='low', names=labels, icon='bass', path='220.wav'),
                                 dict(name='high', icon='violin', path='660.wav')])
            src = work/'source.json'
            src.write_text(json.dumps(scene))
            run(sys.executable, '-B', SCRIPTS/'render.py', work/'mix.wav', '--scene', src, '--lang', 'en',
                '--out', work/'player')
            text = work/'text.json'
            text.write_text(json.dumps(dict(views=[[1.5, 'wave'], [1.95, 'stage']])))
            for lang, dims in zip(film.LANGS, ('512x512', '360x640', '640x360', '480x640')):
                report = work/(lang+'.json')
                png = work/(lang+'.png')
                run(sys.executable, '-B', SCRIPTS/'film.py', work/'player'/'index.html', '--scene', src,
                    '--lang', lang, '--out', work/(lang+'.mp4'), '--fps', '8', '--start', '1', '--duration', '1.5',
                    '--size', dims, '--report', report, '--cover', png, '--text', text)
                r = film.read(report)
                self.assertEqual(r['title'], labels[lang])
                self.assertEqual(r['labels'][0], labels[lang])
                self.assertEqual(r['frames'], 12)
                self.assertEqual(r['audio']['active_stems'], [0, 1])
                self.assertEqual(r['size'], list(film.size(dims)))
                self.assertTrue(png.read_bytes().startswith(b'\x89PNG'))


if __name__ == '__main__':
    unittest.main()
