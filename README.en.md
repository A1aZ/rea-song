<p align="center"><a href="README.md">简体中文</a>　·　<a href="README.zh-Hant.md">繁體中文</a>　·　<b>English</b>　·　<a href="README.ja.md">日本語</a></p>

<p align="center"><img src="docs/brand/hero.png" width="100%" alt="REA-SONG · Spatial audio for Codex"></p>

<h1 align="center">Step inside a song</h1>

<p align="center">Use Codex to turn a local recording or stems into a 3D stage you can walk through.<br>Walk up to the violins, then behind the drums. Hear the balance, distance and direction change as you turn.</p>

<p align="center"><a href="https://github.com/A1aZ/rea-song/releases/download/v1.3.0/rea-song.zip"><b>Download skill ↗</b></a>　·　<a href="https://github.com/A1aZ/rea-song/releases/tag/v1.3.0">v1.3.0</a>　·　<a href="LICENSE">MIT</a>　·　<a href="docs/en/scene.md">Stem setup</a>　·　<a href="docs/en/remake.md">Rebuild a backing track</a></p>

<p align="center"><a href="docs/stage.png"><img width="100%" alt="Studio stage with 17 parts arranged in rows" src="docs/stage.png"></a><br><sub>17-track test scene · Click to enlarge</sub></p>

## Make your first stage

> [!TIP]
> For full-song transcription, arranging and production, try **GPT-6.3 Astra** with **Ultra** reasoning if your Codex setup offers it. Otherwise, try the highest available reasoning level. [Model and reasoning settings](https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt)

**1　Install the skill.** Send this to Codex, then restart it.

```text
Use $skill-installer to install https://github.com/A1aZ/rea-song/tree/v1.3.0/skills/rea-song
```

