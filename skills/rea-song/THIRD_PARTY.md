# 授权范围与第三方组件

**简体中文**　REA-SONG 原创代码和文档采用 [MIT 许可证](LICENSE)。分发副本或实质性部分时请保留版权及许可声明。项目名称和 Logo 可用于标识本项目及其生成的播放器，MIT 许可不授予商标权。第三方组件、模型权重、采样、歌曲和录音各自适用原有授权。

**繁體中文**　REA-SONG 原創程式碼與文件採用 [MIT 授權條款](LICENSE)。散布時請保留版權和授權聲明。專案名稱和標誌的商標權另計。第三方元件、模型權重、取樣、歌曲與錄音各自適用原授權。

**日本語**　REA-SONG 独自のコードと文書には [MIT ライセンス](LICENSE) が適用されます。複製物やその重要な部分を配布する際は、著作権表示と許諾文を残してください。名称とロゴは本プロジェクトや生成したプレーヤーの表示に使えます。MIT ライセンスは商標権を付与しません。第三者のコンポーネント、モデルの重み、サンプル音源、楽曲や録音にはそれぞれの利用条件が適用されます。

**English**　The [MIT License](LICENSE) covers original REA-SONG code and documentation. Keep the copyright and permission notices in copies and substantial portions. The name and logo may identify this project and the players it generates. The MIT grant does not confer trademark rights. Third-party components, model weights, samples, songs and recordings remain subject to their own terms.

## 随技能分发

- [Three.js r160](https://github.com/mrdoob/three.js/tree/r160) 用于三维渲染，包含 RoomEnvironment 与定制的 Reflector 效果。[本地打包文件](assets/live/three.bundle.js) 开头保留 Three.js 作者的 MIT 许可及版权声明，渲染时随代码写入网页。
- [Asteroid X-UMX](https://github.com/asteroid-team/asteroid/blob/fb565a4f8cfbd947ce55e6d4f8cc801c6689b797/asteroid/models/x_umx.py) 的本地推理适配见 [x_umx.py](scripts/chamber/x_umx.py)，附 [MIT 许可](scripts/chamber/LICENSE.asteroid) 与[署名](scripts/chamber/ATTRIBUTION.txt)。

## 运行时依赖

- 本地视频导出通过 [Playwright](https://github.com/microsoft/playwright-python) 驱动本机 Chrome 或 Chromium，并调用 FFmpeg。技能包不附带浏览器或视频编码器。

播放器的构建和推理按模式使用 uv、FFmpeg、NumPy、SciPy、PyTorch、torchaudio、SoundFile 和 Demucs 等工具。所需 Python 包和版本在对应脚本中声明。相关依赖、第三方权重及采样库均未随技能打包。

- [流行歌分离](scripts/pop/README.md) 使用 HTDemucs。首次使用时从上游下载选定的检查点，并校验 SHA-256。
- [室内乐分离](scripts/chamber/ATTRIBUTION.txt) 使用 SynthSOD-Baseline 发布的弦乐与木管模型。权重下载与校验逻辑见 [weights.py](scripts/chamber/weights.py)。请参考上游项目及发布页的使用条款。
- [器乐重制](references/remake.md) 包含可供选择的实录音源链接。具体音色的使用及分发范围依所选版本的许可而定。
