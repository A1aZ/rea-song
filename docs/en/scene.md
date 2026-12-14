[REA-SONG](../../README.en.md)　/　[简体中文](../../skills/rea-song/references/scene.md) · [日本語](../ja/scene.md) · **English**

# Build a stage from stems

Use `scene` when you have a stereo mix and two to six synchronized stems. The mix plays in stereo mode. Each stem becomes a separate sound source on the 3D stage.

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

## Scene settings

| Top-level field | How to use it |
| --- | --- |
| `tracks` | Supply 2–6 track objects. For a larger session, group related instruments or neighboring parts in the stage export and keep the individual stems in the project. |
| `sections` | Optional cue points, such as `[[0, "Intro"], [12.5, "Theme"]]`. Use increasing start times in seconds, all before the end of the track. Omit to hide the section picker. |
| `subtitle`, `description` | Optional. The command-line subtitle takes precedence. The listening guide shows the description. Identify the source audio, estimated positions, separation artifacts and grouped parts here. |

Each track needs `name` and `path`. The other fields are optional.

| Track field | How to use it |
| --- | --- |
| `name`, `path` | Use a short label. Resolve audio paths relative to the **input JSON file**. |
| `icon` | Choose `mic`, `nylon` (nylon-string guitar), `acoustic` (steel-string guitar), `perc` (hand percussion), `drums`, `bass`, `keys`, `violin`, `viola`, `cello`, `clarinet`, `trumpet` or `timpani`. The default `layer` suits mixed or unidentified sources. |
| `x`, `z` | Set both or leave both out for automatic placement. In the overhead view, `x` increases to the right (0.04–0.96) and `z` toward the audience (0.1–0.9). Start within 0.12–0.88 and 0.17–0.56 respectively. |
| `platform`, `radius` | Riser height (0.08–2 m) and radius (0.9–2.1 m). Leave room to walk between risers. Overlapping risers cause a build error. |
| `referencePan`, `referenceWidth` | Pan ranges from −1 (left) to +1 (right), with 0 at center. Width ranges from 0 to 1. Both affect only the reference mode, **声像参考**. |
| `cymbals`, `cymbalPans` | For `drums` only. Supply hi-hat and crash in that order, e.g. `["hat.wav", "crash.wav"]`. Remove both from the main drum stem to prevent doubling. The renderer folds each file to mono and uses the same drum fader, solo switch and meter. Reference mode estimates both pans separately. To override them, set `cymbalPans` to two values from −1 to +1 in the same order. |

## How placement works

In **Live 舞台** (live stage), you start in the audience. By default the singer stands front and center, the drums sit at the rear center, the strings sit on the left and the brass and timpani sit in the back row. The bass stays centered below the crossover near 128 Hz. Its complementary upper band follows the instrument, normally on the right. The renderer fills remaining positions by instrument role and channel balance.

The scene uses meters. Horizontal position is `18 × (x − 0.5)` and depth is `24 × (z − 0.36)`. Raising or lowering the listener changes only the vertical coordinate.

**声像参考** (reference) estimates pan and width from the left and right RMS levels and the energy in the side signal. If the new stems were rearranged or centered, use the original stems, a passage where the instrument plays alone, or documented mix settings to set the reference. If evidence is unavailable, keep the estimates and document what they describe. Stereo balance alone cannot establish room geometry, source height or depth.

## Check the result

The player uses Simplified Chinese labels.

| Action | Expected result |
| --- | --- |
| Click the floor or an instrument, scroll, or use WASD or the arrow keys. Drag the view or turn with Q and E. | Distance, direction and reflections change as you move. |
| Hold the right-side arrows, or use T to rise and F to descend. Click the height readout. | Height ranges from roughly 0.6 to 10 m. Instruments restrict descent above them. Clicking the readout restores automatic height. |
| Open **俯视图** (overhead view). Drag the headphones, the direction arrow or an instrument. | Returning to 3D preserves the changes. R resets the listener and instruments. |
| Click a name twice, then open **混音** (mixer). | One click solos the part and the next restores the ensemble. A muted track's meter shrinks to dots. **纯伴奏** (instrumental) mutes all vocal tracks at once. The mixer also works without vocals. |
| Start **自动漫游** (automatic tour), pause, resume, then drag the view. | The tour starts from the default layout and takes about 48 seconds per lap. Pausing stops movement. Dragging takes manual control. |
| Press H, Esc or Space. | Toggle **操作提示** (tips), dismiss tips or play and pause. |
| Try **选段** (sections), looping and all three listening modes. | Tracks stay synchronized. **立体声** (stereo) plays the fixed mix. Faders and solo apply in the two spatial modes. |

For a new accompaniment, follow the [instrumental remake guide](remake.md). To change the player, edit [stage.html](../../skills/rea-song/assets/stage.html), [stage.css](../../skills/rea-song/assets/stage.css), [stage.js](../../skills/rea-song/assets/stage.js) or the [3D modules](../../skills/rea-song/assets/live/), then rebuild. The page embeds Three.js, models, images and audio for offline playback.
