# 几何图谱 · 外微分与张量丛

**[打开交互课程](https://felixjiashengfu.github.io/exterior-tensor-ai/)　·　[十四个实验](https://felixjiashengfu.github.io/exterior-tensor-ai/#labs)　·　[公式与代码](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch5)　·　[随堂自测](https://felixjiashengfu.github.io/exterior-tensor-ai/#quiz)**

一支切向量绕球面走一圈，回到起点时为什么转了 90°？两个电子只交换位置，为什么波函数会变号？从这些可以动手验证的问题出发，八章课程把微分几何、量子化学中的反对称性和现代 AI 联系起来。

[![几何图谱首页，右侧为可旋转的环面、切平面与曲线，下方是八章学习路径](docs/overview.png)](https://felixjiashengfu.github.io/exterior-tensor-ai/)

## 微分几何学习路线

初学时，先用[坐标与线性化](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch0)理解坐标基、链式法则和推前，再去[切丛与余切丛](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch1)看速度与测量怎样配对。学过微积分的读者可以直接看[曲面的度量与曲率](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch6)，再从[雅可比场与角亏](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch7)追到曲面拓扑。预备篇从第 0 章开始，原有第 1–5 章的链接和自测记录保持有效。

[![环面三角网格、选中顶点的面角展开与总角亏](docs/gauss.png)](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/gauss?surface=torus&n=8&vertex=73)

**试一试**　在环面内圈点击「固定对照」，然后选「外圈」。同一张网格上，两处角亏的符号相反。再切换到球面，观察总角亏与欧拉示性数。

## 从一次实验开始

| 章节 | 打开实验 | 可以验证什么 |
| --- | --- | --- |
| [00 · 坐标与线性化](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch0) | [极坐标与雅可比](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/polar) | 拖动两张图中的起点，对照真实位移与线性预测，检查步长减半时的误差。 |
| [01 · 纤维丛与张量丛](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch1) | [切空间与余切配对](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/bundle) | 沿等值线运动时，非零切向量的余切读数可以是零。 |
| | [平行移动与和乐](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/transport) | 比较闭路转角与曲率积分，换到环面内圈观察符号变化。 |
| [02 · 微分形式与楔积](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch2) | [楔积与有向面积](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/wedge) | 交换一组向量，读数从 5 变成 −5。让两支向量重合，读数变为 0。 |
| | [双电子波函数](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/slater) | 在一维谐振子的双电子构型空间里观察 Slater 行列式和概率密度。 |
| [03 · 外微分与斯托克斯](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch3) | [斯托克斯定理](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/stokes?field=hole&n=5&cancel=100) | 带孔区域的内外环流分别为 −2π 和 +2π。 |
| | [符号外微分计算器](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/symbolic) | 输入 0 到 3 阶形式，查看外微分、Hodge 对偶、二次外微分和分步推导。 |
| [04 · 几何与现代 AI](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch4) | [自然梯度下降](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/gradient) | 在同一起点、步长和迭代次数下，对照欧氏梯度与自然梯度。 |
| | [离散 Hodge 分解](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/hodge?layer=harmonic) | 改变网格密度，填上孔洞，比较三部分能量和调和残差。 |
| | [分子的 SE(3) 等变性](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/equivariance) | 检查刚体变换前后的能量、力、无迹二阶张量。 |
| | [球面上的流匹配](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/flow) | 夹角 120° 时，直线中点的范数为 0.5，短弧中点的范数为 1。 |
| [05 · 公式与代码](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch5) | [十四个 Python 示例](src/examples/) | 每个实验都有相应的公式、离散或 AI 应用、可运行脚本和数值断言。 |
| [06 · 曲面的度量与曲率](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch6) | [主曲率与法截线](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/curvature?angle=45) | 用截面转角找到马鞍面的渐近方向，区分法曲率、高斯曲率和平均曲率。 |
| [07 · 从局部到整体](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch7) | [测地线偏离与雅可比场](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/jacobi?k=1&t=100) | 比较单位球面、平面和双曲平面，观察首个共轭点的位置。 |
| | [角亏与高斯–博内定理](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/gauss) | 切换球面和环面，改变网格密度，核对总角亏与 2πχ。 |

[![旋转水分子形状的三点构型，用两个固定权重教学网络对照能量、力与张量误差](docs/rotation.png)](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/equivariance)

## 使用方式

- **课堂与自学**　用鼠标或触控拖动曲面。画布获得焦点后可以用方向键旋转，Home 键复位。按 Ctrl / ⌘ + K 搜索中英文术语、小节正文与公式，按 Esc 关闭浮层。
- **记录与复算**　复制实验链接可保留参数，三维实验还保留视角。十三个数值实验支持固定一组对照、恢复参数、下载 PNG 和 CSV。对照保存在本机浏览器，复制的链接只包含当前参数。符号计算器提供 LaTeX。链接中包含用于复现实验的输入，分享前请检查内容。
- **练习**　每章有 3 道题，共 24 题。作答后可查看解析、重试，或直接打开相应实验、示例与讲解。进度和最近学习的章节只保存在本机浏览器里。浏览器禁用存储时，仍可在本次打开的页面内答题。
- **离线阅读**　在[单文件版](https://felixjiashengfu.github.io/exterior-tensor-ai/geometry-atlas.html)中选择另存为，或点击在线版页脚的「离线版」。保存后可直接用浏览器打开，课程、图形、公式、练习和本地讲解均可离线使用。外部阅读、在线模型和分享给他人的公开网址需要联网。

## 导师与计算范围

默认本地模式使用课程主题、实验读数和符号规则，无需密钥。可以直接输入 `d(-y dx + x dy)` 或 `d(sin(x*y) dx + x^2 dy)`。计算器采用欧氏三维空间的标准度量与定向，支持四则运算、整数幂（−8 到 8）、`sin`、`cos` 和 `exp`。原表达式的分母必须非零。系数使用双精度数值，化简规则有范围限制，未完全消项时会保留表达式。

若选择外部语言模型，支持 [Gemini](https://ai.google.dev/gemini-api/docs/quickstart) 和 [OpenAI Chat Completions 兼容接口](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)。在线模式需要用户提供自己的模型 ID 和密钥。点击发送后，浏览器才向配置的服务直连，可能产生费用。连接取决于网络、跨域策略和服务商权限。

密钥仅存于当前页面内存，刷新或断开连接会清除。仅使用可信服务和受限密钥，避免在共享设备中输入长期凭据。旧版留在相同站点下的本地密钥可以在导师设置中手动清除。站点不附带共享密钥或模型代理。

## 模型说明

| 模块 | 数值方法与边界 |
| --- | --- |
| 坐标与曲率 | 极坐标使用解析雅可比矩阵，原点处映射降秩。法曲率取二次曲面原点，法向朝上。 |
| 雅可比场与角亏 | 单位速测地线的法向偏离采用常曲率解析解，图示弧长为 0 到 π。闭合网格使用平面三角形的实际面角，分别统计顶点、无向边和面。 |
| 曲面与平行移动 | 将相邻单位法向作最小旋转，沿 720 段闭路传输。球面三角形用解析面积对照，其他曲面单独对参数域作数值积分。比较角度时按 360° 取模。 |
| 斯托克斯与 Hodge | 面积与边界分别作 Gauss–Legendre 数值积分。网格使用标准离散内积、关联矩阵与共轭梯度投影。挖孔时移去孤立顶点。 |
| 自然梯度 | 使用固定协方差的高斯均值模型，Fisher 度量恰好等于损失 Hessian。这一条件不能推广到任意网络。 |
| 分子与波函数 | 双电子实验使用解析轨道。等变性实验比较两个固定权重的小型网络，力从能量解析求导，结果仅用于检验变换律，不能作为真实分子能量或受力预测。 |
| 流匹配 | 仅展示单位球上的一对端点和条件速度，不包含生成模型训练。 |

## 本地开发

使用 Node.js 24 和 npm。无需应用服务器、数据库或 API 密钥。

```bash
npm ci
npm test
npm run dev
```

```bash
npm run build
npm run preview
```

生产构建将分路由的站点与单文件 `dist/geometry-atlas.html` 一起输出。静态网页使用相对资源路径和哈希路由。GitHub Actions 对主分支和拉取请求执行测试、类型检查与构建，只有主分支的通过版本会发布到 GitHub Pages。

脚本可单独运行。`polar.py`、`curvature.py`、`jacobi.py` 和 `gauss.py` 仅使用 Python 标准库。其余示例使用 PyTorch，等变性示例额外使用 e3nn。

```bash
python -m pip install torch e3nn
python src/examples/slater.py
python src/examples/equivariance.py
```

## Geometry Atlas

[Open the guide](https://felixjiashengfu.github.io/exterior-tensor-ai/) · [Browse experiments](https://felixjiashengfu.github.io/exterior-tensor-ai/#labs) · [Downloadable Python examples](src/examples/)

A Chinese-language guide to exterior calculus, tensor bundles and geometric learning. Eight illustrated chapters connect fourteen experiments with twenty-four questions and fourteen runnable examples. Start with polar coordinates, explore normal curvature, follow a Jacobi field, and verify discrete Gauss–Bonnet on two closed meshes. Rotate a surface, trace a transported vector, inspect two-electron exchange, or compare the symmetry errors of two small networks. Each numerical experiment exports its data as CSV and its diagram as PNG. The symbolic calculator exports LaTeX.

The [single-file edition](https://felixjiashengfu.github.io/exterior-tensor-ai/geometry-atlas.html) embeds the course, fonts and computation code. The local tutor provides rule-based explanations and symbolic calculations. External models are optional and require a user-supplied key. The molecule and flow examples illustrate mathematical properties only.
