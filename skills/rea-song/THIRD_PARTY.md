# 第三方组件与来源

## 随技能分发

- [Three.js r160](https://github.com/mrdoob/three.js/tree/r160) 用于三维渲染，包含 RoomEnvironment 与定制的 Reflector 效果。[本地打包文件](assets/live/three.bundle.js) 开头保留 Three.js 作者的 MIT 许可及版权声明，渲染时随代码写入网页。
- [Asteroid X-UMX](https://github.com/asteroid-team/asteroid/blob/fb565a4f8cfbd947ce55e6d4f8cc801c6689b797/asteroid/models/x_umx.py) 的本地推理适配见 [x_umx.py](scripts/chamber/x_umx.py)，附 [MIT 许可](scripts/chamber/LICENSE.asteroid) 与[署名](scripts/chamber/ATTRIBUTION.txt)。

## 运行时依赖

播放器的构建和推理按模式使用 uv、FFmpeg、NumPy、SciPy、PyTorch、torchaudio、SoundFile 和 Demucs 等工具。所需 Python 包和版本在对应脚本中声明。相关依赖、第三方权重及采样库均未随技能打包。

- [流行歌分离](scripts/pop/README.md) 使用 HTDemucs。首次使用时从上游下载选定的检查点，并校验 SHA-256。
- [室内乐分离](scripts/chamber/ATTRIBUTION.txt) 使用 SynthSOD-Baseline 发布的弦乐与木管模型。权重下载与校验逻辑见 [weights.py](scripts/chamber/weights.py)。请参考上游项目及发布页的使用条款。
- [器乐重制](references/remake.md) 包含可供选择的实录音源链接。具体音色的使用及分发范围依所选版本的许可而定。
