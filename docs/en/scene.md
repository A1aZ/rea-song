[REA-SONG](../../README.en.md) · [繁體中文](../../README.zh-Hant.md)　/　[简体中文](../../skills/rea-song/references/scene.md) · [日本語](../ja/scene.md) · **English**

# Build a stage from stems

Use `scene` when you have a stereo mix and 2–30 synchronized stems. The mix plays in stereo mode. Each stem becomes a separate sound source on the 3D stage.

## Start with two tracks

Put `mix.wav`, `vocal.wav`, `piano.wav` and the following `scene.json` in one project folder. Use WAV files with the same start, sample count, leading silence and full decay. The renderer converts audio to 44.1 kHz and can pad or trim up to 0.1 seconds at the end for codec differences. Align the performances to the sample before export. The renderer cannot detect an entrance that is late inside an otherwise valid file.

```json
{
  "titles": {"en":"Vocal and piano","ja":"ボーカルとピアノ","zh-Hans":"人声与钢琴","zh-Hant":"人聲與鋼琴"},
  "description": "Vocal and piano stems with simulated stage depth.",
  "tracks": [
    {"name": "Vocal", "path": "vocal.wav", "icon": "mic", "names": {"ja":"歌声","en":"Vocal","zh-Hans":"人声","zh-Hant":"人聲"}},
    {"name": "Piano", "path": "piano.wav", "icon": "keys", "names": {"ja":"ピアノ","en":"Piano","zh-Hans":"钢琴","zh-Hant":"鋼琴"}}
  ]
}
```

From the repository root, set `WORK` to that folder and choose a new output directory.

```bash
WORK="$HOME/Music/session"
bash skills/rea-song/scripts/make.sh "$WORK/mix.wav" "$WORK/stage" scene \
  --scene "$WORK/scene.json" --title "Vocal and piano" --lang en
```

Open `stage/index.html` with headphones. Keep your input JSON with the project. The generated `stage/scene.json` is a report that omits the source paths.

## An orchestral example

These seven synchronized stems fill 19 seats. Studio shows one instrument per part. Dots in front of an instrument show multiple seats. All seats in a section share one audio source, fader and solo button. Give separate tracks to first and second violins if you have two recordings. If you have a single recording of the whole section, use one `violin` track and specify its `seats`.

```json
{
  "tracks": [
    {"name": "Violins I", "path": "violin1.wav", "icon": "violin1", "seats": 6},
    {"name": "Violins II", "path": "violin2.wav", "icon": "violin2", "seats": 4},
    {"name": "Violas", "path": "viola.wav", "icon": "viola", "seats": 3},
    {"name": "Cellos", "path": "cello.wav", "icon": "cello", "seats": 2},
    {"name": "Flutes", "path": "flute.wav", "icon": "flute", "seats": 2},
    {"name": "Horn", "path": "horn.wav", "icon": "horn", "seats": 1, "family": "brass"},
    {"name": "Timpani", "path": "timpani.wav", "icon": "timpani", "seats": 1}
  ]
}
```

## Scene settings

Use the original JSON as the source of truth. The generated report adds an `ensemble` flag and calculated positions. Leave those out of the input when using automatic seating.

| Setting | How to use it |
| --- | --- |
| `tracks` | Supply 2–30 synchronized stems, one object per part. Pass the stereo mix separately. |
| `sections` | Optional cue points, such as `[[0, "Intro"], [12.5, "Theme"]]`. Use increasing times in seconds before the end of the piece. |
| `title`, `subtitle`, `description` | Studio takes its title from `--title`, then the input title or the mix filename. A command-line subtitle also takes precedence. Use the description for audio sources, estimated placement, separation and grouped parts. |
| `titles`, `subtitles`, `labels` | Studio translations. Use language codes as keys for titles and subtitles. Map each original cue or label to its own translations in `labels`, e.g. `{"Intro":{"ja":"前奏"}}`. |

Each track requires `name` and `path`. The remaining fields are optional.

| Track field | How to use it |
| --- | --- |
| `name`, `path` | Use a short label. Resolve paths relative to the **input JSON**. |
| `names`, `role` | Studio can use track-specific translations as shown above. Set `role` to `vocal`, `instrument` or `effect`. The instrumental switch mutes vocal tracks. By default, `mic` counts as vocal and other icons as instruments. |
| `icon`, `family` | Choose an icon below. The default `layer` suits mixed sources. The mixer infers a family from the icon. Override it with `strings`, `woodwinds`, `brass`, `percussion`, `vocals`, `guitars`, `keys`, `rhythm` or `other`. |
| `seats` | Integer in the range below. |
| `x`, `z` | Supply both or neither. `x` increases to the right (0.04–0.96), `z` toward the audience (0.08–0.9). Studio groups nearby depths into curved rows. |
| `platform`, `radius` | Riser height (0.08–2 m) and radius (0.9–2.1 m). Leave space around each source. Overlaps can prevent a build. |
| `referencePan`, `referenceWidth` | Classic Lake reference listening uses pan from −1 (left) to +1 (right) and width from 0 to 1. |
| `cymbals`, `cymbalPans` | On `drums`, list hi-hat and crash files in that order, e.g. `["hat.wav","crash.wav"]`. Studio mixes both into the drum stem. Lake estimates their pans separately in reference mode. Override these with two `cymbalPans` values from −1 to +1. For independent controls in Studio, omit both fields and add `hihat` and `crash` tracks. Keep these sounds out of the main drum file to avoid doubling. |

