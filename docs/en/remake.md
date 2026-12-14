[REA-SONG](../../README.en.md)　/　[简体中文](../../skills/rea-song/references/remake.md) · [日本語](../ja/remake.md) · **English**

# Recreate the arrangement with recorded instruments

**For a new song, this is the default even if the request is simply “Make a 3D stage.”** Keep the original lead and backing vocals on their timeline. Transcribe every instrument by ear and replay the arrangement using samples recorded from real instruments or fresh performances. Follow the original key, form, tempo changes, accents, melodic lines and phrasing. For an instrumental piece, use the recording as the timing reference and leave out vocals.

Stems can help with transcription. Reuse them directly only when requested. If the user asks to keep the backing, separate stems only, preview the original in spatial audio or edit an existing player, do just that. For a change of instrument sounds, reuse the approved score, MIDI or event list.

Account for every part, including inner voices, fills and transitions. Use the original mix and separated instrumental parts for reference only. Keep excerpts, vocal-removed audio, isolated instruments and their reverb out of the new backing. Track the recording or sample source for each new part. Recreate non-musical effects and ambience separately and document any synthesis used for them.

If a sample is missing, look for another suitable recording. Report any remaining gaps and get the user's approval before reusing the old backing or substituting synthesized instruments. Never describe separated or purely synthesized instruments as performances made from recorded samples.

Document approximate passages, missing details and possible instrumental bleed in the vocal. A finished stereo recording rarely reveals every written note. Describe the accompaniment as fully rebuilt only after checking the entire song and the origin of every part.

## Lock the timeline

Run the commands below from `skills/rea-song/`. Set `SONG` to the source file, `WORK` to your project folder and `STEMS` to the directory for the finished stems and scene configuration. Use absolute paths. Keep the temporary separation output in a separate directory at `$WORK/analysis`.

1. Decode the recording to stereo at 44.1 kHz. Set `N` to the decoded frame count, including silence at both ends. Convert each event time in seconds to `round(t × 44100)` independently. This avoids accumulating rounding errors from bar to bar.
2. Skip this step for instrumentals. For songs with vocals, use a clean vocal stem if available. Otherwise run `bash scripts/pop/separate.sh "$SONG" "$WORK/analysis"` and take the vocal from `$WORK/analysis/vocals.wav`. Export the aligned vocal to `$STEMS/vocal.wav` after checking it. Preserve lead and backing vocals, doubles, breaths and decays. Apply short fades to reduce bleed only in gaps you have confirmed by ear. Keep the singer, pitch, duration and timing intact.
3. Map the downbeats, tempo, key, chords, drum hits, bass notes, melodic ornaments, call and response, and effects. Check transients, waveforms and spectra against slow playback. Mark a rubato intro by hand before introducing a beat grid. Check alignment against the original timeline in verses, choruses, instrumental breaks and the ending. Add verified section starts to `sections` in the scene JSON.
4. Keep each part editable as notation or an event list. If useful, export MIDI with track names and tempo changes. Check every section before extending an automatically detected pattern across the song.

## Choose recordings and articulations

