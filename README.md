<p align="center"><b>简体中文</b>　·　<a href="README.zh-Hant.md">繁體中文</a>　·　<a href="README.en.md">English</a>　·　<a href="README.ja.md">日本語</a></p>

<p align="center"><img src="docs/brand/hero.png" width="100%" alt="REA-SONG · Spatial audio for Codex"></p>

<h1 align="center">戴上耳机，走进一首歌</h1>

<p align="center">用 Codex 把本地录音或分轨做成可漫游的 3D 舞台。<br>从观众席走近小提琴，绕到鼓后面，听每个声部的方向、远近和音量怎样变化。</p>

<p align="center"><a href="https://github.com/A1aZ/rea-song/releases/download/v1.3.0/rea-song.zip"><b>下载技能包 ↗</b></a>　·　<a href="https://github.com/A1aZ/rea-song/releases/tag/v1.3.0">v1.3.0</a>　·　<a href="LICENSE">MIT</a>　·　<a href="skills/rea-song/references/scene.md">分轨配置</a>　·　<a href="skills/rea-song/references/remake.md">器乐重制</a></p>

<p align="center"><a href="docs/stage.png"><img width="100%" alt="Studio 浅色舞台，17 个声部按乐器分排" src="docs/stage.png"></a><br><sub>17 轨测试场景 · 点击查看大图</sub></p>

## 从一首歌开始

> [!TIP]
> 整曲扒谱、重制和编排需要多次听辨。如果 Codex 里有 **GPT-6.3 Astra**，建议搭配 **Ultra** 推理强度。没有 Ultra 时可选当前最高档。[模型与推理强度设置](https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt)

**1　安装技能**　把这行发给 Codex，安装后重启。

```text
请用 $skill-installer 安装 https://github.com/A1aZ/rea-song/tree/v1.3.0/skills/rea-song
```

