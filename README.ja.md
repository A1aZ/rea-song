<p align="center"><a href="README.md">简体中文</a>　·　<b>日本語</b>　·　<a href="README.en.md">English</a></p>

<p align="center"><a href="docs/brand/rea-song-1024.png"><img src="docs/brand/hero.png" width="100%" alt="REA-SONG · Spatial audio for Codex"></a></p>

<h1 align="center">ヘッドホンで、曲の中を歩こう</h1>

<p align="center">手元の曲やステムから、自由に歩ける 3D ステージを Codex で作れます。<br>客席からギターのそばへ、そしてドラムの後ろへ。位置や向きで音の聞こえ方が変わります。</p>

<p align="center"><a href="https://github.com/A1aZ/rea-song/releases/latest/download/rea-song.zip"><b>スキルをダウンロード ↗</b></a>　·　<a href="https://github.com/A1aZ/rea-song/releases/tag/v1.0.1">v1.0.1</a>　·　<a href="docs/ja/scene.md">ステムの配置</a>　·　<a href="docs/ja/remake.md">伴奏の再制作</a>　·　<a href="https://github.com/A1aZ/rea-song/releases/latest/download/rea-song-icons.zip">アイコン集</a></p>

<p align="center"><a href="docs/stage.png"><img width="100%" alt="湖畔のステージでナイロン弦ギターに近づく様子" src="docs/tour.webp"></a><br><sub>テスト信号で動かしたプレーヤーのデモ。クリックで高解像度の静止画を表示</sub></p>

## 最初のステージを作る

**1　スキルをインストールする**　次の一文を Codex に送り、インストール後に Codex を再起動します。

```text
$skill-installer を使って https://github.com/A1aZ/rea-song/tree/v1.0.1/skills/rea-song をインストールしてください。
```

手動で入れる場合は [rea-song.zip](https://github.com/A1aZ/rea-song/releases/latest/download/rea-song.zip) を展開し、`rea-song` フォルダごと `~/.codex/skills/` に置きます。`CODEX_HOME` を指定している場合は、その中の `skills/` を使います。

**2　音源を添付する**　利用許諾のある音源を選び、どこで聴きたいかを Codex に伝えます。

> $rea-song で、この曲をオフラインで聴ける 3D ステージにしてください。ボーカルを中央に、ドラムを奥に置いてください。客席からステージに上がって、ベースだけを聴いてみたいです。

**3　ヘッドホンで聴く**　生成された `index.html` を開き、スペースキーで再生します。床をクリックして歩き、画面をドラッグして向きを変えます。ドラムに背を向けてから、振り返ってみてください。音の方向や距離感、響きが変わります。

## 音源に合わせて選ぶ

| 手元の音源 | モード | ステージ上のパート |
| --- | --- | --- |
| 頭出しをそろえたステムとミックス | [`scene`](docs/ja/scene.md) | 2〜6 組の音源。楽器、配置、曲の区間を指定可能 |
| ポップスの完成音源 | `pop` | HTDemucs がボーカル、ドラム、ベース、その他の伴奏を推定 |
| 弦楽器と木管楽器が中心の録音 | `chamber` | SynthSOD モデルがバイオリン、ビオラ、木管、低弦を推定 |
| 電子音楽や環境音 | `layers` | 周波数、音の立ち上がり、左右の音量から 4 層に分解。モデルは不要 |

### 歌声を残して伴奏を作り直す

> $rea-song で原曲のボーカルを残し、歌に合わせて生楽器のサンプル音源で伴奏を作り直してください。ナイロン弦とスチール弦のギターを左右に分け、新しいミックス、ステム、3D ステージを出力してください。

伴奏の再制作には、耳コピや編曲、音源の準備、ミックスが必要です。分離した歌声には楽器の音が残ることがあります。ステレオ録音だけでは元のステージの奥行きは特定できません。タイミングや各音の出所を確認する方法は[伴奏の再制作ガイド](docs/ja/remake.md)にまとめました。

## ステージを歩く

プレーヤーの表示は簡体字中国語です。下表には画面上のボタン名を併記しています。

| 操作 | 方法 |
| --- | --- |
| 移動と方向転換 | `W A S D` または矢印キーで移動、`Q E` で回転、`R` でリセット |
| 高さと配置の調整 | `T F` で上下に移動。「俯视图」（俯瞰図）で楽器やヘッドホン、向きを示す矢印をドラッグ |
| パートをソロで聴く | パート名をクリックしてソロにし、再度クリックして全体に戻す。「混音」（ミキサー）で音量を調整 |
| 自動で巡る | 「自动漫游」（自動ツアー）をクリック。スペースキーで一時停止と再開、ドラッグで手動に戻す |

Web 版はオフラインで再生できます。WebGL が使えない場合は俯瞰図に切り替わります。Mac 版ではモーション検出対応の AirPods が使えます。モーションへのアクセスを許可して「头部追踪」（ヘッドトラッキング）を有効にし、画面に向かって「重置方位」（向きのリセット）を押します。

<details>
<summary><b>動作環境、コマンドライン、テスト</b></summary>

Bash、[uv](https://docs.astral.sh/uv/)、[FFmpeg と ffprobe](https://ffmpeg.org/download.html) が必要です。`chamber` には curl も必要です。初回に Python 3.12、依存パッケージ、モデルの重みをダウンロードすることがあります。リポジトリのルートで入力パスを書き換え、未作成の出力先を指定して実行します。

```bash
bash skills/rea-song/scripts/make.sh "$HOME/Music/song.wav" "$PWD/out/pop" pop
bash skills/rea-song/scripts/make.sh "$PWD/mix.wav" "$PWD/out/band" scene \
  --scene "$PWD/stems/scene.json" --title "湖畔のライブ"
```

Swift ツールチェーンを備えた macOS 14 以降では、末尾に `--mac` を付けるとローカルでアドホック署名したアプリを作成できます。

```bash
bash tests/smoke.sh
REA_TEST_MODELS=1 bash tests/smoke.sh
```

最初のコマンドはテスト信号を使って `scene` と `layers` を検証します。次のコマンドでは 2 種類の分離モデルもテストします。Mac で末尾に `--mac` を付けるとアプリのビルドと頭の動きのシミュレーションを確認できます。

</details>

音声はローカルで処理します。出力ページとアプリには再生可能な音声が含まれるため、共有前に利用許諾の範囲を確認してください。楽曲、サンプル音源集、モデルの重み、ビルド済みアプリはスキルに同梱していません。

---

<p align="center"><a href="docs/brand/rea-song-1024.png"><img src="skills/rea-song/assets/rea-song.png" width="76" height="76" alt="REA-SONG"></a><br><strong>アプリアイコン</strong>　<a href="docs/brand/rea-song-1024.png">PNG 1024</a>　·　<a href="skills/rea-song/scripts/native/AppIcon.icns">macOS ICNS</a>　·　<a href="https://github.com/A1aZ/rea-song/releases/latest/download/rea-song-icons.zip">一括ダウンロード</a></p>

<p align="center"><a href="skills/rea-song/SKILL.md">スキル定義</a>　·　<a href="skills/rea-song/THIRD_PARTY.md">サードパーティ製品</a>　·　<a href="tests/smoke.sh">テスト</a>　·　<a href="https://github.com/A1aZ/rea-song/releases">リリース履歴</a></p>
