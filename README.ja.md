<p align="center"><a href="README.md">简体中文</a>　·　<a href="README.zh-Hant.md">繁體中文</a>　·　<a href="README.en.md">English</a>　·　<b>日本語</b></p>

<p align="center"><img src="docs/brand/hero.png" width="100%" alt="REA-SONG · Spatial audio for Codex"></p>

<h1 align="center">ヘッドホンで、曲の中を歩こう</h1>

<p align="center">手元の曲やステムから、自由に歩ける 3D ステージを Codex で作れます。<br>客席からバイオリンのそばへ、そしてドラムの後ろへ。向きを変えると、音の方向や距離感、バランスが変わります。</p>

<p align="center"><a href="https://github.com/A1aZ/rea-song/releases/download/v1.3.0/rea-song.zip"><b>スキルをダウンロード ↗</b></a>　·　<a href="https://github.com/A1aZ/rea-song/releases/tag/v1.3.0">v1.3.0</a>　·　<a href="LICENSE">MIT</a>　·　<a href="docs/ja/scene.md">ステムの配置</a>　·　<a href="docs/ja/remake.md">伴奏の再制作</a></p>

<p align="center"><a href="docs/stage.png"><img width="100%" alt="17 パートを楽器ごとに配置した Studio ステージ" src="docs/stage.png"></a><br><sub>17 トラックのテストシーン · クリックで拡大</sub></p>

## 最初のステージを作る

> [!TIP]
> 曲全体の耳コピ、伴奏の再制作、ステージの配置には、Codex で選べる場合は **GPT-6.3 Astra** と推論レベル **Ultra** の組み合わせをおすすめします。Ultra が表示されない場合は、選択できる最高レベルをお試しください。[モデルと推論レベルの設定](https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt)

**1　スキルをインストールする**　次の一文を Codex に送り、インストール後に Codex を再起動します。

```text
$skill-installer を使って https://github.com/A1aZ/rea-song/tree/v1.3.0/skills/rea-song をインストールしてください。
```

