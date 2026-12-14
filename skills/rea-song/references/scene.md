[REA-SONG](https://github.com/A1aZ/rea-song)　/　**简体中文** · [繁體中文](https://github.com/A1aZ/rea-song/blob/main/README.zh-Hant.md) · [日本語](https://github.com/A1aZ/rea-song/blob/main/docs/ja/scene.md) · [English](https://github.com/A1aZ/rea-song/blob/main/docs/en/scene.md)

# 场景配置与试听

输入 `scene.json` 描述播放所需的音频文件。用和分轨同一版本、同一零点的全混作为命令的第一个参数。输出目录里的同名文件是核对报告，省略了素材路径。把输入配置随工程保留以便重建。

## 最小示例

```json
{
  "titles": {"zh-Hans":"人声与钢琴","zh-Hant":"人聲與鋼琴","en":"Vocal and piano","ja":"ボーカルとピアノ"},
  "description": "人声与钢琴分轨。现场纵深为模拟。",
  "tracks": [
    {"name": "人声", "path": "vocal.wav", "icon": "mic", "names": {"zh-Hans":"人声","zh-Hant":"人聲","en":"Vocal","ja":"歌声"}},
    {"name": "钢琴", "path": "piano.wav", "icon": "keys", "names": {"zh-Hans":"钢琴","zh-Hant":"鋼琴","en":"Piano","ja":"ピアノ"}}
  ]
}
```

把 `mix.wav`、`vocal.wav`、`piano.wav` 与输入 `scene.json` 放在同一目录。优先用同一起点、等长、保留前导静音和尾音的 WAV。编码时统一到 44.1 kHz。脚本只容许不超过 0.1 秒的末端补齐或截短以兼容编码差异。制作时应按采样帧精确对齐，脚本不会自动纠正内容错位。

在技能目录运行以下命令，替换工程路径，输出到新目录。默认生成浅色 Studio。打开 `stage/index.html` 即可离线试听。

```bash
WORK="$HOME/Music/session"
bash scripts/make.sh "$WORK/mix.wav" "$WORK/stage" scene \
  --scene "$WORK/scene.json" --title "人声与钢琴" --lang zh-Hans
```

## 管弦乐示例

下面用 7 条独立分轨排出 19 席。Studio 为每个声部显示一件乐器，多席声部用乐器前方的圆点标出席数。同一轨的所有席位共用音频、推子和独奏按钮。第一、第二小提琴有各自的录音时分轨放置。只有一条小提琴合奏录音时，用一轨 `violin` 配置 `seats`。

```json
{
  "tracks": [
    {"name": "第一小提琴", "path": "violin1.wav", "icon": "violin1", "seats": 6},
    {"name": "第二小提琴", "path": "violin2.wav", "icon": "violin2", "seats": 4},
    {"name": "中提琴", "path": "viola.wav", "icon": "viola", "seats": 3},
    {"name": "大提琴", "path": "cello.wav", "icon": "cello", "seats": 2},
    {"name": "长笛", "path": "flute.wav", "icon": "flute", "seats": 2},
    {"name": "圆号", "path": "horn.wav", "icon": "horn", "seats": 1, "family": "brass"},
    {"name": "定音鼓", "path": "timpani.wav", "icon": "timpani", "seats": 1}
  ]
}
```

## 配置字段

保留原始输入文件。打包器会在输出报告中写入 `ensemble` 标记及计算后的站位，自动排位时无需将这些字段写回输入。

| 顶层字段 | 用法 |
| --- | --- |
| `tracks` | 2–30 条同步分轨，每个声部一项。命令行单独传入立体声全混。 |
| `sections` | 可选的选段起点，例如 `[[0, "引子"], [12.5, "主题"]]`。按曲中的绝对秒数递增排列，全部早于结尾。 |
| `title`、`subtitle`、`description` | 命令行标题和副标题优先。未指定标题时用配置中的曲名，再缺省则用音频文件名。描述可注明音源、模拟位置、分离误差和合并情况。 |
| `titles`、`subtitles`、`labels` | Studio 按当前语言显示标题和副标题译文。用 `labels` 为选段等名称提供译文，例如 `{"引子":{"en":"Intro","ja":"前奏"}}`。 |

每轨必填 `name` 和 `path`，其余字段可选。

| 分轨字段 | 用法 |
| --- | --- |
| `name`、`path` | 名称尽量简短。相对路径从**输入 JSON 所在目录**开始解析。 |
| `names`、`role` | Studio 支持如上例的分轨译名。角色可填 `vocal`、`instrument` 或 `effect`。`mic` 默认为人声，其他图标默认为乐器。「纯伴奏」会关闭所有 `vocal` 轨。 |
| `icon`、`family` | 图标见下表，混合或未识别的声部可用默认的 `layer`。混音分组由图标推断，也可指定 `strings`、`woodwinds`、`brass`、`percussion`、`vocals`、`guitars`、`keys`、`rhythm` 或 `other`。 |
| `seats` | 表中范围内的整数，省略时按编制自动分配。 |
| `x`、`z` | 自动排位时都省略。手动时成对填写，`x` 向右增大（0.04–0.96），`z` 朝观众增大（0.08–0.9）。Studio 把深度接近的声部放在同一排弧形台阶上。 |
| `platform`、`radius` | 台高 0.08–2 米，半径 0.9–2.1 米。台间留出走道，位置重叠可能导致打包失败。 |
| `referencePan`、`referenceWidth` | 经典夜湖舞台的「声像参考」使用左右倾向（−1 左，0 居中，+1 右）及宽度（0–1）。 |
| `cymbals`、`cymbalPans` | 仅 `drums` 可用。`cymbals` 依次填写踩镲、落镲文件，例如 `["hat.wav","crash.wav"]`。Studio 将两轨合入鼓组。夜湖的「声像参考」分别测量两者的声像，可用 `cymbalPans` 按同一顺序给出两个 −1 到 +1 的值覆盖测量。 |

**要分别调节踩镲和落镲**，建议在 Studio 中使用 `hihat` 和 `crash` 两条独立分轨，并从鼓组配置中移除 `cymbals` 和 `cymbalPans`。无论选择哪种配置，鼓组主文件都应去掉已单列的镲片声音，避免叠加。

## 乐器与席数

| 乐器 | `icon` | 每轨席数 |
| --- | --- | --- |
| 弦乐 | `violin`、`violin1`、`violin2`、`viola`、`cello`、`contrabass` | 1–12 |
| 木管 | `flute`、`oboe`、`clarinet`、`bassoon` | 1–2 |
| 铜管 | `horn`、`trumpet`、`trombone`、`tuba` | 1–2 |
| 管弦打击乐 | `timpani`、`triangle`、`crash`、`bassdrum`、`snare`、`hihat` | 1 |
| 人声、吉他、键盘 | `mic`、`nylon`、`acoustic`、`keys` | 1 |
| 节奏与其他 | `bass`、`drums`、`perc`、`layer` | 1 |

`violin1` 和 `violin2` 为第一、第二小提琴，`contrabass` 为低音提琴。`nylon` 为尼龙弦吉他，`acoustic` 为钢弦木吉他，`perc` 为小打击乐。`tuba` 为大号，`hihat` 为踩镲，`crash` 可用于落镲或独立对镲。

省略 `seats` 时，按总轨数分配。弦乐列依次为第一小提琴、第二小提琴、中提琴、大提琴、低音提琴。

| 总轨数 | 弦乐各声部 | 每轨木管或铜管 |
| --- | --- | --- |
| 2–6 | 1 / 1 / 1 / 1 / 1 | 1 |
| 7–12 | 4 / 3 / 3 / 2 / 2 | 1 |
| 13–30 | 10 / 8 / 6 / 6 / 4 | 2 |

`violin` 与 `violin1` 的默认席数相同。独奏乐器可在该轨填写 `"seats": 1`。

## 舞台与试听

默认的 Studio 把声部安排在浅色阶梯舞台上。打开空间音频后，听音位置跟随镜头。关闭空间音频可对比固定立体声全混。普通录音只能帮助估计左右分布，实际乐器位置、高度、纵深和房间反射均为模拟，除非另有可信的测量资料。

- 在右上角的混音面板中切换简体中文、繁體中文、English 或日本語。用 `--lang zh-Hans`、`--lang zh-Hant`、`--lang en` 或 `--lang ja` 选择初始语言。曲名和声部等专名的译文由场景提供。
- 点地面走动，拖动画面环顾。`W A S D` 或方向键移动，`Q E` 转身，`T F` 升降，`R` 复位。点乐器靠近，再点返回。长按乐器可独奏。
- `N` 切换声部名称。点名称独奏，再点恢复合奏。小屏放不下全部名称时，可在混音面板查找各声部。双击推子恢复原音量。
- `1` 看声部曲线，`2` 回到舞台。混音面板还可切换平面乐器图。没有 WebGL 时可使用平面视图。
- 选「漫游」连续浏览舞台，选「导演」跟随乐器进场和段落变化。特写时其他声部仍会发声。拖动画面可接管镜头。空格暂停或继续，`H` 查看操作提示。
- 试听时核对各声部的进拍、尾音和选段跳转。用上面的两组小提琴测试独奏、静音和恢复，确认只影响对应声部。长曲或大编制解码需要较多内存，建议先在电脑上验证。

配有 Swift 工具链的 macOS 14 或更高版本可追加 `--mac` 构建本机临时签名的 App。使用支持运动检测的 AirPods 时，允许访问运动数据，开启头部追踪，面向屏幕重置方位。

如需经典夜湖及其俯视图编辑和「声像参考」，打包时用 `--theme lake`。夜湖会根据输入分轨左右声道的均方根电平和侧信号能量估计声像与宽度。新分轨已重新配器或居中时，可根据原始分轨、独奏片段或可靠的混音参数手动指定参考值。

## 视频与后续修改

用同一次构建的 Studio 播放器、原始 `scene.json` 和同步分轨导出视频。影片支持横屏、竖屏和方形，导出时选择四种语言之一。双耳音频跟随固定镜头路线，若要自由走动请打开播放器。选段、字幕、封面和验收方法见[导演模式与本地视频导出](film.md)。

重制伴奏见[实录采样重制](remake.md)。Studio 模板位于 `assets/studio/`，经典夜湖使用 `assets/stage.html`、`assets/stage.css`、`assets/stage.js` 和 `assets/live/`。调整模板后重新构建。网页已嵌入 Three.js、模型和音频，可离线播放。