For a manual install, extract [rea-song.zip](https://github.com/A1aZ/rea-song/releases/download/v1.3.0/rea-song.zip) and place the entire `rea-song` folder in `~/.codex/skills/`. If you set `CODEX_HOME`, use its `skills/` directory.

**2　Attach a recording you have permission to use.** Try this request.

> Use $rea-song to build an offline 3D stage. Put the singer in the center and the drums at the back. Let me preview 15 seconds around the chorus before you finish rebuilding the track. Keep the bass on its own fader.

**3　Put on headphones.** Open `index.html` and press Space. Click the floor to walk and drag to turn. Open the mixer at the top right to choose English, 简体中文, 繁體中文 or 日本語.

## Choose what you hear

**By default, Codex keeps the original vocals, harmonies and timing and rebuilds every instrumental part.** It transcribes the arrangement by ear and recreates it with samples of real instruments or new recordings. Instrumental music stays instrumental. The renderer uses the score and each sample’s attack to shape transitions, repeated notes and phrase dynamics. Preview the same passage at matched loudness to compare the entrances and decays.

Separated vocals can contain traces of the backing. Transcriptions and spatial positions are estimates. If a recorded sample is missing, Codex will flag the gap and ask before substituting a synthesized instrument or reusing the backing. It documents the sources of recreated effects. [Rebuild and compare an arrangement](docs/en/remake.md)

To keep the existing audio, ask to use the supplied stems directly, preserve the backing or make a quick spatial preview.

| What you have or want | Mode | What happens |
| --- | --- | --- |
| Synchronized stems and a full mix | `scene` | Packages an existing or rebuilt mix as a player |
| A quick pop preview | `pop` | HTDemucs estimates vocals, drums, bass and other instruments |
| A quick strings and winds preview | `chamber` | SynthSOD estimates violin, viola, winds and low strings |
| Electronic or ambient music | `layers` | Groups sounds by frequency, attack and stereo balance into four layers |

## From a duet to an orchestra

The light **Studio** stage adapts to **2–30 independent stems**. Each instrument and ribbon follows its own track. Solo the first and second violins separately. Dots on the stage show the seats in a section. Adding seats does not duplicate the audio.

<p align="center"><a href="docs/orchestra.png"><img width="100%" alt="Widescreen orchestra layout" src="docs/orchestra.png"></a><br><sub>30 independent tracks · Widescreen view · Synthetic test signals</sub></p>

| What to try | Studio controls |
| --- | --- |
| Switch views | Press `1` for ribbons and `2` for the stage. The panel also offers a flat instrument view |
| Walk around | Move with `W A S D` or the arrows, turn with `Q E`, change height with `T F` and reset with `R` |
| Get closer or solo a part | Click an instrument to approach it. Press and hold to solo. Use `N` to show names and click a name to toggle solo |
| Adjust levels, jump to a section or loop the song | Open the top-right panel. Switch off spatial audio to hear the fixed stereo mix |
| Let the camera lead | Director follows section changes and new entrances. Tour moves continuously around the stage. Drag to take control |

<p align="center"><a href="docs/tour.webp"><img width="100%" alt="Tour of the stage" src="docs/tour.webp"></a><br><sub>Tour captured in the player</sub></p>

The page works offline, with a flat view if WebGL is unavailable. Try longer pieces and large ensembles on a desktop first. The Mac app supports motion-capable AirPods. Allow motion access, enable head tracking, face the screen and reset your orientation.

## Export a video

> Use $rea-song to make a 15-second Director clip of the chorus. Give me a portrait version in Traditional Chinese, a landscape version in English and a square version in Japanese, each with a cover.

Studio exports MP4 in landscape (16∶9), portrait (9∶16) and square (1∶1) formats in the same four languages as the player. The binaural soundtrack follows the camera’s route. Open the player to move freely.

<details>
<summary><b>Render, package and export locally from the command line</b></summary>

Start at the repository root. Install Bash, [uv](https://docs.astral.sh/uv/), [FFmpeg and ffprobe](https://ffmpeg.org/download.html). Add curl for `chamber` and Chrome or Chromium for video export. The first run may download Python 3.12, dependencies or model weights. Run only the steps you need. Replace the example paths, choose new outputs and use at least 15 seconds of music for the video example.

**Render one instrument from recorded samples.** Prepare a JSON score with notes and a local sample map. Choose `auto`, `symphonic`, `pop`, `rock`, `jazz` or `rap` for `--style`. Check the per-note report for attacks, transitions and samples that run short.

```bash
WORK="$HOME/Music/session"
uv run --quiet --no-project --python 3.12 --script skills/rea-song/scripts/perform.py \
  "$WORK/strings.json" "$WORK/strings-preview.wav" \
  --style auto --report "$WORK/strings-preview.json"
```

**Package the stage.** Prepare a complete mix and the synchronized stems referenced by the [input scene](docs/en/scene.md). `make.sh` handles packaging or quick separation. Studio accepts `zh-Hans`, `zh-Hant`, `en` or `ja` for `--lang`. Use `--theme lake` for the classic lakeside player. On macOS 14 or later with a Swift toolchain, add `--mac` to build an ad hoc signed app.

```bash
WORK="$HOME/Music/session"
bash skills/rea-song/scripts/make.sh "$WORK/mix.wav" "$WORK/stage" scene \
  --scene "$WORK/scene.json" --theme studio --lang en
```

**Export a clip and cover.** Use the Studio `index.html` with the original `scene.json` you supplied when packaging. The output report with the same name omits the audio paths. Use `1920x1080` for landscape or `1080x1080` for square. [Video options](docs/en/scene.md#export-a-video)

```bash
WORK="$HOME/Music/session"
uv run --quiet --no-project --python 3.12 --script skills/rea-song/scripts/film.py \
  "$WORK/stage/index.html" --scene "$WORK/scene.json" \
  --out "$WORK/clip.mp4" --cover "$WORK/cover.png" \
  --start 0 --duration 15 --size 1080x1920 --fps 30 --lang en
```

</details>

Audio rendering, packaging and video export run locally. Pages, apps and videos include playable audio. Check permissions before sharing. The skill ships without songs, sample libraries, model weights or prebuilt apps.

The [MIT license](LICENSE) covers the original code and documentation. It grants no trademark rights to the project name or logo. Third-party components, samples, model weights and music retain their [own licenses](skills/rea-song/THIRD_PARTY.md).

<p align="center"><a href="skills/rea-song/SKILL.md">Skill definition</a>　·　<a href="skills/rea-song/THIRD_PARTY.md">Third-party components</a>　·　<a href="tests/smoke.sh">Local tests</a>　·　<a href="https://github.com/A1aZ/rea-song/releases">Releases</a></p>
