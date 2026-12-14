<p align="center"><b>简体中文</b>　·　<a href="README.ja.md">日本語</a>　·　<a href="README.en.md">English</a></p>

<p align="center"><img src="docs/brand/hero.png" width="100%" alt="REA-SONG · Spatial audio for Codex"></p>

<h1 align="center">戴上耳机，走进一首歌</h1>

<p align="center">用 Codex 把本地歌曲或分轨做成可以自由走动的 3D 舞台。<br>从观众席走到吉他旁边，再绕到鼓手身后，听每个声部怎样变化。</p>

<p align="center"><a href="https://github.com/A1aZ/rea-song/releases/download/v1.2.0/rea-song.zip"><b>下载技能包 ↗</b></a>　·　<a href="https://github.com/A1aZ/rea-song/releases/tag/v1.2.0">v1.2.0</a>　·　<a href="LICENSE">MIT</a>　·　<a href="skills/rea-song/references/scene.md">分轨配置</a>　·　<a href="skills/rea-song/references/remake.md">器乐重制</a></p>

<p align="center"><a href="docs/stage.png"><img width="100%" alt="在夜晚的湖畔舞台上走近尼龙弦吉他" src="docs/tour.webp"></a><br><sub>播放器漫游演示 · 使用合成测试音 · 点按查看高清截图</sub></p>

## 从一首歌开始

> [!TIP]
> 在 Codex 中，推荐选择 **GPT-6.3 Astra**，将推理强度设为 **Ultra**，尤其适合整曲扒谱、器乐重制和舞台编排。若未显示 Ultra，可选当前可用的最高档。[查看模型与推理强度设置](https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt)

**1　安装技能**　把这行发给 Codex，安装后重启。

```text
请用 $skill-installer 安装 https://github.com/A1aZ/rea-song/tree/v1.2.0/skills/rea-song
```

