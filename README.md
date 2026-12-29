# 外微分 × 张量丛 × 现代 AI
### Exterior Calculus & Tensor Bundles for Modern AI

一个将**微分几何（纤维丛、张量丛、微分形式、楔积、外微分 $\mathrm{d}$、广义斯托克斯定理与 Hodge 分解）**与**现代 AI / 几何深度学习**深度打通的交互式可视化讲解网站。

An interactive, visual textbook and live laboratory connecting **Exterior Calculus & Tensor Bundles** directly to **Modern AI** — including Natural Gradients, $SE(3)$-Equivariant Networks (e3nn / AlphaFold), Gauge Equivariant CNNs, Discrete Exterior Calculus (DEC) / Simplicial GNNs, Conservation-Law PINNs, and Riemannian Flow Matching.

---

## 核心特性 · Highlights

1. **首页 3D 纤维丛实时可视化**
   - 可拖拽旋转的 3D 环面 $T^2$，动态展示切平面 $T_pM$、逆变切向量 $v \in T_pM$、协变 1-形式层片堆栈 $\alpha \in T_p^*M$ 与有向 2-形式格胞，全站贯穿统一数学语义色标。
2. **Lab 01 — 3D 张量丛与平行移动和乐探索器**
   - 支持切换球面 $S^2$、环面 $T^2$、双曲马鞍面与弯曲统计流形，实时计算高斯曲率 $K$、诱导度量 $(g_{11}, g_{12}, g_{22})$ 与对偶配对 $\alpha(v)$。
   - **平行移动与和乐（Holonomy）模式**：直观演示球面测地三角形闭环传输导致的和乐转角 $\Delta\theta = \iint_D K\,\mathrm{d}A = 90^\circ$，阐明 Gauge Equivariant CNN 引入平行移动的几何必然性。
3. **Lab 02 — 楔积 $\wedge$ 与微分形式几何工坊**
   - 直接拖拽 1-形式层片 $\alpha, \beta$ 与切向量 $u, v$，实时观察反对称性 $\alpha\wedge\beta = -\beta\wedge\alpha$、共线归零 $\alpha\wedge\alpha = 0$ 与有向面积格胞计数 $(\alpha\wedge\beta)(v,u)$。
4. **Lab 03 & 04 — 广义斯托克斯定理与实时符号外微分计算内核**
   - 网格内部共享边正负抵消可视化与**带洞上同调场（$H^1_{\mathrm{dR}} \neq 0$）**演示。
   - 纯 TypeScript 实现的符号外微分计算引擎（支持 $0/1/2$-形式、多项式及 `sin/cos/exp`），实时分步推导 $\mathrm{d}\omega$、验证 $\mathrm{d}^2 = 0$、给出 Hodge 对偶 $\star\omega$ 与经典 `grad/curl/div` 翻译。
5. **Lab 05 — 现代 AI 几何三合一实验室**
   - **自然梯度 vs 朴素 SGD（$T^*\Theta \to T\Theta$）**：可视化 Fisher 度量逆矩阵 $g^{-1}$ 如何修正余切向量与切向量的“几何类型错误”。
   - **离散外微积分（DEC）Hodge 分解与守恒 PINN**：浏览器内实时运行共轭梯度求解单纯复形上的正交分解 $\omega = \mathrm{d}_0\phi + \mathrm{d}_1^*\psi + h$，开关拓扑孔洞观察调和分量变化并验证 $\|\mathrm{d}_0^*(\mathrm{d}_1^*\psi)\| = 0$ 硬守恒。
   - **$SE(3)$ 等变张量场网络 vs 朴素 MLP**：3D 分子全局旋转左右对比 $\ell=0/1/2$ 不可约张量丛特征的严格等变性与朴素坐标 MLP 的漂移失真。
6. **全景罗塞塔代码对照表 & 双引擎 AI 几何导师**
   - 打通连续几何 ↔ 离散网格 ↔ 最小 PyTorch / `e3nn` 代码实现。
   - 内置零配置符号+教学问答引擎（支持聊天框直接计算 `d(x^2*y dx + y*z dy + x*z dz)` 与随堂诊断思考题），并支持在浏览器本地可选直连 **Google Gemini API / OpenAI 兼容 API（BYOK，Key 仅存于 `localStorage`）**。

---

## 本地运行 · Quick Start

```bash
npm install
npm run dev
```

生产构建 / Production build：

```bash
npm run build
npm run preview
```

---

## 技术栈 · Tech Stack

- **Frontend**: React 19 + TypeScript + Vite 6
- **Math Typesetting**: KaTeX (`katex`)
- **Graphics & Numerical Solvers**: Custom high-DPI Canvas 3D/2D projection engine, symbolic exterior calculus AST differentiator, and in-browser Conjugate Gradient Discrete Hodge solver (`src/lib/math3d.ts`, `src/lib/symbolicExterior.ts`)
- **Icons**: `lucide-react`
