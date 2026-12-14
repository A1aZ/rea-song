# REA-SONG

戴上耳机，走进一首歌。REA-SONG 是一个 Codex Skill，把本地音频或分轨做成可以自由走动的 3D 音乐厅。走近吉他、绕到鼓手背后，或升到舞台上方，画面和听到的声音会一起变化。

**[下载技能包](https://github.com/A1aZ/rea-song/releases/latest/download/rea-song.zip)** · [技能说明](skills/rea-song/SKILL.md) · [分轨与站位](skills/rea-song/references/scene.md) · [器乐重制](skills/rea-song/references/remake.md)

![六组声源的 3D 舞台，前排是两把吉他和主唱，后排是打击乐、鼓组与贝斯](docs/stage.png)

*播放器实机截图。演示使用临时生成的测试信号。*

## 安装到 Codex

把下面这句话发给 Codex 即可安装发布版。

```text
请用 $skill-installer 安装 https://github.com/A1aZ/rea-song/tree/v1.0.0/skills/rea-song
```

也可以下载上方 ZIP 并解压，把整个 `rea-song` 文件夹放在 `~/.codex/skills/` 下，确认能看到 `~/.codex/skills/rea-song/SKILL.md`。如果设置了 `CODEX_HOME`，使用该目录下的 `skills/`。安装后重启 Codex。

构建需要 Bash、[uv](https://docs.astral.sh/uv/)、[FFmpeg 和 ffprobe](https://ffmpeg.org/download.html)。室内乐模式还需要 curl。首次运行可能下载 Python 3.12、依赖和所选模式的模型权重。生成 Mac 版需要 macOS 14 或更高版本及 Swift 工具链。

## 试一首歌

附上你有权使用的音频或分轨，任选下面一种用法。

> 用 $rea-song 把这首歌做成 3D Live 舞台。我想从观众席走到鼓手身边，再单独听贝斯。给我离线网页。

> 用 $rea-song 保留原唱，按原曲时间轴用实录采样重演全部器乐。把两把吉他分放左右，交付可漫游舞台、纯伴奏和分轨。

第二种做法需要听辨、编谱、准备合适的采样和混音。技能附有采样演奏与混音校验工具。实际可还原的细节取决于录音和可用音源，自动分离的人声也可能带有串音。

## 怎么听

| 想做什么 | 操作 |
| --- | --- |
| 走上舞台 | 点击地面或乐器，或按 WASD / 方向键 |
| 换个角度 | 拖动画面环顾，Q / E 转身，T / F 升降，R 复位 |
| 听清一个声部 | 点名称独奏，再点恢复合奏。在混音面板里单独调节音量 |
| 自动漫游 | 点「自动漫游」。按空格暂停音乐和行走 |
| 调整乐器站位 | 进入俯视图，拖动乐器、耳机或方向箭头 |

`index.html` 包含模型、贴图和压缩音频，可在桌面浏览器离线打开。Live 舞台使用 Web Audio HRTF 模拟空间位置，声像参考模式依据左右声道估算，立体声模式播放固定全混。没有 WebGL 时使用俯视图。

Mac 版是本机临时签名的独立播放器。佩戴支持运动检测的 AirPods，开启「头部追踪」，允许访问运动数据，面向屏幕点「重置方位」。网页支持手动转向。

## 从命令行构建

在仓库根目录执行，替换音频路径并为每次构建指定新的输出目录。按需在命令末尾加 `--mac`。

```bash
bash skills/rea-song/scripts/make.sh "$HOME/Music/song.wav" "$PWD/output/my-stage" pop --title "我的舞台"
```

| 模式 | 适合的输入 | 结果 |
| --- | --- | --- |
| `pop` | 一首流行歌曲 | HTDemucs 估计人声、鼓、贝斯和其他伴奏 |
| `chamber` | 弦乐与木管为主的录音 | SynthSOD 模型估计小提琴、中提琴、木管和低弦 |
| `layers` | 电子、环境音乐或希望免模型构建的音频 | 按声学特征分为四层 |
| `scene` | 已对齐的 2–6 组分轨和对应全混 | 使用自定义乐器、位置和选段 |

```bash
bash skills/rea-song/scripts/make.sh "/path/to/mix.wav" "$PWD/output/band" scene \
  --scene "/path/to/scene.json" --title "湖畔夜场"
```

## 文件与隐私

分离和渲染脚本在本机处理音频。生成的网页和 App 内含可播放的音频，分享时请留意音乐与录音的授权范围。发布包只含技能、脚本、模板和通用资源，不含歌曲、采样库或模型权重。

- [第三方组件与来源](skills/rea-song/THIRD_PARTY.md)
- [本地测试](tests/smoke.sh) 使用程序生成的测试音。运行 `bash tests/smoke.sh` 检查分轨场景和声学分层。使用 `REA_TEST_MODELS=1 bash tests/smoke.sh` 可增加两种分离模型测试。Mac 上可附加 `--mac` 检查 App 构建与模拟转头。

---

**English** · REA-SONG is a Codex skill for building a walkable 3D concert from a local song or synchronized stems. Download the [skill ZIP](https://github.com/A1aZ/rea-song/releases/latest/download/rea-song.zip), extract the `rea-song` folder into `~/.codex/skills/`, and restart Codex. Install uv and FFmpeg, then attach your audio and ask `$rea-song` to create an offline 3D stage. Optional AirPods head tracking requires the locally built macOS player.
