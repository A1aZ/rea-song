[REA-SONG](../../README.en.md)　/　[简体中文](../../skills/rea-song/references/scene.md) · [日本語](../ja/scene.md) · **English**

# Build a stage from stems

Use `scene` when you have a stereo mix and 2–30 synchronized stems. The mix plays in stereo mode. Each stem becomes a separate sound source on the 3D stage.

## Start with two tracks

Put `mix.wav`, `vocal.wav`, `piano.wav` and the following `scene.json` in one project folder. Use WAV files with the same start, sample count, leading silence and full decay. The renderer converts audio to 44.1 kHz and can pad or trim up to 0.1 seconds at the end for codec differences. Align the performances to the sample before export. The renderer cannot detect an entrance that is late inside an otherwise valid file.

```json
{
  "description": "Vocal and piano stems with simulated stage depth.",
  "tracks": [
    {"name": "Vocal", "path": "vocal.wav", "icon": "mic"},
    {"name": "Piano", "path": "piano.wav", "icon": "keys"}
  ]
}
```

From the repository root, set `WORK` to that folder and choose a new output directory.

```bash
WORK="$HOME/Music/session"
bash skills/rea-song/scripts/make.sh "$WORK/mix.wav" "$WORK/stage" scene \
  --scene "$WORK/scene.json" --title "Vocal and piano"
```

Open `stage/index.html` with headphones. Keep your input JSON with the project. The generated `stage/scene.json` is a report that omits the source paths.

## An orchestral example

These seven stems fill 19 seats. Each stem has its own fader and solo button. `seats` controls how many instruments you see and affects the section’s width in Live mode. All seats on one track share its audio. Keep the parts you have and avoid merging or duplicating audio just to reach a count. If you have a single recording of the violin section, use one `violin` track and set its seat count.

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

The packager sets the top-level `ensemble` flag in the output report if you have more than six tracks, use any new icon marked with ※ below, or specify `seats` on any track. Leave `ensemble` out of the input JSON.

## Scene settings

| Top-level field | How to use it |
| --- | --- |
| `tracks` | Supply 2–30 synchronized stems. Add one object per part and pass the stereo mix separately. |
| `sections` | Optional cue points, such as `[[0, "Intro"], [12.5, "Theme"]]`. Use increasing start times in seconds, all before the end of the track. Omit to hide the section picker. |
| `subtitle`, `description` | Optional. The command-line subtitle takes precedence. The listening guide shows the description. Identify the source audio, estimated positions, separation artifacts and grouped parts here. |

Each track needs `name` and `path`. The other fields are optional.

| Track field | How to use it |
| --- | --- |
| `name`, `path` | Use a short label. Resolve audio paths relative to the **input JSON file**. |
| `icon` | Choose an instrument from the table below. The default `layer` suits mixed or unidentified sources. |
| `family` | The mixer groups tracks by family for seven or more stems. It infers the family from `icon` unless you specify one of `strings`, `woodwinds`, `brass`, `percussion`, `vocals`, `guitars`, `keys`, `rhythm`, `other`. |
| `seats` | Optional integer within the range below. Defaults depend on the ensemble. |
| `x`, `z` | Set both or leave both out for automatic placement. In the overhead view, `x` increases to the right (0.04–0.96) and `z` toward the audience (0.08–0.9). Start within 0.12–0.88 and 0.17–0.56 respectively. |
| `platform`, `radius` | Riser height (0.08–2 m) and radius (0.9–2.1 m). Leave room to walk between risers. Overlapping risers cause a build error. |
| `referencePan`, `referenceWidth` | Pan ranges from −1 (left) to +1 (right), with 0 at center. Width ranges from 0 to 1. Both affect only the reference mode, **声像参考**. |
| `cymbals`, `cymbalPans` | For `drums` only. Supply hi-hat and crash in that order, e.g. `["hat.wav", "crash.wav"]`. Remove both from the main drum stem to prevent doubling. The renderer folds each file to mono and uses the same drum fader, solo switch and meter. Reference mode estimates both pans separately. To override them, set `cymbalPans` to two values from −1 to +1 in the same order. |

## Instruments and seats

※ marks icons added in v1.2.0. Use only the code in the JSON.

| Instruments | `icon` | Seats per track |
| --- | --- | --- |
| Strings | `violin`, `violin1`※, `violin2`※, `viola`, `cello`, `contrabass`※ | 1–12 |
| Woodwinds | `flute`※, `oboe`※, `clarinet`, `bassoon`※ | 1–2 |
| Brass | `horn`※, `trumpet`, `trombone`※ | 1–2 |
| Orchestral percussion | `timpani`, `triangle`※, `crash`※, `bassdrum`※, `snare`※ | 1 |
| Vocals, guitars and keys | `mic`, `nylon`, `acoustic`, `keys` | 1 |
| Rhythm and other | `bass`, `drums`, `perc`, `layer` | 1 |

