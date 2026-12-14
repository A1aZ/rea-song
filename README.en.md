<p align="center"><a href="README.md">简体中文</a>　·　<a href="README.ja.md">日本語</a>　·　<b>English</b></p>

<p align="center"><img src="docs/brand/hero.png" width="100%" alt="REA-SONG · Spatial audio for Codex"></p>

<h1 align="center">Step inside a song</h1>

<p align="center">A Codex skill that turns a local recording or stems into a 3D stage you can walk through.<br>Move from the audience to the guitar, then behind the drums. Hear the mix change with every turn.</p>

<p align="center"><a href="https://github.com/A1aZ/rea-song/releases/download/v1.2.0/rea-song.zip"><b>Download skill ↗</b></a>　·　<a href="https://github.com/A1aZ/rea-song/releases/tag/v1.2.0">v1.2.0</a>　·　<a href="LICENSE">MIT</a>　·　<a href="docs/en/scene.md">Stem setup</a>　·　<a href="docs/en/remake.md">Rebuild a backing track</a></p>

<p align="center"><a href="docs/stage.png"><img width="100%" alt="Moving from the audience to a nylon-string guitar on the lakeside stage" src="docs/tour.webp"></a><br><sub>Player walkthrough with synthetic test signals. Click for the full-resolution still.</sub></p>

## Make your first stage

> [!TIP]
> In Codex, we recommend **GPT-6.3 Astra** with the reasoning level set to **Ultra**, especially for transcribing a full song, rebuilding the accompaniment and arranging the stage. If Ultra is unavailable, try the highest level you can select. [Model and reasoning settings](https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt)

**1　Install the skill.** Send this to Codex, then restart it.

```text
Use $skill-installer to install https://github.com/A1aZ/rea-song/tree/v1.2.0/skills/rea-song
```

