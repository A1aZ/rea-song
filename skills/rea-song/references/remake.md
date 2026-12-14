[REA-SONG](https://github.com/A1aZ/rea-song)　/　**简体中文** · [日本語](https://github.com/A1aZ/rea-song/blob/main/docs/ja/remake.md) · [English](https://github.com/A1aZ/rea-song/blob/main/docs/en/remake.md)

# 保留原唱，重新演奏器乐

## 默认使用真实音源

- 默认保留原唱、调性、曲式、速度变化、节奏重音、主要旋律和演奏语气。已有乐谱、MIDI 或事件表时，按新音源的力度与奏法调整。纯器乐曲跳过人声步骤。
- 逐段清点鼓、贝斯、内声部、前奏、间奏、过门和装饰音。每个器乐声部都要能追溯到真实乐器录音采样的新演奏，或本次新录的演奏。MIDI 只记录演奏事件，需核实最终渲染使用的样本。
- 原曲、消音伴奏、分离器乐及其混响只供分析，不得混入新伴奏。非器乐环境声和特殊音效单独重建并注明来源，使用合成效果时与器乐分开列明。缺少实录音色时先寻找同类可用采样。仍不可得时报告缺口，按用户明确选择处理替代音色。
- 在工程中为每个声部记录对应谱面、样本或录音来源及输出文件。交付时注明估编、分离串音和未完成项。只有全曲器乐都经核验才标为「全曲真实音源重制」。

## 锁定时间轴与人声

以下命令从技能根目录执行，变量使用绝对路径。`SONG` 是输入录音，`WORK` 是工程目录，`STEMS` 存放最终分轨和场景配置。将临时分离轨另存到 `$WORK/analysis`。

1. 将原始录音解码为工程时钟，默认 44.1 kHz 立体声。以解码后的实际帧数 N 为准，保留前后静音。将事件按绝对时间映射到 `round(t × 44100)`，避免按小节迭代取整累积漂移。
2. 纯器乐曲跳过这一步。优先使用用户给出的同版干净人声。只有成品时，执行 `bash scripts/pop/separate.sh "$SONG" "$WORK/analysis"`，从输出取 `vocals.wav`。保留主唱、和声、叠唱、呼吸及尾音，逐段听辨，确认无人声的间隙才做短淡化和降漏。保持音高、时长与对齐，不替换唱者。核对后将人声导出为 `$STEMS/vocal.wav`。
3. 逐段记录实际入拍、速度、调性、和声、鼓点、贝斯根音及装饰、旋律、声部问答和音效。结合波形、频谱、瞬态和慢速回放交叉核对。自由速度序奏单独标点，节拍稳定后才使用网格。在主歌、副歌、间奏和尾部对照原曲时间轴查漂移。将可听的段落起点写入场景 `sections`。
4. 在工程中保留每声部可编辑的谱面或事件表，必要时导出含变速及音轨名的 MIDI。不要把自动检测的首个猜测直接用到全曲。

## 真实音源与演奏

先查工程及本机可用素材。无本地音源时，按实际编制查找可用的实录库，核对所选版本的许可、文件格式及采样音高映射。可从 [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) 查弦乐与铜管、定音鼓，从 [Virtuosity Drums](https://versilian-studios.com/virtuosity-drums/) 查多麦克风鼓组，从 [Swagbass](https://github.com/sfzinstruments/karoryfer.swagbass) 查指弹电贝斯。把所用子集、来源链接、版本、校验值与许可记录放在工程里。仅在许可允许时打包样本。用户音频无需上传，技能不内置采样库。

- 弦乐和铜管按长短句切换长弓、跳弓、短吐和持续音。用真实力度层、音色变化和声部渐强塑造乐句。相邻重复音轮换采样，避免同一次录音机械重复。
- 鼓分开底鼓、军鼓、踩镲开合、落镲与填充。保持多麦克风相位关系，控制近场、顶置及房间的比例。需分别定位时额外导出不含镲片的鼓身与两条镲片轨。
- 贝斯核对指法可达性、根音、闷音、松弦和移指衔接。检查低频与底鼓的叠加。特殊效果单独拟音或合成，保留参数。
- 用真实采样重新演奏时，以「实录采样演奏」标注。只有真人重新录制整曲才能写现场实录。

## 用本地采样演奏一轨

已有 DAW、SFZ 或专用演奏器可直接使用。轻量场景可以按每件乐器一个 JSON 调用 `scripts/perform.py`。这是谱面渲染工具，需要先听辨和写谱。以下为格式示意，路径、长度、音符与映射均换成本次工程的数据。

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

`duration` 填整首长度 N / 44100，`at`、`length`、采样头裁切 `trim` 的单位均为秒。`root` 与 `note` 采用 MIDI 音号，核对库的八度编号。`art` 匹配奏法，`velocity` 取 1–127。按最近音高、最近力度层和同组轮换选样。最大移调 `max_shift` 默认 4 个半音，鼓件建议用单独奏法和 0。样本和音符可用 `gain_db` 微调。结果为 44.1 kHz 立体声浮点 WAV。检查渲染报告里的衰减和过短样本，持续音不足时换长采样或专用演奏器。

## 验证与交付

1. 将新器乐和独立音效分轨求和得到纯伴奏。有原唱时再加入人声，得到完整混音。把增益、自动化和效果返回落实到分轨，保留同增益、无独立母带处理的检查版。单独保存正式母带。检查全曲峰值、真峰值、响度、单声道兼容性、人声清晰度及尾音。可用 `ffmpeg -hide_banner -nostats -i "$MIX" -af ebur128=peak=true -f null -`。
2. 在隔离目录中只提供谱面、实录采样或新录演奏、独立音效、渲染脚本和混音参数，断开原曲、分离器乐及人声输入，离线重建纯伴奏并核对 PCM 或差分。确认工程没有依赖原歌路径。保留依赖与随机种子，便于复现。
3. 以下命令用于含人声的单位增益检查版，列全所有器乐和音效。纯器乐曲直接比较器乐和音效分轨之和与全混检查版，无需添加占位人声。也可在 `--vocal` 后列多条人声。脚本检查立体声 WAV、采样率、长度、峰值和两次求和的残差。默认每声道残差 RMS 不高于 −100 dBFS，样本峰值不高于 −80 dBFS。独立限制器、压缩或归一化会破坏等式。此检查不能证明录音来源或人声无串音。

```bash
uv run --quiet --no-project --python 3.12 --script scripts/check_mix.py \
  --mix "$WORK/full.wav" --instrumental "$WORK/backing.wav" \
  --vocal "$STEMS/vocal.wav" --stem "$STEMS/strings.wav" "$STEMS/bass.wav" "$STEMS/drums.wav" \
  --rate 44100 --frames "$N"
```

4. 换音源时选有代表性的演奏片段做等响度 A/B。起点用本曲秒数，下面的 `A`、`B` 指两处起点。每组先旧后新，默认各 5 秒。两段统一到约 −17 LUFS，若峰值过高则成对降低。

```bash
uv run --quiet --no-project --python 3.12 --script scripts/compare.py \
  "$OLD_BACKING" "$NEW_BACKING" --at "$A" "$B" --length 5 --out "$WORK/comparison.wav"
```

5. 按用户指定范围交付。完整重制工程包括全混、纯伴奏、同起点分轨、可编辑谱面或 MIDI、可重建工程和音源说明。默认保留 24 位 WAV，可另附便携试听版。做舞台时按 [场景配置](scene.md) 使用新素材，明确「立体声」播放的是哪一版。必要时附操作指南、真实舞台截图或录制的漫游短片，注明视频是固定视角路线，互动体验需打开播放器。
