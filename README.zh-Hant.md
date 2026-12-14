<p align="center"><a href="README.md">简体中文</a>　·　<b>繁體中文</b>　·　<a href="README.en.md">English</a>　·　<a href="README.ja.md">日本語</a></p>

<p align="center"><img src="docs/brand/hero.png" width="100%" alt="REA-SONG · Spatial audio for Codex"></p>

<h1 align="center">戴上耳機，走進一首歌</h1>

<p align="center">用 Codex 把電腦裡的錄音或分軌做成能自由走動的 3D 舞台。<br>從觀眾席走近小提琴，再繞到鼓組後方，聽聽每個聲部的方向、距離和音量如何改變。</p>

<p align="center"><a href="https://github.com/A1aZ/rea-song/releases/download/v1.3.1/rea-song.zip"><b>下載技能包 ↗</b></a>　·　<a href="https://github.com/A1aZ/rea-song/releases/tag/v1.3.1">v1.3.1</a>　·　<a href="LICENSE">MIT</a>　·　<a href="skills/rea-song/references/scene.md">分軌設定（簡中）</a>　·　<a href="skills/rea-song/references/remake.md">樂器重製（簡中）</a></p>

<p align="center"><a href="docs/stage.png"><img width="100%" alt="Studio 淺色舞台，17 個聲部依樂器分排" src="docs/stage.png"></a><br><sub>17 軌測試場景 · 點擊查看大圖</sub></p>

## 從一首歌開始

> [!TIP]
> 整首歌的聽寫、重製和編排需要反覆比對。如果 Codex 提供 **GPT-6.3 Astra**，建議搭配 **Ultra** 推理強度。沒有 Ultra 時可選目前最高的等級。[模型與推理強度設定](https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt)

**1　安裝技能**　把這行傳給 Codex，安裝後重新啟動。

```text
請用 $skill-installer 安裝 https://github.com/A1aZ/rea-song/tree/v1.3.1/skills/rea-song
```

