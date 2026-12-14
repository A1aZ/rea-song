<p align="center"><a href="README.md">简体中文</a>　·　<b>日本語</b>　·　<a href="README.en.md">English</a></p>

<p align="center"><img src="docs/brand/hero.png" width="100%" alt="REA-SONG · Spatial audio for Codex"></p>

<h1 align="center">ヘッドホンで、曲の中を歩こう</h1>

<p align="center">手元の曲やステムから、自由に歩ける 3D ステージを Codex で作れます。<br>客席からギターのそばへ、そしてドラムの後ろへ。位置や向きで音の聞こえ方が変わります。</p>

<p align="center"><a href="https://github.com/A1aZ/rea-song/releases/latest/download/rea-song.zip"><b>スキルをダウンロード ↗</b></a>　·　<a href="https://github.com/A1aZ/rea-song/releases/tag/v1.1.0">v1.1.0</a>　·　<a href="LICENSE">MIT</a>　·　<a href="docs/ja/scene.md">ステムの配置</a>　·　<a href="docs/ja/remake.md">伴奏の再制作</a></p>

<p align="center"><a href="docs/stage.png"><img width="100%" alt="湖畔のステージでナイロン弦ギターに近づく様子" src="docs/tour.webp"></a><br><sub>テスト信号で動かしたプレーヤーのデモ。クリックで高解像度の静止画を表示</sub></p>

## 最初のステージを作る

> [!TIP]
> Codex では、モデルに **GPT-6.3 Astra**、推論レベルに **Ultra** をおすすめします。特に曲全体の耳コピ、伴奏の再制作、ステージの配置をまとめて行う場合に向いています。Ultra が表示されない場合は、選択できる最高レベルをお試しください。[モデルと推論レベルの設定](https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt)

**1　スキルをインストールする**　次の一文を Codex に送り、インストール後に Codex を再起動します。

```text
$skill-installer を使って https://github.com/A1aZ/rea-song/tree/v1.1.0/skills/rea-song をインストールしてください。
```

手動で入れる場合は [rea-song.zip](https://github.com/A1aZ/rea-song/releases/latest/download/rea-song.zip) を展開し、`rea-song` フォルダごと `~/.codex/skills/` に置きます。`CODEX_HOME` を指定している場合は、その中の `skills/` を使います。

**2　音源を添付する**　利用許諾のある音源を選び、どこで聴きたいかを Codex に伝えます。

> $rea-song で、この曲をオフラインで聴ける 3D ステージにしてください。ボーカルを中央に、ドラムを奥に置いてください。客席からステージに上がって、ベースだけを聴いてみたいです。

**初期設定では、すべての楽器パートを作り直します。** 「3D ステージにして」と頼むだけで、原曲の歌声、ハモリ、タイミングを残し、原曲のアレンジを耳で聴き取って採譜します。各パートは実際の楽器を録音したサンプルか新録の演奏で再現します。インスト曲には歌声を加えません。

**3　ヘッドホンで聴く**　生成された `index.html` を開き、スペースキーで再生します。床をクリックして歩き、画面をドラッグして向きを変えます。ドラムに背を向けてから、振り返ってみてください。音の方向や距離感、響きが変わります。

## ステージで鳴らす音

[再制作ガイド](docs/ja/remake.md)に沿って採譜、音源選び、ミックスを行い、新しいステレオミックスと同期したステムを [`scene`](docs/ja/scene.md) に渡します。ステムを添付しただけでも、標準の再制作手順が適用されます。分離した歌声には楽器音が残る場合があります。ステージの奥行きはシミュレーションです。

必要なサンプルが見つからない場合は、ほかの実録音源を探し、それでも不足するパートをお知らせします。元の伴奏やシンセの音で代用するのは、利用者が了承した場合に限ります。個別に再現した効果音は制作記録に明記します。

### 原曲や手元のステムをそのまま聴くには

元の伴奏を残したい場合や、指定したステムをそのまま使いたい場合は、その旨を伝えてください。パートの分離、空間オーディオの試聴、既存プレーヤーの調整だけを指定した場合も、その作業に限って進めます。

> $rea-song で、添付したステムをそのまま 3D ステージに配置してください。ステレオ再生には手元のミックスを使ってください。

| 指定できる音源と試聴方法 | モード | ステージ上のパート |
| --- | --- | --- |
| 指定したステムとミックス | [`scene`](docs/ja/scene.md) | 2〜6 組の音源。楽器、配置、曲の区間を指定可能 |
| ポップスの完成音源 | `pop` | HTDemucs がボーカル、ドラム、ベース、その他の伴奏を推定 |
| 弦楽器と木管楽器が中心の録音 | `chamber` | SynthSOD モデルがバイオリン、ビオラ、木管、低弦を推定 |
| 電子音楽や環境音 | `layers` | 周波数、音の立ち上がり、左右の音量から 4 層に分解。モデルは不要 |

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

新しいミックスとステムを用意してから、ステージを作成します。

```bash
bash skills/rea-song/scripts/make.sh "$PWD/mix.wav" "$PWD/out/band" scene \
  --scene "$PWD/stems/scene.json" --title "湖畔のライブ"
```

元の録音を空間オーディオで手早く試聴したい場合は、以下のコマンドでパートを分離します。この処理では楽器の再演は行いません。

```bash
bash skills/rea-song/scripts/make.sh "$HOME/Music/song.wav" "$PWD/out/pop" pop
```

Swift ツールチェーンを備えた macOS 14 以降では、末尾に `--mac` を付けるとローカルでアドホック署名したアプリを作成できます。

```bash
bash tests/smoke.sh
REA_TEST_MODELS=1 bash tests/smoke.sh
```

最初のコマンドはテスト信号を使って `scene` と `layers` を検証します。次のコマンドでは 2 種類の分離モデルもテストします。Mac で末尾に `--mac` を付けるとアプリのビルドと頭の動きのシミュレーションを確認できます。

</details>

音声はローカルで処理します。出力ページとアプリには再生可能な音声が含まれるため、共有前に利用許諾の範囲を確認してください。楽曲、サンプル音源集、モデルの重み、ビルド済みアプリはスキルに同梱していません。

## ライセンス

REA-SONG 独自のコードとドキュメントには [MIT ライセンス](LICENSE) が適用されます。名称やロゴの商標権は含まれません。第三者のコンポーネント、モデルの重み、サンプル音源、楽曲にはそれぞれの利用条件が適用されます。[ライセンスの詳細](skills/rea-song/THIRD_PARTY.md)

---

<p align="center"><a href="skills/rea-song/SKILL.md">スキル定義</a>　·　<a href="skills/rea-song/THIRD_PARTY.md">サードパーティ製品</a>　·　<a href="tests/smoke.sh">テスト</a>　·　<a href="https://github.com/A1aZ/rea-song/releases">リリース履歴</a></p>