Check the project and local sample libraries first. Possible sources include [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) for strings, brass and timpani, [Virtuosity Drums](https://versilian-studios.com/virtuosity-drums/) for a multi-mic kit and [Swagbass](https://github.com/sfzinstruments/karoryfer.swagbass) for fingerstyle electric bass. Verify file formats, pitch maps and the license for the exact release. Record the sample subset, URLs, versions, checksums and terms in the project. Only redistribute samples where permitted. The skill ships without sample libraries, and your audio can stay local.

- **Strings and brass** — Match sustained notes, spiccato and short tongued attacks to each phrase. Shape crescendos with recorded dynamic layers. Rotate samples on repeated notes.
- **Drums** — Program kick, snare, open and closed hi-hat, crashes and fills separately. Preserve phase relationships across close, overhead and room microphones. For independent cymbal placement, export a drum stem without those cymbals and two separate cymbal stems.
- **Bass and effects** — Check playable fingerings, root notes, mutes, releases and position shifts. Listen for low-end buildup against the kick. Save the settings for any separately recreated sound effects.

Credit programmed parts as performances made with recorded samples. Reserve “live recording” for a performance recorded by musicians.

## Render a part from local samples

A DAW, SFZ player or dedicated sampler works well. For a small arrangement, [perform.py](../../skills/rea-song/scripts/perform.py) renders one JSON score per instrument. Transcribe the music first. Replace the example paths, mappings, duration and notes with your own data. Sample paths are relative to `strings.json`.

```json
{
  "duration": 8,
  "max_shift": 4,
  "samples": [
    {"path": "samples/c4-1.wav", "root": 60, "art": "short", "velocity": 88, "trim": 0.01},
    {"path": "samples/c4-2.wav", "root": 60, "art": "short", "velocity": 88}
  ],
  "notes": [
    {"at": 1, "length": 0.32, "note": 60, "art": "short", "velocity": 92},
    {"at": 1.5, "length": 0.3, "note": 62, "art": "short", "velocity": 84}
  ]
}
```

```bash
uv run --quiet --no-project --python 3.12 --script scripts/perform.py "$WORK/strings.json" "$STEMS/strings.wav"
```

| Field | Meaning |
| --- | --- |
| `duration`, `at`, `length`, `trim` | All in seconds. Set the full duration to `N / 44100`. Specify each note's start and length. Optional `trim` skips the beginning of a sample. |
| `root`, `note` | Sample pitch and target pitch as MIDI note numbers. Verify the library's octave convention. |
| `art`, `velocity` | Match the articulation name exactly. Velocity ranges from 1 to 127. The renderer selects the nearest pitch, then the closest velocity layer and cycles through matching samples. |
| `max_shift`, `gain_db` | Maximum transposition defaults to four semitones. For drums, use a separate articulation per sound and set the limit to 0. Adjust individual samples or notes with `gain_db`. |

Output is a 44.1 kHz stereo floating-point WAV. Check the report for overall attenuation and samples that end before the written note. Use a longer recording or a dedicated sampler for extended sustains.

## Verify the mix and deliver the project

**Make a check mix.** Sum the new instrument and effect stems to make the backing, then add the original vocals if present. Print level changes, automation and effects returns into the stems. Keep a unity-gain sum for verification and master a separate copy. Check sample and true peaks, loudness, mono compatibility, vocal clarity and decays. Set `MIX` to the file you want to measure.

```bash
ffmpeg -hide_banner -nostats -i "$MIX" -af ebur128=peak=true -f null -
```

**Rebuild the backing in isolation.** Work offline with the score, samples, new recordings, effect scripts and mix settings. Disconnect the original recording, separated instruments and vocals. Compare the resulting PCM with the first render or inspect the difference signal. Keep dependency versions and random seeds for repeatable renders.

**Check the stem sums.** For an instrumental piece, compare the sum of the instrument and effect stems directly with the full check mix. Skip the command below and leave out any placeholder vocal.

The following example is for songs with vocals. List every instrumental and effects stem after `--stem` and all vocal files after `--vocal`. Set `N` to the exact decoded frame count.

```bash
uv run --quiet --no-project --python 3.12 --script scripts/check_mix.py \
  --mix "$WORK/full.wav" --instrumental "$WORK/backing.wav" \
  --vocal "$STEMS/vocal.wav" --stem "$STEMS/strings.wav" "$STEMS/bass.wav" "$STEMS/drums.wav" \
  --rate 44100 --frames "$N"
```

[check_mix.py](../../skills/rea-song/scripts/check_mix.py) verifies stereo WAV files, sample rate, frame count, peaks and both residuals. Default limits per channel are −100 dBFS RMS and −80 dBFS sample peak for each residual. Separate compression, limiting or normalization can invalidate the sums. A passing check cannot establish sample provenance or rule out bleed in the vocals.

**Compare changes at matched loudness.** Set `OLD_BACKING` and `NEW_BACKING` to the two renders and `A` and `B` to representative start times in seconds. At each point, [compare.py](../../skills/rea-song/scripts/compare.py) plays five seconds of the old version followed by five seconds of the new one. It targets −17 LUFS and reduces the level of both excerpts together when peaks need more headroom.

```bash
uv run --quiet --no-project --python 3.12 --script scripts/compare.py \
  "$OLD_BACKING" "$NEW_BACKING" --at "$A" "$B" --length 5 --out "$WORK/comparison.wav"
```

**Deliver** the full mix, aligned stems, editable score or MIDI, rebuildable project and source notes. Include a separate backing track for songs with vocals. Keep 24-bit WAV exports and optionally include a smaller listening copy. Follow the [stage guide](scene.md) to pass the new stereo mix and synchronized stems to `scene` and identify the mix used by **立体声** (stereo). If you include a video, explain that it follows a fixed path. Open the player to move freely.