也可解压 [rea-song.zip](https://github.com/A1aZ/rea-song/releases/download/v1.3.0/rea-song.zip)，将整个 `rea-song` 目录放进 `~/.codex/skills/`。自定义了 `CODEX_HOME` 时，放入它的 `skills/` 目录。

**2　附上有权使用的音频**　试试这样说。

> 用 $rea-song 做一个离线 3D 舞台。人声放在中间，鼓放在后排。先给我试听副歌前后 15 秒的重制版，保留可以单独听的贝斯。

**3　戴上耳机试听**　打开生成的 `index.html`，按空格播放。点地面走动，拖动画面转身。打开右上角的混音面板，选择简体中文、繁體中文、English 或日本語。

## 选择声音

**默认保留原唱、和声与时间轴，重制全部器乐。** Codex 先听辨并记录每个声部，再用真实乐器的录音采样或新录演奏重建原编配。纯器乐作品不加人声。自然演奏处理会根据谱面和采样起音调整连奏、重复音和乐句力度。试听同一段的原版与重制版时，建议先匹配响度，再对比进拍和尾音。

分离的人声可能有串音，听辨出的音符和空间位置可能有偏差。缺少合适采样时会说明，未经同意不会换合成音色或沿用原伴奏。另行重建的音效会注明来源。[器乐重制与试听指南](skills/rea-song/references/remake.md)

如果想直接听手头的录音，请明确说「保留原伴奏」「直接用这些分轨」或「快速空间试听」。

| 已有素材或需求 | 模式 | 用途 |
| --- | --- | --- |
| 同步分轨和全混 | `scene` | 把现有版本或重制版装进播放器 |
| 流行歌曲快速试听 | `pop` | HTDemucs 估计人声、鼓、贝斯和其他伴奏 |
| 弦乐与木管快速试听 | `chamber` | SynthSOD 估计小提琴、中提琴、木管和低弦 |
| 电子或环境音乐试听 | `layers` | 按频率、起音和左右能量分四层 |

## 从二重奏到交响乐团

默认的浅色 **Studio** 按 **2–30 条独立分轨** 排位。每件乐器和每条声部曲线随对应分轨起伏。第一、第二小提琴可以各自独奏。多席声部用台面上的标记表示，增加席数不会复制音频。

<p align="center"><a href="docs/orchestra.png"><img width="100%" alt="宽屏乐团布局" src="docs/orchestra.png"></a><br><sub>30 条独立分轨 · 宽屏视角 · 使用合成测试音</sub></p>

| 想做什么 | Studio 操作 |
| --- | --- |
| 看声部曲线或 3D 舞台 | `1` 切曲线，`2` 回舞台。也可在面板中切到平面乐器图 |
| 自由走动 | `W A S D` 或方向键移动，`Q E` 转身，`T F` 升降，`R` 复位 |
| 靠近乐器或独奏 | 点乐器靠近，长按独奏。`N` 切换名称，点名称独奏，再点恢复 |
| 调音量、选段、循环 | 打开右上角面板。关闭空间音频可对比固定立体声全混 |
| 让镜头带路 | 「导演」跟随段落和乐器进场。「漫游」连续浏览舞台。拖动可接管镜头 |

<p align="center"><a href="docs/tour.webp"><img width="100%" alt="自动漫游演示" src="docs/tour.webp"></a><br><sub>播放器自动漫游实录</sub></p>

网页可离线播放。没有 WebGL 时可用平面视图。长曲或大编制建议先用电脑试听。Mac 版可配合支持运动检测的 AirPods，授权后开启头部追踪，面向屏幕重置方位。

## 导出视频

> 用 $rea-song 把副歌剪成 15 秒的导演模式视频。竖屏用繁体中文，横屏用英文，方形用日文，各留一张封面。

Studio 可导出横屏 16∶9、竖屏 9∶16、方形 1∶1 的 MP4，支持与播放器相同的四种语言。视频保留该镜头路径上的双耳空间听感。想自由走动，请打开播放器。

<details>
<summary><b>在本机用命令行渲染、打包和导出</b></summary>

从仓库根目录运行。需要 Bash、[uv](https://docs.astral.sh/uv/)、[FFmpeg 和 ffprobe](https://ffmpeg.org/download.html)。`chamber` 还需 curl，视频导出需 Chrome 或 Chromium。首次运行可能下载 Python 3.12、依赖或模型权重。以下步骤可独立使用，替换示例路径并选择新的输出位置。视频示例需要至少 15 秒的音乐。

**用实录采样重制一件乐器**　先准备包含音符和本地采样映射的乐谱 JSON。`--style` 可选 `auto`、`symphonic`、`pop`、`rock`、`jazz` 或 `rap`。逐音报告可帮助检查起声、连断和过短采样。

```bash
WORK="$HOME/Music/session"
uv run --quiet --no-project --python 3.12 --script skills/rea-song/scripts/perform.py \
  "$WORK/strings.json" "$WORK/strings-preview.wav" \
  --style auto --report "$WORK/strings-preview.json"
```

**打包**　准备好全混和[输入场景](skills/rea-song/references/scene.md)中引用的同步分轨。`make.sh` 只负责构建舞台或快速分离试听。Studio 的 `--lang` 可选 `zh-Hans`、`zh-Hant`、`en`、`ja`。改用 `--theme lake` 可生成经典夜湖播放器。配有 Swift 工具链的 macOS 14+ 可追加 `--mac` 构建临时签名的 App。

```bash
WORK="$HOME/Music/session"
bash skills/rea-song/scripts/make.sh "$WORK/mix.wav" "$WORK/stage" scene \
  --scene "$WORK/scene.json" --theme studio --lang zh-Hans
```

**导出一段视频和封面**　使用 Studio 的 `index.html` 和打包时的原始 `scene.json`。输出目录中的同名摘要缺少音频路径。横屏和方形可分别改用 `1920x1080` 和 `1080x1080`。[视频参数](skills/rea-song/references/film.md)

```bash
WORK="$HOME/Music/session"
uv run --quiet --no-project --python 3.12 --script skills/rea-song/scripts/film.py \
  "$WORK/stage/index.html" --scene "$WORK/scene.json" \
  --out "$WORK/clip.mp4" --cover "$WORK/cover.png" \
  --start 0 --duration 15 --size 1080x1920 --fps 30 --lang zh-Hans
```

</details>

音频渲染、打包和视频导出都在本机执行。网页、App 和视频含可播放音频，分享前请确认授权。技能包不含歌曲、采样库、模型权重或预编译 App。

原创代码和文档采用 [MIT 许可证](LICENSE)。项目名称和标志的商标权不在授权范围内。第三方组件、采样、模型权重和音乐适用各自的[授权条款](skills/rea-song/THIRD_PARTY.md)。

<p align="center"><a href="skills/rea-song/SKILL.md">技能定义</a>　·　<a href="skills/rea-song/THIRD_PARTY.md">第三方组件</a>　·　<a href="tests/smoke.sh">本地测试</a>　·　<a href="https://github.com/A1aZ/rea-song/releases">版本历史</a></p>
