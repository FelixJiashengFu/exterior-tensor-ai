# 几何图谱 · 外微分与张量丛

**[打开交互课程](https://felixjiashengfu.github.io/exterior-tensor-ai/)　·　[知识地图](https://felixjiashengfu.github.io/exterior-tensor-ai/#map)　·　[二十二个实验](https://felixjiashengfu.github.io/exterior-tensor-ai/#labs)　·　[公式与代码](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch5)　·　[随堂自测](https://felixjiashengfu.github.io/exterior-tensor-ai/#quiz)**

<a href="https://github.com/FelixJiashengFu/exterior-tensor-ai#start-of-content" title="打开仓库后，点击右上角的 Star"><img src=".github/star-zh.svg" width="182" height="36" alt="在 GitHub 点星 · exterior-tensor-ai"></a>

一支切向量绕球面走一圈，回到起点时为什么转了 90°？两个电子只交换位置，为什么波函数会变号？从这些可以动手验证的问题出发，十六章课程把微分几何、拓扑、李群、规范场、量子化学和现代 AI 联系起来。

[![几何图谱首页，右侧为可旋转的环面、切平面与曲线，下方是按主题分组的十六章学习路径](docs/overview.png)](https://felixjiashengfu.github.io/exterior-tensor-ai/)

## 学习路线

十六章分成四个主题，前三个主题打基础，第四个主题讲应用。章节编号固定不变，阅读顺序以下表为准。

| 主题 | 章节 |
| --- | --- |
| 局部语言 | [00 坐标与线性化](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch0) → [01 纤维丛与张量丛](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch1) → [02 微分形式与楔积](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch2) → [03 外微分与斯托克斯](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch3) |
| 曲率与拓扑 | [06 曲面的度量与曲率](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch6) → [07 从局部到整体](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch7) → [08 黎曼曲率与里奇流](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch8) → [09 上同调与持续同调](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch9) |
| 对称、场与振动 | [10 李群与李代数](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch10) → [11 规范场与示性类](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch11) → [12 辛几何与哈密顿力学](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch12) → [13 拉普拉斯算子与谱几何](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch13) |
| 概率与学习 | [04 几何与现代 AI](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch4) → [05 公式与代码](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch5) → [14 信息几何与最优传输](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch14) → [15 流形上的扩散与生成](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch15) |

[知识地图](https://felixjiashengfu.github.io/exterior-tensor-ai/#map)列出 104 个概念和它们的直接先修。选中一个概念，可以看到要先学什么、接着能学什么，以及从坐标图一路走到这里的顺序。

[![知识地图，选中一个概念后高亮它的先修与后续](docs/map.png)](https://felixjiashengfu.github.io/exterior-tensor-ai/#map?c=heat-kernel)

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
| [05 · 公式与代码](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch5) | [二十二个 Python 示例](src/examples/) | 每个实验都有相应的公式、离散或 AI 应用、可运行脚本和数值断言。 |
| [06 · 曲面的度量与曲率](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch6) | [主曲率与法截线](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/curvature?angle=45) | 用截面转角找到马鞍面的渐近方向，区分法曲率、高斯曲率和平均曲率。 |
| [07 · 从局部到整体](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch7) | [测地线偏离与雅可比场](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/jacobi?k=1&t=100) | 比较单位球面、平面和双曲平面，观察首个共轭点的位置。 |
| | [角亏与高斯–博内定理](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/gauss) | 切换球面和环面，改变网格密度，核对总角亏与 2πχ。 |
| [08 · 黎曼曲率与里奇流](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch8) | [里奇流抹平曲面](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/ricci) | 让度量按曲率演化，核对面积与总曲率不变，高斯曲率趋于常数。 |
| [09 · 上同调与持续同调](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch9) | [点云的持续同调](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/persistence) | 放大连接半径，对照条形码与贝蒂数，看哪些洞留得最久。 |
| [10 · 李群与李代数](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch10) | [旋转的交换子](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/lie) | 做完四个小旋转，把残余转角与李括号的预测作对照。 |
| [11 · 规范场与示性类](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch11) | [贝里曲率与陈数](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/chern) | 随机改动局部相位，陈数保持不变。能隙关闭时整数才会跳变。 |
| [12 · 辛几何与哈密顿力学](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch12) | [相空间与辛积分](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/symplectic) | 用同一步长模拟单摆，比较四种方法的能量误差与相面积。 |
| [13 · 拉普拉斯算子与谱几何](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch13) | [听不出形状的鼓](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/spectrum) | 两面不全等的鼓，逐阶频率完全相同。 |
| [14 · 信息几何与最优传输](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch14) | [高斯分布之间的三条路](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/information) | 比较混合、Fisher–Rao 与 Wasserstein 三种插值的中点。 |
| [15 · 流形上的扩散与生成](https://felixjiashengfu.github.io/exterior-tensor-ai/#ch15) | [球面布朗运动与逆扩散](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/diffusion) | 将随机游走与热核对照，再用得分函数让粒子走回源点。 |

[![旋转水分子形状的三点构型，用两个固定权重教学网络对照能量、力与张量误差](docs/rotation.png)](https://felixjiashengfu.github.io/exterior-tensor-ai/#lab/equivariance)

## 使用方式

- **课堂与自学**　用鼠标或触控拖动曲面。画布获得焦点后可以用方向键旋转，Home 键复位。按 Ctrl / ⌘ + K 搜索中英文术语、概念、小节正文与公式，按 Esc 关闭浮层。
- **记录与复算**　复制实验链接可保留参数，三维实验还保留视角。二十一个数值实验支持固定一组对照、恢复参数、下载 PNG 和 CSV。对照保存在本机浏览器，复制的链接只包含当前参数。符号计算器提供 LaTeX。链接中包含用于复现实验的输入，分享前请检查内容。
- **练习**　每章有 5 道题，共 80 题。作答后可查看解析、重试，或直接打开相应实验、示例与讲解。进度和最近学习的章节只保存在本机浏览器里。浏览器禁用存储时，仍可在本次打开的页面内答题。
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
| 里奇流 | 只演化轴对称的球面度量，用 Gauss–Legendre 节点配置法离散，按归一化方程保持面积。 |
| 持续同调 | 平面点云的 Vietoris–Rips 滤流，系数取 Z/2，只算 0 维和 1 维条形码。 |
| 旋转的交换子 | SO(3) 的指数与对数用罗德里格斯公式计算，李括号只预测残余转角的首项。 |
| 陈数 | Qi–Wu–Zhang 两能级模型，用 Fukui–Hatsugai–Suzuki 链变量法在动量网格上求和。能隙关闭处陈数没有定义。 |
| 辛积分 | 无量纲单摆，四种方法使用同一步长。相面积由多边形顶点估算。 |
| 等谱鼓 | 用线性有限元求固定边界的特征值，网格加密时从上方逼近真值。 |
| 高斯分布插值 | 一维高斯分布的解析公式，不包含一般分布的最优传输求解。 |
| 球面扩散 | 单位球面，生成元取 Δ/2。得分由热核直接算出，不训练网络，逆向过程停在 t = 0.02。 |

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

脚本可单独运行。第 0 章与第 6–15 章的十二个示例仅使用 Python 标准库。第 1–4 章的十个示例使用 PyTorch，等变性示例额外使用 e3nn。

```bash
python -m pip install torch e3nn
python src/examples/slater.py
python src/examples/equivariance.py
```

## Geometry Atlas

[Open the guide](https://felixjiashengfu.github.io/exterior-tensor-ai/) · [Concept map](https://felixjiashengfu.github.io/exterior-tensor-ai/#map) · [Browse experiments](https://felixjiashengfu.github.io/exterior-tensor-ai/#labs) · [Downloadable Python examples](src/examples/)

A Chinese-language guide to exterior calculus, tensor bundles and geometric learning. Sixteen illustrated chapters connect twenty-two experiments with eighty questions and twenty-two runnable examples. A concept map records the direct prerequisites of 104 ideas. Start with polar coordinates, then follow curvature to Ricci flow and persistent homology. Continue with Lie groups, gauge fields, symplectic mechanics and spectral geometry, and finish with information geometry, optimal transport and diffusion on a sphere. Each numerical experiment exports its data as CSV and its diagram as PNG. The symbolic calculator exports LaTeX.

The [single-file edition](https://felixjiashengfu.github.io/exterior-tensor-ai/geometry-atlas.html) embeds the course, fonts and computation code. The local tutor provides rule-based explanations and symbolic calculations. External models are optional and require a user-supplied key. The molecule and flow examples illustrate mathematical properties only.