Use `violin1` and `violin2` for first and second violins, `contrabass` for double bass, `nylon` and `acoustic` for nylon- and steel-string guitars, and `perc` for hand percussion. Use `crash` for a separate pair of orchestral cymbals or `cymbals` on a `drums` track to share the kit fader.

Default seats depend on the total track count. The strings column lists first violins, second violins, violas, cellos and double basses in that order.

| Tracks | Seats by string section | Seats per woodwind or brass track |
| --- | --- | --- |
| 2–6 | 1 / 1 / 1 / 1 / 1 | 1 |
| 7–12 | 4 / 3 / 3 / 2 / 2 | 1 |
| 13–30 | 10 / 8 / 6 / 6 / 4 | 2 |

`violin` and `violin1` have the same defaults. Existing small ensembles keep their original grouped models. Set `"seats": 1` explicitly to show a single violin.

## How placement works

In **Live 舞台** (live stage), you start in the audience. In a small group the singer usually stands front and center, the drums sit at the rear center, the strings sit on the left and the brass and timpani sit in the back row. The bass stays centered below the crossover near 128 Hz. Its complementary upper band follows the instrument, normally on the right. The renderer fills remaining positions by instrument role and channel balance.

The scene uses meters. Horizontal position is `18 × (x − 0.5)` and depth is `24 × (z − 0.36)`. Raising or lowering the listener changes only the vertical coordinate.

**声像参考** (reference) estimates pan and width from the left and right RMS levels and the energy in the side signal. If the new stems were rearranged or centered, use the original stems, a passage where the instrument plays alone, or documented mix settings to set the reference. If evidence is unavailable, keep the estimates and document what they describe. Stereo balance alone cannot establish room geometry, source height or depth.

## Preview a large ensemble

When the full labels do not fit on a small screen, the audience view uses the same part numbers as the overhead map. Match the numbers in **混音** (mixer) to read full names, adjust levels or solo individual parts.

With seven or more tracks, the camera starts higher and farther back in the audience. The listener moves with the camera. Try automatic placement first, then adjust positions and riser heights if the front row blocks the view. Starting **自动漫游** (auto tour) restores the packaged layout. The route follows the width of the ensemble and the positions of the front and back rows.

On first play the browser decodes the mix and stems in sequence. At 44.1 kHz, 32-bit float stereo audio takes about 20.2 MiB per minute per track. For a three-minute piece, the seven stems above plus the mix need about 484.5 MiB for audio buffers alone. The page and 3D graphics need additional memory. Test long pieces or large ensembles on a desktop first.

## Check the result

The player uses Simplified Chinese labels.

| Action | Expected result |
| --- | --- |
| Click the floor or an instrument, scroll, or use WASD or the arrow keys. Drag the view or turn with Q and E. | Distance, direction and reflections change as you move. |
| Hold the right-side arrows, or use T to rise and F to descend. Click the height readout. | Height ranges from roughly 0.6 to 10 m. Instruments restrict descent above them. Clicking the readout restores automatic height. |
| Open **俯视图** (overhead view). Drag the headphones, the direction arrow or an instrument. | Returning to 3D preserves the changes. R resets the listener and instruments. |
| Press `N` in 3D and open **混音** (mixer). | Part names toggle on or off. In the example, both violin sections appear under strings with separate faders and solo buttons. |
| Click a name twice, then open **混音** (mixer). | One click solos the part and the next restores the ensemble. A muted track's meter shrinks to dots. **纯伴奏** (instrumental) mutes all vocal tracks at once. The mixer also works without vocals. |
| Start **自动漫游** (automatic tour), pause, resume, then drag the view. | The tour starts from the default layout and takes about 48 seconds per lap. Pausing stops movement. Dragging takes manual control. |
| Press H, Esc or Space. | Toggle **操作提示** (tips), dismiss tips or play and pause. |
| Try **选段** (sections), looping and all three listening modes. | Tracks stay synchronized. **立体声** (stereo) plays the fixed mix. Faders and solo apply in the two spatial modes. |

For a new accompaniment, follow the [instrumental remake guide](remake.md). To change the player, edit [stage.html](../../skills/rea-song/assets/stage.html), [stage.css](../../skills/rea-song/assets/stage.css), [stage.js](../../skills/rea-song/assets/stage.js) or the [3D modules](../../skills/rea-song/assets/live/), then rebuild. The page embeds Three.js, models, images and audio for offline playback.