For a manual install, extract [rea-song.zip](https://github.com/A1aZ/rea-song/releases/download/v1.2.0/rea-song.zip) and place the entire `rea-song` folder in `~/.codex/skills/`. If you set `CODEX_HOME`, use its `skills/` directory.

**2　Attach a recording** you have permission to use. Tell Codex where you want to listen from.

> Use $rea-song to build an offline 3D stage from this track. Put the singer in the center and the drums at the back. I want to walk up from the audience and solo the bass.

**By default, REA-SONG rebuilds every instrumental part.** Just ask for a 3D stage. Codex keeps the original lead vocal, harmonies and timing, transcribes the arrangement by ear and recreates each part using samples of real instruments or fresh recordings. Instrumental tracks stay instrumental.

**3　Put on headphones.** Open the generated `index.html` and press Space. Click the floor to walk and drag to turn. Try facing away from the drums, then turn back. Direction, distance and room reflections change as you move.

## What goes on stage

The [remake guide](docs/en/remake.md) covers transcription, sample selection and mixing. The new stereo mix and synchronized stems go into [`scene`](docs/en/scene.md). This workflow also applies when you attach stems. A separated vocal may contain bleed, and stage depth is simulated.

If a sample is missing, Codex looks for another suitable recording and reports any remaining gaps. Reusing the old backing or substituting synthesized instruments requires your approval. The project notes identify any separately recreated sound effects.

### Other ways to listen

Ask explicitly to keep the backing, use specific stems as supplied, separate parts only, make a quick spatial preview or edit an existing player. Codex then limits the work to your request.

> Use $rea-song to put these stems on a 3D stage exactly as supplied. Keep my mix for stereo playback.

| Optional input or preview | Mode | What you hear |
| --- | --- | --- |
| Supplied stems and their stereo mix | [`scene`](docs/en/scene.md) | 2–30 independent stems with custom instruments, seat counts, positions and song sections |
| A finished pop track | `pop` | HTDemucs estimates vocals, drums, bass and other accompaniment |
| Strings and woodwinds | `chamber` | A SynthSOD model estimates violin, viola, woodwinds and low strings |
| Electronic or ambient music | `layers` | Four layers based on frequency, attacks and stereo energy, with no model download |

## From a duet to an orchestra

[`scene`](docs/en/scene.md) supports **2–30 independent stems**. With separate first and second violin stems, you can solo each section. Give the first violins six seats and you’ll see six instruments on stage, all controlled by one fader. Keep the recorded parts separate and avoid merging or duplicating audio just to reach a track count.

> Use $rea-song to arrange these stems as an orchestra. Give the first violins six seats and the second violins four. Put the woodwinds in the middle and the brass and percussion in the back.

<p align="center"><a href="docs/orchestra.png"><img width="100%" alt="Audience view of the strings, woodwinds, brass and percussion arranged in rows" src="docs/orchestra.png"></a><br><sub>17 parts and 53 seats, rendered with test tones. Click for a larger view.</sub></p>

## Explore the stage

The player uses Simplified Chinese. The labels below match the controls on screen.

| Action | Controls |
| --- | --- |
| Walk and turn | `W A S D` or arrow keys to move, `Q E` to turn, `R` to reset |
| Change height or placement | `T F` to rise or descend. Drag instruments, headphones or the direction arrow in 俯视图 (overhead view) |
| Show or hide part names | Press `N` in 3D. With names hidden, you can still solo tracks in 混音 (mixer) |
| Hear one part | Click a part name to solo it, then click again for the full mix. Open 混音 (mixer) for levels |
| Take a tour | Click 自动漫游 (auto tour). Space pauses or resumes. Drag to take control |

The self-contained page works offline and falls back to the overhead view without WebGL. The Mac player supports motion-capable AirPods. Grant motion access, enable 头部追踪 (head tracking), face the screen and click 重置方位 (recenter).

With seven or more stems, the mixer groups tracks by instrument family. The camera starts higher and farther back for a wide view before you take the auto tour. Longer pieces and more stems take more memory to decode. Try them on a desktop first.

<details>
<summary><b>Requirements, command line and tests</b></summary>

Install Bash, [uv](https://docs.astral.sh/uv/) and [FFmpeg with ffprobe](https://ffmpeg.org/download.html). The `chamber` mode also needs curl. The first run may fetch Python 3.12, dependencies and model weights. Run from the repository root, replacing the input paths and choosing fresh output directories.

Once the new mix and stems are ready, package them as a stage.

```bash
bash skills/rea-song/scripts/make.sh "$PWD/mix.wav" "$PWD/out/band" scene \
  --scene "$PWD/stems/scene.json" --title "Lakeside Live"
```

For an optional spatial preview of the original recording, run this command. It estimates parts without re-recording them.

```bash
bash skills/rea-song/scripts/make.sh "$HOME/Music/song.wav" "$PWD/out/pop" pop
```

On macOS 14 or later with the Swift toolchain, append `--mac` to build a locally signed app.

```bash
bash tests/smoke.sh
REA_TEST_MODELS=1 bash tests/smoke.sh
```

The first test uses generated tones for `scene` and `layers`. The second adds both separation models. Append `--mac` on a Mac to test the build and simulated head motion.

Run the layout tests with Python 3. This command also builds scenes with 2, 6, 7, 17 and 30 stems. With Node.js, Playwright and Chromium or Chrome installed, prefix it with `REA_TEST_BROWSER=1` to check offline playback, solo controls across mixer groups and narrow screens.

```bash
REA_TEST_PACK=1 python3 tests/test_layout.py
```

</details>

Audio processing runs locally. Generated pages and apps contain playable audio. Check your permissions before sharing them. The skill ships without songs, sample libraries, model weights or a prebuilt app.

## License

Original REA-SONG code and documentation are licensed under the [MIT License](LICENSE). Trademark rights in the name and logo are separate. Third-party components, model weights, samples and music retain their own terms. See the [licensing notes](skills/rea-song/THIRD_PARTY.md).

---

<p align="center"><a href="skills/rea-song/SKILL.md">Skill definition</a>　·　<a href="skills/rea-song/THIRD_PARTY.md">Third-party notices</a>　·　<a href="tests/smoke.sh">Smoke tests</a>　·　<a href="https://github.com/A1aZ/rea-song/releases">Releases</a></p>