也可以解压 [rea-song.zip](https://github.com/A1aZ/rea-song/releases/download/v1.2.0/rea-song.zip)，将整个 `rea-song` 目录放进 `~/.codex/skills/`。自定义了 `CODEX_HOME` 时，使用该目录下的 `skills/`。

**2　附上音频**　选择有权使用的录音，试着告诉 Codex 你想站在哪儿。

> 用 $rea-song 把这首歌做成离线 3D 舞台。人声放在中间，鼓放在后排。我想从观众席走上台，再单独听贝斯。

**默认用真实音源重制全部器乐。** 只说「做个 3D 舞台」就可以。Codex 会保留原唱、和声和原曲时间轴，按原编配逐声部扒谱，用真实乐器的录音采样重新演奏或采用新录演奏。纯器乐作品不添加人声。

**3　戴上耳机**　打开生成的 `index.html`，按空格播放。点地面走动，拖动画面转身。试着背对鼓组，再转回来。方向、远近和房间反射会随你的位置变化。

## 舞台上用哪一版声音

默认按[真实音源重制指南](skills/rea-song/references/remake.md)准备谱面、采样和混音，再用 [`scene`](skills/rea-song/references/scene.md) 把新全混和同步分轨放上舞台。你附上的分轨可以帮助听辨和对齐。分离出的人声可能带有少量串音，舞台纵深为模拟。

缺少某件乐器的采样时，会先寻找合适的实录音源。仍有缺口会说明情况，未经你同意不会换成合成音色或沿用原伴奏。单独重建的环境声和特殊音效会注明来源。

### 想沿用已有录音时

直接说明「保留原伴奏」「直接用这些分轨」「只提取人声」「快速空间试听」或「只调已有舞台」，就会按指定范围处理。

> 用 $rea-song 直接把这些分轨放上舞台。立体声播放我给的全混，保留原伴奏。

| 指定的素材或试听方式 | 模式 | 舞台上会出现什么 |
| --- | --- | --- |
| 已对齐的分轨和全混 | [`scene`](skills/rea-song/references/scene.md) | 2–30 条独立分轨，可指定乐器、席数、位置和段落 |
| 流行歌曲快速试听 | `pop` | HTDemucs 估计的人声、鼓、贝斯与其他伴奏 |
| 弦乐与木管快速试听 | `chamber` | SynthSOD 模型估计的小提琴、中提琴、木管与低弦 |
| 电子音乐或环境音分层 | `layers` | 按频率、起音和左右能量分成的四层，无需模型 |

## 从二重奏到管弦乐团

[`scene`](skills/rea-song/references/scene.md) 支持 **2–30 条独立分轨**。第一、第二小提琴各有一轨，就能分开独奏。第一小提琴设为 6 席，台上会出现 6 把琴，混音里仍是一个推子。按实际声部保留分轨，别为了凑数合并或复制音频。

> 用 $rea-song 把这组分轨排成管弦乐团。第一小提琴 6 席，第二小提琴 4 席，木管在中间，铜管和打击乐在后排。

<p align="center"><a href="docs/orchestra.png"><img width="100%" alt="从观众席看弦乐、木管、铜管和打击乐的分排布局" src="docs/orchestra.png"></a><br><sub>17 声部 · 53 席 · 用测试信号生成的舞台预览 · 点击查看大图</sub></p>

## 舞台操作

| 想做什么 | 操作 |
| --- | --- |
| 行走和转身 | `W A S D` 或方向键移动，`Q E` 转身，`R` 复位 |
| 升降和改站位 | `T F` 升降。在「俯视图」里拖动乐器、耳机和方向箭头 |
| 显示或隐藏声部名称 | 3D 视图中按 `N`。名称隐藏时，仍可在「混音」里独奏各轨 |
| 单独听一个声部 | 点声部名独奏，再点恢复合奏。打开「混音」调整每轨音量 |
| 让播放器带路 | 点「自动漫游」。空格暂停或继续，拖动画面接管视角 |

网页可离线播放，缺少 WebGL 时切到俯视图。Mac 版支持带运动检测的 AirPods。允许访问运动数据后，打开「头部追踪」，面向屏幕点「重置方位」。

从 7 轨起，「混音」按乐器族分区。相机会从更高、更远的观众席起步，方便先看全景，再开启自动漫游。曲子越长、分轨越多，解码需要的内存越大，建议先在电脑上试听。

<details>
<summary><b>构建环境、命令行和测试</b></summary>

需要 Bash、[uv](https://docs.astral.sh/uv/)、[FFmpeg 与 ffprobe](https://ffmpeg.org/download.html)。`chamber` 还需 curl。首次运行可能下载 Python 3.12、依赖和权重。在仓库根目录运行以下命令，替换输入路径，使用新的输出目录。

新全混和分轨准备好后，用以下命令打包舞台。

```bash
bash skills/rea-song/scripts/make.sh "$PWD/mix.wav" "$PWD/out/band" scene \
  --scene "$PWD/stems/scene.json" --title "湖畔夜场"
```

若只想快速试听原录音，用以下命令分离并空间化。它会跳过器乐重制。

```bash
bash skills/rea-song/scripts/make.sh "$HOME/Music/song.wav" "$PWD/out/pop" pop
```

在配有 Swift 工具链的 macOS 14 或更高版本上，可在命令末尾加 `--mac` 构建本机临时签名的 App。

```bash
bash tests/smoke.sh
REA_TEST_MODELS=1 bash tests/smoke.sh
```

第一条使用程序生成的测试信号验证 `scene` 和 `layers`。第二条额外测试两个分离模型。在 Mac 上给测试命令追加 `--mac` 可检查构建和模拟转头。

用 Python 3 运行编制测试。以下命令会实际打包 2、6、7、17 和 30 轨工程。若已安装 Node.js、Playwright 和 Chromium 或 Chrome，可在命令前再加 `REA_TEST_BROWSER=1` 验证离线播放、分组独奏和窄屏布局。

```bash
REA_TEST_PACK=1 python3 tests/test_layout.py
```

</details>

音频处理在本机完成。网页和 App 内嵌可播放音频，分享前请确认授权范围。技能包不含歌曲、采样库、模型权重或预编译 App。

## 许可范围

REA-SONG 的原创代码和文档采用 [MIT 许可证](LICENSE)。该许可不授予项目名称和标志的商标权。第三方组件、模型权重、采样和音乐各自适用原有授权。详见[授权说明](skills/rea-song/THIRD_PARTY.md)。

---

<p align="center"><a href="skills/rea-song/SKILL.md">技能定义</a>　·　<a href="skills/rea-song/THIRD_PARTY.md">第三方组件</a>　·　<a href="tests/smoke.sh">本地测试</a>　·　<a href="https://github.com/A1aZ/rea-song/releases">版本历史</a></p>
