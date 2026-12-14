# 流行歌曲分轨

在工具包根目录下运行以下两条命令。把 `song.mp3` 换成本机音频路径，并为每次运行选择新的输出目录。

```bash
bash scripts/pop/separate.sh "song.mp3" "stems"
uv run --python 3.12 scripts/render.py "song.mp3" --scene "stems/scene.json" --out "player"
```

需要 `uv` 和 `ffmpeg`。首次运行时，uv 会准备独立的 Python 3.12 环境。脚本会下载约 84 MB 的 HTDemucs 权重到 PyTorch 缓存并验证 SHA-256。音频解码和推理都在本机进行。依赖与权重齐备后，在命令前加 `UV_OFFLINE=1` 可离线运行。

分轨目录包含 `scene.json` 和四个 44.1 kHz 双声道浮点 WAV。人声、贝斯、鼓组之外的声音归入其他伴奏。合计每分钟约 85 MB。模型可能把整段室内乐归入其他伴奏。已有乐器分轨时，可直接给渲染器提供对应的场景文件。

模型采用 [Demucs 4.0.1](https://pypi.org/project/demucs/4.0.1/) 的 [HTDemucs 955717e8](https://github.com/facebookresearch/demucs/blob/main/demucs/remote/htdemucs.yaml)。上游项目采用 [MIT 许可](https://github.com/facebookresearch/demucs/blob/main/LICENSE)。工具包不内置模型权重。
