<p align="center"><b>简体中文</b>　·　<a href="README.ja.md">日本語</a>　·　<a href="README.en.md">English</a></p>

<p align="center"><a href="docs/brand/rea-song-1024.png"><img src="docs/brand/hero.png" width="100%" alt="REA-SONG · Spatial audio for Codex"></a></p>

<h1 align="center">戴上耳机，走进一首歌</h1>

<p align="center">用 Codex 把本地歌曲或分轨做成可以自由走动的 3D 舞台。<br>从观众席走到吉他旁边，再绕到鼓手身后，听每个声部怎样变化。</p>

<p align="center"><a href="https://github.com/A1aZ/rea-song/releases/latest/download/rea-song.zip"><b>下载技能包 ↗</b></a>　·　<a href="https://github.com/A1aZ/rea-song/releases/tag/v1.0.1">v1.0.1</a>　·　<a href="skills/rea-song/references/scene.md">分轨配置</a>　·　<a href="skills/rea-song/references/remake.md">器乐重制</a>　·　<a href="https://github.com/A1aZ/rea-song/releases/latest/download/rea-song-icons.zip">图标包</a></p>

<p align="center"><a href="docs/stage.png"><img width="100%" alt="在夜晚的湖畔舞台上走近尼龙弦吉他" src="docs/tour.webp"></a><br><sub>播放器漫游演示 · 使用合成测试音 · 点按查看高清截图</sub></p>

## 从一首歌开始

**1　安装技能**　把这行发给 Codex，安装后重启。

```text
请用 $skill-installer 安装 https://github.com/A1aZ/rea-song/tree/v1.0.1/skills/rea-song
```

也可以解压 [rea-song.zip](https://github.com/A1aZ/rea-song/releases/latest/download/rea-song.zip)，将整个 `rea-song` 目录放进 `~/.codex/skills/`。自定义了 `CODEX_HOME` 时，使用该目录下的 `skills/`。

**2　附上音频**　选择有权使用的录音，试着告诉 Codex 你想站在哪儿。

> 用 $rea-song 把这首歌做成离线 3D 舞台。人声放在中间，鼓放在后排。我想从观众席走上台，再单独听贝斯。

**3　戴上耳机**　打开生成的 `index.html`，按空格播放。点地面走动，拖动画面转身。试着背对鼓组，再转回来。方向、远近和房间反射会随你的位置变化。

## 选择制作方式

| 你手里的素材 | 模式 | 舞台上会出现什么 |
| --- | --- | --- |
| 已对齐的分轨和全混 | [`scene`](skills/rea-song/references/scene.md) | 2–6 组自定义声源，可以指定乐器、位置和段落 |
| 一首流行歌曲 | `pop` | HTDemucs 估计的人声、鼓、贝斯与其他伴奏 |
| 弦乐与木管为主的录音 | `chamber` | SynthSOD 模型估计的小提琴、中提琴、木管与低弦 |
| 电子音乐或环境音 | `layers` | 按频率、起音和左右能量分成的四层，无需模型 |

### 想保留原唱，换掉伴奏？

> 用 $rea-song 保留原唱，按原曲时间用实录采样重演器乐。把尼龙弦和钢弦吉他分放左右，交付新混音、分轨和 3D 舞台。

完整重制需要听辨、编谱、准备音源和混音。单独分离出的人声可能带有串音，原录音也无法唯一确定每件乐器的前后距离。参阅[器乐重制指南](skills/rea-song/references/remake.md)了解如何核对音源和时间轴。

## 舞台操作

| 想做什么 | 操作 |
| --- | --- |
| 行走和转身 | `W A S D` 或方向键移动，`Q E` 转身，`R` 复位 |
| 升降和改站位 | `T F` 升降。在「俯视图」里拖动乐器、耳机和方向箭头 |
| 单独听一个声部 | 点声部名独奏，再点恢复合奏。打开「混音」调整每轨音量 |
| 让播放器带路 | 点「自动漫游」。空格暂停或继续，拖动画面接管视角 |

网页可离线播放，缺少 WebGL 时切到俯视图。Mac 版支持带运动检测的 AirPods。允许访问运动数据后，打开「头部追踪」，面向屏幕点「重置方位」。

<details>
<summary><b>构建环境、命令行和测试</b></summary>

需要 Bash、[uv](https://docs.astral.sh/uv/)、[FFmpeg 与 ffprobe](https://ffmpeg.org/download.html)。`chamber` 还需 curl。首次运行可能下载 Python 3.12、依赖和权重。在仓库根目录运行以下命令，替换输入路径，使用新的输出目录。

```bash
bash skills/rea-song/scripts/make.sh "$HOME/Music/song.wav" "$PWD/out/pop" pop
bash skills/rea-song/scripts/make.sh "$PWD/mix.wav" "$PWD/out/band" scene \
  --scene "$PWD/stems/scene.json" --title "湖畔夜场"
```

在配有 Swift 工具链的 macOS 14 或更高版本上，可在命令末尾加 `--mac` 构建本机临时签名的 App。

```bash
bash tests/smoke.sh
REA_TEST_MODELS=1 bash tests/smoke.sh
```

第一条使用程序生成的测试信号验证 `scene` 和 `layers`。第二条额外测试两个分离模型。在 Mac 上给测试命令追加 `--mac` 可检查构建和模拟转头。

</details>

音频处理在本机完成。网页和 App 内嵌可播放音频，分享前请确认授权范围。技能包不含歌曲、采样库、模型权重或预编译 App。

---

<p align="center"><a href="docs/brand/rea-song-1024.png"><img src="skills/rea-song/assets/rea-song.png" width="76" height="76" alt="REA-SONG"></a><br><strong>应用图标</strong>　<a href="docs/brand/rea-song-1024.png">PNG 1024</a>　·　<a href="skills/rea-song/scripts/native/AppIcon.icns">macOS ICNS</a>　·　<a href="https://github.com/A1aZ/rea-song/releases/latest/download/rea-song-icons.zip">全套图标 ZIP</a></p>

<p align="center"><a href="skills/rea-song/SKILL.md">技能定义</a>　·　<a href="skills/rea-song/THIRD_PARTY.md">第三方组件</a>　·　<a href="tests/smoke.sh">本地测试</a>　·　<a href="https://github.com/A1aZ/rea-song/releases">版本历史</a></p>