手動で入れる場合は [rea-song.zip](https://github.com/A1aZ/rea-song/releases/download/v1.3.0/rea-song.zip) を展開し、`rea-song` フォルダごと `~/.codex/skills/` に置きます。`CODEX_HOME` を指定している場合は、その中の `skills/` を使います。

**2　使用許諾のある音源を添付する**　たとえば、こんなふうに頼んでみてください。

> $rea-song で、オフラインで聴ける 3D ステージを作ってください。ボーカルは中央、ドラムは奥に置いてください。まずサビの前後 15 秒を新しい伴奏で試聴したいです。ベースは単独で聴けるようにしてください。

**3　ヘッドホンで聴く**　生成された `index.html` を開き、スペースキーで再生します。床をクリックして歩き、画面をドラッグして向きを変えます。右上のミキサーで日本語、简体中文、繁體中文、English を切り替えられます。

## 音源を選ぶ

**初期設定では、原曲の歌声、ハモリ、タイミングを残し、すべての楽器パートを作り直します。** Codex が耳で聴き取って採譜し、生楽器の録音サンプルや新録の演奏で原曲のアレンジを再現します。インスト曲には歌声を加えません。自然な演奏に近づけるため、譜面とサンプルの立ち上がりに合わせて、音のつながりや同音の連打、フレーズの強弱を調整します。同じ箇所を同じくらいの音量で聴き比べ、音の入り方や余韻を確かめてください。

分離した歌声には伴奏が混じる場合があります。聴き取った音符や音源の位置には推定が含まれます。適切なサンプルが見つからないときは、合成音色や元の伴奏を使う前に確認します。別途作り直した効果音は出所を明記します。[伴奏の再制作と試聴](docs/ja/remake.md)

手元の録音をそのまま聴きたい場合は、「元の伴奏を残す」「このステムをそのまま使う」「空間オーディオで手早く試聴する」と指定してください。

| 素材や目的 | モード | 処理内容 |
| --- | --- | --- |
| 同期したステムとフルミックス | `scene` | 既存のミックスや再制作した音源をプレーヤーに収録 |
| ポップスの試聴 | `pop` | HTDemucs で歌声、ドラム、ベース、その他の伴奏を推定 |
| 弦楽器と木管楽器の試聴 | `chamber` | SynthSOD でバイオリン、ビオラ、木管、低弦を推定 |
| 電子音楽や環境音の試聴 | `layers` | 周波数、立ち上がり、左右の音量差で 4 層に分割 |

## デュオからオーケストラまで

明るい配色の **Studio** が標準です。**2〜30 本の独立したステム** に合わせて配置が変わり、楽器と曲線は対応するパートの音量に合わせて動きます。第 1・第 2 バイオリンも別々にソロにできます。複数席のパートは床の印で席数を示します。席を増やしても音源は 1 本のままです。

<p align="center"><a href="docs/orchestra.png"><img width="100%" alt="ワイド画面のオーケストラ配置" src="docs/orchestra.png"></a><br><sub>独立した 30 トラック · ワイド画面 · 合成テスト音を使用</sub></p>

| やりたいこと | Studio の操作 |
| --- | --- |
| 曲線と 3D ステージを切り替える | `1` で曲線、`2` でステージ。パネルから楽器の平面表示も選べます |
| 自由に移動する | `W A S D` または矢印キーで移動、`Q E` で方向転換、`T F` で上下移動、`R` でリセット |
| 楽器に近づく、ソロで聴く | クリックで接近、長押しでソロ。`N` で名前を表示し、名前のクリックでソロを切り替えます |
| 音量調整、曲中の移動、リピート | 右上のパネルを開きます。空間オーディオをオフにすると固定のステレオミックスを聴けます |
| カメラに任せる | 「演出」は曲の展開や楽器の入りに合わせて視点を切り替えます。自動ツアーはステージを連続して巡ります。ドラッグで手動操作に戻れます |

<p align="center"><a href="docs/tour.webp"><img width="100%" alt="自動ツアーのデモ" src="docs/tour.webp"></a><br><sub>プレーヤーの自動ツアー</sub></p>

ページはオフラインで再生できます。WebGL が使えない環境では平面表示を利用できます。長い曲や大編成の作品は、まずパソコンでお試しください。Mac 版はモーション検出対応の AirPods でヘッドトラッキングを使えます。モーションへのアクセスを許可し、追跡をオンにして、画面に向かって正面をリセットします。

## 動画を書き出す

> $rea-song で、サビの 15 秒を自動演出の動画にしてください。縦長は繁体字中国語、横長は英語、正方形は日本語で、それぞれカバー画像もお願いします。

Studio では横長（16∶9）、縦長（9∶16）、正方形（1∶1）の MP4 を、プレーヤーと同じ 4 言語で書き出せます。動画ではカメラの動きに沿ったバイノーラル音声を楽しめます。自由に歩くにはプレーヤーを開いてください。

<details>
<summary><b>コマンドラインで音源、プレーヤー、動画を作る</b></summary>

リポジトリのルートから実行します。Bash、[uv](https://docs.astral.sh/uv/)、[FFmpeg と ffprobe](https://ffmpeg.org/download.html) が必要です。`chamber` には curl、動画の書き出しには Chrome または Chromium も必要です。初回は Python 3.12、依存パッケージ、モデルの重みをダウンロードする場合があります。必要な手順を選び、例のパスを置き換えて、新しい出力先を指定してください。動画の例には 15 秒以上の曲を使います。

**録音サンプルで 1 パートを演奏する**　音符とローカルサンプルの対応表を含む JSON 楽譜を用意します。`--style` には `auto`、`symphonic`、`pop`、`rock`、`jazz`、`rap` が使えます。レポートで各音の立ち上がりやつながり、長さの足りないサンプルを確認できます。

```bash
WORK="$HOME/Music/session"
uv run --quiet --no-project --python 3.12 --script skills/rea-song/scripts/perform.py \
  "$WORK/strings.json" "$WORK/strings-preview.wav" \
  --style auto --report "$WORK/strings-preview.json"
```

**プレーヤーを作る**　フルミックスと、[入力シーン](docs/ja/scene.md)で指定した同期済みステムを用意します。`make.sh` はステージの作成や試聴用の音源分離に使います。Studio の `--lang` には `zh-Hans`、`zh-Hant`、`en`、`ja` が使えます。`--theme lake` を指定すると従来の湖畔ステージになります。Swift ツールチェーンのある macOS 14 以降では `--mac` を追加するとアドホック署名のアプリをビルドできます。

```bash
WORK="$HOME/Music/session"
bash skills/rea-song/scripts/make.sh "$WORK/mix.wav" "$WORK/stage" scene \
  --scene "$WORK/scene.json" --theme studio --lang ja
```

**動画とカバー画像を書き出す**　Studio の `index.html` と、ビルド時に入力した元の `scene.json` を使います。出力先の同名レポートには音源のパスがありません。横長には `1920x1080`、正方形には `1080x1080` を指定します。[動画の設定](docs/ja/scene.md#動画を書き出す)

```bash
WORK="$HOME/Music/session"
uv run --quiet --no-project --python 3.12 --script skills/rea-song/scripts/film.py \
  "$WORK/stage/index.html" --scene "$WORK/scene.json" \
  --out "$WORK/clip.mp4" --cover "$WORK/cover.png" \
  --start 0 --duration 15 --size 1080x1920 --fps 30 --lang ja
```

</details>

音源のレンダリング、プレーヤーの作成、動画の書き出しはローカルで行います。ページ、アプリ、動画には再生可能な音声が含まれます。共有前に権利をご確認ください。楽曲、サンプルライブラリ、モデルの重み、ビルド済みアプリはスキルに含まれません。

独自のコードと文書には [MIT ライセンス](LICENSE) が適用されます。プロジェクト名やロゴの商標権は含まれません。第三者のコンポーネント、サンプル、モデルの重み、音楽には[それぞれのライセンス](skills/rea-song/THIRD_PARTY.md)が適用されます。

<p align="center"><a href="skills/rea-song/SKILL.md">スキル定義</a>　·　<a href="skills/rea-song/THIRD_PARTY.md">サードパーティ製品</a>　·　<a href="tests/smoke.sh">ローカルテスト</a>　·　<a href="https://github.com/A1aZ/rea-song/releases">リリース履歴</a></p>