也可以解壓縮 [rea-song.zip](https://github.com/A1aZ/rea-song/releases/download/v1.3.1/rea-song.zip)，把整個 `rea-song` 資料夾放進 `~/.codex/skills/`。若已自訂 `CODEX_HOME`，請放入該目錄下的 `skills/`。

**2　附上有權使用的音檔**　試試這樣說。

> 用 $rea-song 做一個離線 3D 舞台。人聲放中間，鼓組排在後方。先讓我試聽副歌前後 15 秒的重製版，保留可以單獨聽的貝斯聲部。

**3　戴上耳機試聽**　開啟產生的 `index.html`，按空白鍵播放。點地面就能走動，拖曳畫面可以轉身。在右上角的混音面板可以切換繁體中文、简体中文、English 和日本語。

## 選擇音源

**預設保留原唱、和聲與時間軸，重製所有樂器聲部。** Codex 先聽寫各聲部，再用實際錄製的樂器取樣或新錄演奏重現原曲編排。純器樂作品不加人聲。自然演奏處理會依照樂譜與取樣的起音調整連奏、重複音和樂句力度。試聽時先將原版和重製版的響度調到相近，再比較同一段的進拍和尾音。

分離出來的人聲可能夾帶伴奏，聽寫的音符和推估的位置也可能有誤差。找不到合適的取樣時會先說明，未經同意不會改用合成音色或沿用原伴奏。另行重建的音效會註明來源。[樂器重製與試聽指南（簡體中文）](skills/rea-song/references/remake.md)

若希望直接使用手邊的錄音，請明確指定「保留原伴奏」「直接用這些分軌」或「快速試聽空間音訊」。

| 素材或需求 | 模式 | 用途 |
| --- | --- | --- |
| 同步分軌和完整混音 | `scene` | 將既有版本或重製版打包成播放器 |
| 流行歌曲試聽 | `pop` | HTDemucs 估算人聲、鼓、貝斯及其他伴奏 |
| 弦樂與木管試聽 | `chamber` | SynthSOD 估算小提琴、中提琴、木管和低音弦樂 |
| 電子或環境音樂試聽 | `layers` | 依頻率、起音與左右聲道能量分成四層 |

## 從二重奏到交響樂團

預設的淺色 **Studio** 依 **2–30 條獨立分軌** 安排位置。每件樂器和每條聲部曲線隨對應分軌起伏。第一、第二小提琴可以各自獨奏。多人聲部的席數用台面標記呈現，增加席數不會複製音訊。

<p align="center"><a href="docs/orchestra.png"><img width="100%" alt="寬螢幕樂團配置" src="docs/orchestra.png"></a><br><sub>30 條獨立分軌 · 寬螢幕視角 · 使用合成測試音</sub></p>

| 想做什麼 | Studio 操作 |
| --- | --- |
| 切換聲部曲線和 3D 舞台 | `1` 切到曲線，`2` 回舞台。也可以在面板中切到平面樂器圖 |
| 自由走動 | `W A S D` 或方向鍵移動，`Q E` 轉身，`T F` 升降，`R` 重設位置 |
| 靠近樂器或獨奏 | 點樂器靠近，長按獨奏。`N` 切換名稱顯示，點名稱獨奏，再點恢復 |
| 調音量、選段、循環 | 開啟右上角面板。關閉空間音訊即可比較固定的立體聲混音 |
| 讓鏡頭帶路 | 「導演」隨段落和樂器進場切換鏡頭。「漫遊」連續瀏覽舞台。拖曳畫面可恢復手動控制 |

<p align="center"><a href="docs/tour.webp"><img width="100%" alt="自動漫遊示範" src="docs/tour.webp"></a><br><sub>播放器自動漫遊畫面</sub></p>

網頁支援離線播放。沒有 WebGL 時可以使用平面檢視。長曲或大型編制建議先用電腦試聽。Mac 版搭配支援動作感測的 AirPods，授權後即可開啟頭部追蹤，面向螢幕重設方位。

## 匯出影片

> 用 $rea-song 把副歌剪成 15 秒的導演模式影片。直式用繁體中文、橫式用英文、正方形用日文，各留一張封面。

Studio 可匯出橫式 16∶9、直式 9∶16 和正方形 1∶1 的 MP4，支援與播放器相同的四種語言。影片保留沿鏡頭路線聆聽的雙耳空間音效。想自由走動，請開啟播放器。

<details>
<summary><b>在本機用指令列算繪、打包及匯出</b></summary>

從儲存庫根目錄執行。需要 Bash、[uv](https://docs.astral.sh/uv/)、[FFmpeg 和 ffprobe](https://ffmpeg.org/download.html)。`chamber` 另需 curl，匯出影片需 Chrome 或 Chromium。首次執行可能會下載 Python 3.12、相依套件或模型權重。以下步驟可獨立使用，請代換範例路徑並選擇新的輸出位置。影片範例需使用長度至少 15 秒的樂曲。

**用實錄取樣重製單件樂器音軌**　先準備包含音符和本機取樣對照表的樂譜 JSON。`--style` 可選 `auto`、`symphonic`、`pop`、`rock`、`jazz` 或 `rap`。逐音報告可協助檢查起音、連斷奏和長度不足的取樣。

```bash
WORK="$HOME/Music/session"
uv run --quiet --no-project --python 3.12 --script skills/rea-song/scripts/perform.py \
  "$WORK/strings.json" "$WORK/strings-preview.wav" \
  --style auto --report "$WORK/strings-preview.json"
```

**打包**　準備完整混音和[輸入場景（簡體中文）](skills/rea-song/references/scene.md)中指定的同步分軌。`make.sh` 負責建立舞台或快速分離試聽。Studio 的 `--lang` 可選 `zh-Hans`、`zh-Hant`、`en`、`ja`。改用 `--theme lake` 可產生經典夜湖播放器。具備 Swift 工具鏈的 macOS 14 以上版本可加上 `--mac` 建立臨時簽署的 App。

```bash
WORK="$HOME/Music/session"
bash skills/rea-song/scripts/make.sh "$WORK/mix.wav" "$WORK/stage" scene \
  --scene "$WORK/scene.json" --theme studio --lang zh-Hant
```

**匯出影片和封面**　請使用 Studio 的 `index.html` 和打包時的原始 `scene.json`。輸出資料夾中同名的摘要沒有音檔路徑。橫式和正方形可以分別改用 `1920x1080` 和 `1080x1080`。[影片參數（簡體中文）](skills/rea-song/references/film.md)

```bash
WORK="$HOME/Music/session"
uv run --quiet --no-project --python 3.12 --script skills/rea-song/scripts/film.py \
  "$WORK/stage/index.html" --scene "$WORK/scene.json" \
  --out "$WORK/clip.mp4" --cover "$WORK/cover.png" \
  --start 0 --duration 15 --size 1080x1920 --fps 30 --lang zh-Hant
```

</details>

音訊算繪、打包和影片匯出都在本機執行。網頁、App 和影片含有可播放的音訊，分享前請確認授權範圍。技能包不含歌曲、取樣庫、模型權重或預先編譯的 App。

原創程式碼和文件採用 [MIT 授權條款](LICENSE)。專案名稱和標誌的商標權不在授權範圍內。第三方元件、取樣、模型權重和音樂各自適用原有[授權條款](skills/rea-song/THIRD_PARTY.md)。

<p align="center"><a href="skills/rea-song/SKILL.md">技能定義</a>　·　<a href="skills/rea-song/THIRD_PARTY.md">第三方元件</a>　·　<a href="tests/smoke.sh">本機測試</a>　·　<a href="https://github.com/A1aZ/rea-song/releases">版本紀錄</a></p>