## Instruments and seats

| Instruments | `icon` | Seats per track |
| --- | --- | --- |
| Strings | `violin`, `violin1`, `violin2`, `viola`, `cello`, `contrabass` | 1–12 |
| Woodwinds | `flute`, `oboe`, `clarinet`, `bassoon` | 1–2 |
| Brass | `horn`, `trumpet`, `trombone`, `tuba` | 1–2 |
| Orchestral percussion | `timpani`, `triangle`, `crash`, `bassdrum`, `snare`, `hihat` | 1 |
| Vocals, guitars and keys | `mic`, `nylon`, `acoustic`, `keys` | 1 |
| Rhythm and other | `bass`, `drums`, `perc`, `layer` | 1 |

Use `violin1` and `violin2` for first and second violins, `contrabass` for double bass, `nylon` and `acoustic` for nylon- and steel-string guitars, and `perc` for hand percussion. Use `crash` and `hihat` for independent cymbal parts.

Default seats depend on the total track count. The strings column lists first violins, second violins, violas, cellos and double basses in that order.

| Tracks | Seats by string section | Seats per woodwind or brass track |
| --- | --- | --- |
| 2–6 | 1 / 1 / 1 / 1 / 1 | 1 |
| 7–12 | 4 / 3 / 3 / 2 / 2 | 1 |
| 13–30 | 10 / 8 / 6 / 6 / 4 | 2 |

`violin` and `violin1` share the same defaults. Set `"seats": 1` to mark a single player.

## Listen in Studio

Studio opens on a light stage. The listener follows the camera in spatial mode. Turning off spatial audio restores the fixed stereo mix. Positions, height and room reflections are simulated. A stereo recording on its own cannot establish where the players stood.

- Open the top-right mixer to switch languages. Set the initial language with `--lang zh-Hans`, `--lang zh-Hant`, `--lang en` or `--lang ja`. Supply translations for your own song and part names as shown above.
- Move with the arrow keys or `W A S D`, turn with `Q E`, change height with `T F` and reset with `R`. Click the floor to walk there, click an instrument to approach it or hold to solo it.
- Press `N` to show part names. Click a name to solo that part and click again to restore the ensemble. The mixer exposes every track even when there is no room for all names. Double-click a fader to reset it.
- Press `1` for ribbons or `2` for the stage. Use Tour for a continuous route, or Director to follow musical entrances and section changes. Drag to take over. Press Space to pause and `H` for help.
- Verify key entrances, the last decay and at least one section jump. Check that the correct track falls silent when muted. Longer songs and large ensembles need more memory for decoded audio. Test on a desktop first.

Add `--mac` on macOS 14+ with Swift to build a locally signed Mac app. The app can use head tracking with compatible AirPods after motion access is granted. For the classic lakeside player, choose `--theme lake` when packaging. Its overhead editor and reference listening controls differ from Studio.

## Export a video

Keep the original scene, stems and Studio player together. The film renderer reads the **input** scene's stem paths. Preserve the order, names, icons, audio and alignment from the same build. Install Chrome or a Playwright-compatible Chromium, FFmpeg and ffprobe. From the repository root, use the `WORK` folder above with a piece at least five seconds long.

```bash
uv run --quiet --no-project --python 3.12 --script skills/rea-song/scripts/film.py \
  "$WORK/stage/index.html" --scene "$WORK/scene.json" \
  --out "$WORK/clip.mp4" --cover "$WORK/cover.png" --cover-time 0.5 \
  --start 0 --duration 5 --fps 30 --size 1920x1080 --lang en \
  --view stage --report "$WORK/clip.json"
```

The MP4 contains H.264 video and stereo AAC audio. The binaural mix follows the camera. Choose `--view wave` for ribbons, `--size 1080x1920` for portrait or `--size 1080x1080` for a square. Both dimensions must be even and between 320 and 4096 pixels. Select one of the four player languages per export. Use a new filename each time. `--start` counts seconds from the song's beginning, `--cover-time` from the start of the clip. The clip must fit within the song. Omit `--duration` to render to the end.

Use `--fps` to choose 1–60 frames per second (default 30). Both views use the Director listening position. A close-up still includes the other instruments. To add a caption or switch views within the clip, pass `--text "$WORK/captions.json"` with a file like this.

```json
{
  "captions": [[0, 2, "Listen with headphones"], [2, 4, "Follow the piano"]],
  "views": [[1.5, "wave"], [3.5, "stage"]]
}
```

Caption and view times are **absolute seconds in the song**. Keep captions in order without overlaps, with a short line of text for each. Space view changes at least 0.36 seconds apart. Optional `title`, `subtitle` and `cover` fields override the corresponding text. A single file can hold a separate object for each language, keyed by its code. Check the cover, transitions and sound on headphones before exporting a long clip. Only open local players you trust.

See [rebuilding the arrangement](remake.md) for recorded samples and mix checks. To change the offline player itself, edit the [Studio modules](../../skills/rea-song/assets/studio/) and rebuild.
