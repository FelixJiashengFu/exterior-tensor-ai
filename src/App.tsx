import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Compass,
  Layers,
  GitBranch,
  Cpu,
  BookOpen,
  ArrowRight,
  Sigma,
  Atom,
  Orbit,
  Network,
  Wind,
} from 'lucide-react';
import { MathTex } from './components/MathTex';
import { HeroManifoldCanvas } from './components/HeroManifoldCanvas';
import { TensorBundleLab } from './components/TensorBundleLab';
import { WedgeProductLab } from './components/WedgeProductLab';
import { StokesExteriorLab } from './components/StokesExteriorLab';
import { SymbolicExteriorLab } from './components/SymbolicExteriorLab';
import { AIGeometryLabs } from './components/AIGeometryLabs';
import { RosettaStone } from './components/RosettaStone';
import { AITutorDrawer } from './components/AITutorDrawer';

const CHAPTERS = [
  { id: 'ch1', num: '01', title: '纤维丛与张量丛' },
  { id: 'ch2', num: '02', title: '微分形式与楔积' },
  { id: 'ch3', num: '03', title: '外微分与斯托克斯' },
  { id: 'ch4', num: '04', title: '现代 AI 几何前沿' },
  { id: 'ch5', num: '05', title: '罗塞塔对照与代码' },
];

interface AIPillar {
  id: string;
  label: string;
  badge: string;
  icon: React.ReactNode;
  mathObj: string;
  formula: string;
  summary: string;
  whyNaiveFails: string;
  models: string[];
  prompt: string;
}

const AI_PILLARS: AIPillar[] = [
  {
    id: 'natgrad',
    label: '自然梯度与信息几何',
    badge: 'T*Θ → TΘ · 优化器本质',
    icon: <Compass size={16} />,
    mathObj: '余切向量 dL ∈ T*Θ 与 Fisher 度量张量 g_{ij}',
    formula: '\\Delta\\theta = -\\eta\\, g^{-1}(\\theta)\\,\\dd\\mathcal{L}(\\theta),\\qquad g_{ij}(\\theta) = \\mathbb{E}_{p_\\theta}\\!\\left[\\partial_i \\log p_\\theta\\,\\partial_j \\log p_\\theta\\right]',
    summary:
      '损失函数对参数的偏导数天然是余切丛 T*Θ 上的 1-形式，而不是切丛 TΘ 上的位移向量。Fisher 信息矩阵赋予统计流形黎曼度量 g，把余切梯度提升为与参数重标度无关的切空间最速下降方向。',
    whyNaiveFails:
      '朴素 SGD 隐式假设 g = I，一旦网络层间尺度悬殊或参数高度耦合（高条件数 κ），梯度更新便会在损失峡谷壁间剧烈震荡。',
    models: ['Amari Natural Gradient', 'K-FAC', 'Shampoo', 'SOAP / Muon'],
    prompt: '请深入比较 SGD、Adam、K-FAC 和 Muon 优化器分别在用什么方式近似参数流形上的黎曼度量张量 g_ij？',
  },
  {
    id: 'equivariant',
    label: 'SE(3) 等变张量场网络',
    badge: 'SO(3) 不可约张量丛 · 科学 AI',
    icon: <Atom size={16} />,
    mathObj: '高阶不可约张量丛截面 s ∈ Γ(V₀ ⊕ V₁ ⊕ V₂)',
    formula: 'f(R\\cdot x) = D^{(\\ell)}(R)\\,f(x),\\qquad \\left(u^{(\\ell_1)} \\otimes_{\\mathrm{CG}} v^{(\\ell_2)}\\right)^{(\\ell_3)}_m = \\sum_{m_1,m_2} C^{\\ell_3 m}_{\\ell_1 m_1,\\,\\ell_2 m_2}\\, u^{(\\ell_1)}_{m_1} v^{(\\ell_2)}_{m_2}',
    summary:
      '蛋白质折叠、分子动力学与材料发现中的原子状态不是普通无结构向量，而是随 3D 旋转严格协同变换的张量丛截面：ℓ=0 标量（能量）、ℓ=1 切向量（受力/偶极矩）、ℓ=2 二阶张量（应力/极化率）。',
    whyNaiveFails:
      '把原始 (x, y, z) 坐标直接喂进普通 MLP 或 Transformer 并做逐分量 ReLU，会在分子旋转后产生违背物理守恒的虚假能量漂移与受力偏转，需要海量旋转数据增强仍无法严格等变。',
    models: ['AlphaFold 2/3 (IPA)', 'Tensor Field Networks', 'e3nn / NequIP / MACE', 'EquiformerV2'],
    prompt: '请详细解释 e3nn 和 Equiformer 中 Clebsch–Gordan 张量积是如何把球谐函数与节点张量特征耦合成等变消息的？',
  },
  {
    id: 'gauge-cnn',
    label: '规范等变流形 CNN',
    badge: '标架丛 & 平行移动 · 球面与网格',
    icon: <Orbit size={16} />,
    mathObj: '主标架丛 FM 与 Levi-Civita 平行移动 g_{p←q}',
    formula: '(K \\star f)(p) = \\sum_{q \\in \\mathcal{N}(p)} K(\\log_p q)\\,\\rho\\!\\left(g_{p\\leftarrow q}\\right) f(q),\\qquad K(g\\cdot v) = \\rho_{\\text{out}}(g)\\,K(v)\\,\\rho_{\\text{in}}(g^{-1})',
    summary:
      '在地球球面 S² 或 3D 曲面网格上不存在全局无奇点坐标系。规范等变卷积把特征图视作关联向量丛的截面，先用平行移动把邻居切空间的特征对齐到当前切空间，再施加满足局部旋转对称约束的卷积核。',
    whyNaiveFails:
      '若将球面经纬度直接拉平送进 2D 平面 CNN，两极会出现严重面积畸变与朝向奇点，风场速度向量在不同经度上无法一致相加。',
    models: ['Gauge Equivariant CNN (Cohen et al.)', 'MeshCNN / GEM-CNN', 'Spherical Weather AI'],
    prompt: '请用球面天气预报中的风场（切向量场）为例，说明为什么平面 CNN 展平地球会出问题，而 Gauge Equivariant CNN 如何靠平行移动解决？',
  },
  {
    id: 'dec-hodge',
    label: 'DEC 拓扑网络与守恒 PINN',
    badge: 'd² = 0 & Hodge 拉普拉斯',
    icon: <Network size={16} />,
    mathObj: '离散外微分 d_k = B_{k+1}ᵀ 与 Hodge 拉普拉斯 L_k',
    formula: 'L_k = \\underbrace{B_k^\\top B_k}_{\\text{下拉普拉斯 (梯度)}} + \\underbrace{B_{k+1} B_{k+1}^\\top}_{\\text{上拉普拉斯 (旋度)}},\\qquad F = \\dd A_\\theta \\implies \\dd F = \\dd^2 A_\\theta \\equiv 0',
    summary:
      '普通图神经网络（GNN）只在 0-单形（节点）上传播；引入离散外微积分后，边（1-形式）与面（2-形式）通过 Hodge 拉普拉斯交换高阶拓扑信息，且借助 d²=0 把无散/无旋等物理守恒律硬编码进网络输出！',
    whyNaiveFails:
      '普通 GNN 难以区分环路与孔洞拓扑（无法捕捉非零调和流），而靠 soft penalty 训练的 PINN 在外推步长中往往会累积非物理的散度泄漏误差。',
    models: ['Simplicial Attention / MPSN', 'HodgeNet', 'Neural Conservation Laws', 'DEC-PINN'],
    prompt: '在流体或电磁仿真 AI 中，用势场外微分 F = dA_θ 做硬守恒约束，与在 loss 里加 ||∇·F||² 软惩罚相比有哪些根本优势与局限？',
  },
  {
    id: 'riem-flow',
    label: '流形扩散与黎曼流匹配',
    badge: '切向量场流 & ★d★ 散度',
    icon: <Wind size={16} />,
    mathObj: '时变切向量场 v_t ∈ Γ(TM) 与测地线概率路径',
    formula: '\\partial_t \\rho_t + \\operatorname{div}_g(\\rho_t v_t) = 0,\\qquad \\operatorname{div}_g(v) = \\star\\dd\\star(v^\\flat),\\qquad x_{t+\\Delta t} = \\exp_{x_t}(\\Delta t\\,v_t)',
    summary:
      '生成蛋白质骨架旋转矩阵 SO(3)、分子扭转角环面 Tⁿ 或地球空间事件分布时，模型在流形切丛 TM 上学习速度场截面 v_t，沿黎曼指数映射推进样本，并通过外微分/Hodge 散度精确追踪对数似然变化。',
    whyNaiveFails:
      '在欧氏空间直接对旋转矩阵或周期角做线性插值与高斯加噪，会立刻偏离流形约束（矩阵不再正交、周期边界割裂），破坏几何结构。',
    models: ['Riemannian Flow Matching', 'FrameDiff / RFdiffusion', 'Torsional Diffusion', 'SO(3) Diffusion'],
    prompt: '请解释 Riemannian Flow Matching（如蛋白质骨架生成 RFdiffusion / FrameFlow）为什么需要在切丛 TM 上学习速度场并用指数映射更新？',
  },
];

export default function App() {
  const [activeChapter, setActiveChapter] = useState('ch1');
  const [activePillarId, setActivePillarId] = useState('natgrad');
  const [tutorOpen, setTutorOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);

  const askAI = (prompt: string) => {
    setQueuedPrompt(prompt);
    setTutorOpen(true);
  };

  // Scroll spy for sticky chapter rail
  useEffect(() => {
    const sections = CHAPTERS.map((c) => document.getElementById(c.id)).filter(Boolean) as HTMLElement[];
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveChapter(visible[0].target.id);
        }
      },
      { rootMargin: '-18% 0px -60% 0px', threshold: 0.05 }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const activePillar = AI_PILLARS.find((p) => p.id === activePillarId) ?? AI_PILLARS[0];

  return (
    <div>
      {/* Top Sticky Header */}
      <header className="site-header">
        <div className="header-inner">
          <a href="#top" className="brand-mark">
            <div className="brand-glyph">d∧</div>
            <div>
              <div className="brand-title">外微分 × 张量丛 × AI</div>
              <div className="brand-sub">Exterior Calculus &amp; Tensor Bundles for Modern AI</div>
            </div>
          </a>

          <nav className="header-nav" aria-label="章节导航">
            {CHAPTERS.map((ch) => (
              <a
                key={ch.id}
                href={`#${ch.id}`}
                className={activeChapter === ch.id ? 'active' : ''}
              >
                {ch.num} {ch.title}
              </a>
            ))}
          </nav>

          <button
            type="button"
            className="ai-trigger-btn"
            onClick={() => setTutorOpen(true)}
          >
            <Sparkles size={15} />
            AI 几何导师
          </button>
        </div>
      </header>

      <main id="top" className="page-shell">
        {/* HERO SECTION */}
        <section className="hero-section">
          <div>
            <div className="hero-eyebrow">
              <Sparkles size={14} /> 交互式微分几何图解 · 融汇几何深度学习与生成式 AI
            </div>
            <h1 className="hero-title">
              外微分与张量丛：
              <br />
              <span className="accent-gradient">现代 AI 的隐秘几何语言</span>
            </h1>
            <p className="hero-lead">
              从弯曲流形上的局部切空间、余切层片与楔积蜂巢，到一统梯度·旋度·散度的外微分{' '}
              <MathTex math="\dd" /> 与 <MathTex math="\dd^2=0" />——用 5 个可拖拽实时实验室与内置 AI 符号导师，亲眼看见它们如何驱动{' '}
              <strong>自然梯度优化、SE(3) 等变网络（AlphaFold / e3nn）、Hodge 拓扑图网络、守恒律 PINN 与流形流匹配</strong>。
            </p>

            <div className="hero-actions">
              <a href="#ch1" className="btn-primary">
                开始交互探索 <ArrowRight size={16} />
              </a>
              <a href="#ch4" className="btn-secondary">
                <Cpu size={16} /> 直达现代 AI 实验室
              </a>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => askAI('给我出 2 道外微分与张量丛随堂思考题')}
              >
                <Sparkles size={16} color="#7c3aed" /> AI 诊断自测
              </button>
            </div>

            {/* Unified Semantic Color Grammar Legend */}
            <div className="semantic-legend" aria-label="全站统一数学语义色标">
              <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--ink-muted)', width: '100%' }}>
                全站统一几何语义色标（贯穿所有 3D / 2D 实验室与公式）：
              </span>
              <span className="legend-chip">
                <span className="legend-dot" style={{ background: 'var(--sem-tangent)' }} />
                切向量 / 逆变 <MathTex math="v \in TM" />
              </span>
              <span className="legend-chip">
                <span className="legend-dot" style={{ background: 'var(--sem-cotangent)' }} />
                余切 / 1-形式 <MathTex math="\alpha \in T^*M" />
              </span>
              <span className="legend-chip">
                <span className="legend-dot" style={{ background: 'var(--sem-wedge)' }} />
                楔积 / 通量 <MathTex math="\alpha \wedge \beta" />
              </span>
              <span className="legend-chip">
                <span className="legend-dot" style={{ background: 'var(--sem-exterior)' }} />
                外微分 <MathTex math="\dd" /> 与曲率
              </span>
              <span className="legend-chip">
                <span className="legend-dot" style={{ background: 'var(--sem-ai)' }} />
                度量 <MathTex math="g" /> 与 AI 架构
              </span>
            </div>
          </div>

          <HeroManifoldCanvas onAskAI={askAI} />
        </section>

        {/* MAIN CONTENT WITH LEFT STICKY TOC */}
        <div className="content-grid">
          <aside className="toc-rail" aria-label="目录导航">
            <div className="toc-heading">学习路径 · 5 Chapters</div>
            <ul className="toc-list">
              {CHAPTERS.map((ch) => (
                <li key={ch.id}>
                  <a
                    href={`#${ch.id}`}
                    className={`toc-link ${activeChapter === ch.id ? 'active' : ''}`}
                  >
                    <span className="toc-num">{ch.num}</span>
                    <span>{ch.title}</span>
                  </a>
                </li>
              ))}
            </ul>

            <div
              style={{
                marginTop: '1rem',
                paddingTop: '0.9rem',
                borderTop: '1px solid var(--border-light)',
                fontSize: '0.78rem',
                color: 'var(--ink-muted)',
                lineHeight: 1.55,
              }}
            >
              <strong style={{ color: 'var(--ink-primary)', display: 'block', marginBottom: '0.25rem' }}>
                互动提示
              </strong>
              所有深色实验画布均支持拖拽/点击交互，且内置「问 AI 导师」按钮，自动带入当前实验参数。
            </div>
          </aside>

          <div className="chapters-column">
            {/* ===============================================================
                CHAPTER 1: TENSOR BUNDLES
               =============================================================== */}
            <section id="ch1" className="chapter-section">
              <div className="chapter-badge">
                <Layers size={14} /> CHAPTER 01 · FIBER &amp; TENSOR BUNDLES
              </div>
              <h2 className="chapter-title">为什么弯曲世界与现代 AI 需要「张量丛」？</h2>
              <p className="chapter-intro">
                在平坦的欧氏空间 <MathTex math="\R^n" /> 中，所有点共享同一个向量空间，我们可以把任意两点的箭头直接相加。但一旦数据生活在<strong>弯曲流形</strong>{' '}
                <MathTex math="M" /> 上（如地球气象球面 <MathTex math="S^2" />、蛋白质二面角环面 <MathTex math="T^2" />、3D 分子旋转群{' '}
                <MathTex math="SO(3)" /> 或神经网络参数流形 <MathTex math="\Theta" />），不同点处的切空间彼此倾斜、无法直接相加——<strong>纤维丛（Fiber Bundle）</strong>正是把每个点各自独立的局部线性空间“无缝粘合”起来的舞台。
              </p>

              <div className="card-grid-3">
                <div className="editorial-card" style={{ borderTop: '3px solid var(--sem-tangent)' }}>
                  <h3>
                    <span className="legend-dot" style={{ background: 'var(--sem-tangent)' }} />
                    切丛 <MathTex math="TM" />
                  </h3>
                  <p>
                    流形 <MathTex math="M" /> 上所有点的切空间之不交并{' '}
                    <MathTex math="TM = \bigsqcup_{p\in M} T_pM" />。元素是<strong>逆变切向量</strong>（速度、位移、微调步长{' '}
                    <MathTex math="\delta\theta" />）。坐标变换时分量随雅可比矩阵 <MathTex math="J" /> 变换。
                  </p>
                </div>

                <div className="editorial-card" style={{ borderTop: '3px solid var(--sem-cotangent)' }}>
                  <h3>
                    <span className="legend-dot" style={{ background: 'var(--sem-cotangent)' }} />
                    余切丛 <MathTex math="T^*M" />
                  </h3>
                  <p>
                    每一点切空间的对偶空间 <MathTex math="T_p^*M = \operatorname{Hom}(T_pM, \R)" /> 之并。元素是<strong>协变余切向量（1-形式）</strong>，几何上画作一组<strong>平行等高面层片</strong>，通过数切向量穿过几片层来读出标量{' '}
                    <MathTex math="\alpha(v)" />！
                  </p>
                </div>

                <div className="editorial-card" style={{ borderTop: '3px solid var(--sem-ai)' }}>
                  <h3>
                    <span className="legend-dot" style={{ background: 'var(--sem-ai)' }} />
                    <MathTex math="(r,s)" />-张量丛与截面
                  </h3>
                  <p>
                    把 <MathTex math="r" /> 个切空间与 <MathTex math="s" /> 个余切空间做张量积贴在每一点上，得到张量丛{' '}
                    <MathTex math="T^{(r,s)}M" />。为每一点光滑挑选一个纤维元素的映射称为<strong>截面（Section）</strong>{' '}
                    <MathTex math="s \in \Gamma(T^{(r,s)}M)" />。
                  </p>
                </div>
              </div>

              <div className="formula-card tangent">
                <div className="formula-caption">
                  <span>(r, s)-张量丛定义与坐标变换律（逆变上指标 vs 协变下指标）</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}>π : T^(r,s)M → M</span>
                </div>
                <MathTex
                  display
                  math="T^{(r,s)}M = \bigsqcup_{p \in M} \left( \underbrace{T_pM \otimes \cdots \otimes T_pM}_{r\text{ 个切空间}} \otimes \underbrace{T_p^*M \otimes \cdots \otimes T_p^*M}_{s\text{ 个余切空间}} \right)"
                />
                <MathTex
                  display
                  math="\tilde{T}^{i_1\cdots i_r}_{\;j_1\cdots j_s} = \frac{\partial \tilde{x}^{i_1}}{\partial x^{a_1}}\cdots\frac{\partial \tilde{x}^{i_r}}{\partial x^{a_r}}\;\frac{\partial x^{b_1}}{\partial \tilde{x}^{j_1}}\cdots\frac{\partial x^{b_s}}{\partial \tilde{x}^{j_s}}\;T^{a_1\cdots a_r}_{\;b_1\cdots b_s}"
                />
              </div>

              <div className="ai-callout">
                <div className="ai-callout-icon">
                  <Cpu size={18} />
                </div>
                <div className="ai-callout-body">
                  <strong>现代 AI 桥梁：深度学习里的“特征图”本质上就是张量丛截面！</strong>
                  <p>
                    普通 2D 图片的像素通道是平坦平凡丛 <MathTex math="\R^2 \times \R^C" /> 上的截面；而当模型升级到 3D 分子（AlphaFold / e3nn）、地球气象球面（GraphCast）或弯曲三维网格（Gauge Equivariant CNN）时，每个节点的隐藏特征不再是“标量数组”，而是关联张量丛的截面{' '}
                    <MathTex math="f \in \Gamma(E)" />——跨点传递特征前，必须考虑<strong>平行移动（Parallel Transport）</strong>与<strong>曲率和乐（Holonomy）</strong>！
                  </p>
                </div>
              </div>

              <TensorBundleLab onAskAI={askAI} />
            </section>

            {/* ===============================================================
                CHAPTER 2: DIFFERENTIAL FORMS & WEDGE PRODUCT
               =============================================================== */}
            <section id="ch2" className="chapter-section">
              <div className="chapter-badge">
                <Sigma size={14} /> CHAPTER 02 · EXTERIOR ALGEBRA &amp; k-FORMS
              </div>
              <h2 className="chapter-title">微分形式与楔积 <MathTex math="\wedge" />：天生用来做积分的反对称张量丛</h2>
              <p className="chapter-intro">
                在所有 <MathTex math="(0, k)" />-型协变张量丛中，藏着一个极其优美的子丛——<strong><MathTex math="k" /> 阶外幂丛（Exterior Power Bundle）</strong>{' '}
                <MathTex math="\Lambda^k T^*M" />。它的光滑截面就是<strong>微分 <MathTex math="k" />-形式</strong>{' '}
                <MathTex math="\Omega^k(M) = \Gamma(\Lambda^k T^*M)" />。为什么偏偏要“完全反对称”？因为只有反对称的多重线性函数，才能准确编码<strong>有向长度、有向面积（通量）与有向体积</strong>——交换两个边向量，面积翻面变号；两条边重合，面积立刻塌缩为零！
              </p>

              <div className="card-grid-2">
                <div className="editorial-card">
                  <h3>0-形式与 1-形式：点值与层片堆栈</h3>
                  <p>
                    • <strong>0-形式</strong> <MathTex math="f \in \Omega^0(M)" />：标量场（温度、势能、损失值 <MathTex math="\mathcal{L}(\theta)" />）。
                    <br />• <strong>1-形式</strong> <MathTex math="\alpha = \sum a_i\,\dd x^i \in \Omega^1(M)" />：一组带朝向的平行超平面层片，吃进一支切向量{' '}
                    <MathTex math="v" /> 就吐出它穿过的有符号层数 <MathTex math="\alpha(v)" />，天生可沿曲线做线积分 <MathTex math="\int_\gamma \alpha" />。
                  </p>
                </div>

                <div className="editorial-card">
                  <h3>2-形式与 3-形式：蜂巢通量管与体积元</h3>
                  <p>
                    • <strong>2-形式</strong> <MathTex math="\alpha \wedge \beta \in \Omega^2(M)" />：两组 1-形式层片斜交织成的有向平行四边形网格（三维中像一束带旋向的蜂巢管），吃进两支向量吐出穿过的管数（面积通量）！
                    <br />• <strong>3-形式</strong> <MathTex math="\rho\,\dd x\wedge\dd y\wedge\dd z" />：三维有向体积元 / 概率密度测度。
                  </p>
                </div>
              </div>

              <div className="formula-card wedge">
                <div className="formula-caption">
                  <span>楔积的核心公理、Hodge 星对偶与坐标拉回（雅可比行列式）</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}>Λ^p ⊗ Λ^q → Λ^(p+q)</span>
                </div>
                <MathTex
                  display
                  math="\alpha \wedge \beta = -\,\beta \wedge \alpha,\qquad \alpha \wedge \alpha = 0,\qquad \omega^p \wedge \eta^q = (-1)^{pq}\,\eta^q \wedge \omega^p"
                />
                <MathTex
                  display
                  math="f^*\!\left(\dd y^1 \wedge \cdots \wedge \dd y^n\right) = \det\!\left(\frac{\partial y}{\partial x}\right)\,\dd x^1 \wedge \cdots \wedge \dd x^n"
                />
              </div>

              <div className="ai-callout">
                <div className="ai-callout-icon">
                  <Sparkles size={18} />
                </div>
                <div className="ai-callout-body">
                  <strong>现代 AI 桥梁：Normalizing Flows 体积变换与费米子量子化学 AI（FermiNet）</strong>
                  <p>
                    可逆生成模型（Normalizing Flows）中的概率密度变量代换公式{' '}
                    <MathTex math="p_Y(y) = p_X(x)\,|\det J_f|^{-1}" /> 其实就是最高阶体积形式在映射下的拉回（Pullback）！而在深度量子化学（DeepMind FermiNet / PauliNet）中，多电子波函数必须满足泡利不相容原理（交换任意两电子反号）——这恰好就是把单电子轨道做楔积得到的{' '}
                    <strong>Slater 行列式 <MathTex math="n" />-形式</strong>！
                  </p>
                </div>
              </div>

              <WedgeProductLab onAskAI={askAI} />
            </section>

            {/* ===============================================================
                CHAPTER 3: EXTERIOR DERIVATIVE, d^2=0 & STOKES' THEOREM
               =============================================================== */}
            <section id="ch3" className="chapter-section">
              <div className="chapter-badge">
                <GitBranch size={14} /> CHAPTER 03 · EXTERIOR DERIVATIVE &amp; STOKES
              </div>
              <h2 className="chapter-title">外微分 <MathTex math="\dd" />、<MathTex math="\dd^2 = 0" /> 与广义斯托克斯定理</h2>
              <p className="chapter-intro">
                传统多元微积分里有三个看似各自为战的算子：梯度 <MathTex math="\nabla f" />、旋度 <MathTex math="\nabla\times\mathbf{F}" />、散度{' '}
                <MathTex math="\nabla\cdot\mathbf{F}" />，还有四条分别背诵的积分定理（牛顿–莱布尼茨、格林、斯托克斯、高斯散度）。<strong>外微分算子</strong>{' '}
                <MathTex math="\dd : \Omega^k(M) \to \Omega^{k+1}(M)" /> 只需四条公理、且<strong>完全不依赖黎曼度量</strong>，就把它们全部统一成一个算子、一条定律！
              </p>

              <div className="formula-card exterior">
                <div className="formula-caption">
                  <span>三维 de Rham 复形（大统一）、分次莱布尼茨律与广义斯托克斯定理</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}>d² = 0  ⇔  ∂² = 0</span>
                </div>
                <MathTex
                  display
                  math="0 \longrightarrow \Omega^0(\R^3) \xrightarrow{\;\dd_0\;(\grad)\;} \Omega^1(\R^3) \xrightarrow{\;\dd_1\;(\curl)\;} \Omega^2(\R^3) \xrightarrow{\;\dd_2\;(\divg)\;} \Omega^3(\R^3) \longrightarrow 0"
                />
                <MathTex
                  display
                  math="\dd(\omega \wedge \eta) = \dd\omega \wedge \eta + (-1)^p\,\omega \wedge \dd\eta, \qquad \dd(\dd\omega) \equiv 0, \qquad \int_{\Omega} \dd\omega = \int_{\partial\Omega} \omega"
                />
              </div>

              <div className="card-grid-3">
                <div className="editorial-card">
                  <h3>1. 一条公式统治四大定理</h3>
                  <p>
                    在 <MathTex math="\int_\Omega \dd\omega = \int_{\partial\Omega} \omega" /> 中：取 1 维区间得牛顿–莱布尼茨公式；取 2 维曲面得格林与经典斯托克斯公式；取 3 维体得高斯散度定理——维度越高依然原封不动成立！
                  </p>
                </div>
                <div className="editorial-card">
                  <h3>2. 为什么 <MathTex math="\dd^2 = 0" />？</h3>
                  <p>
                    从代数看是“混合偏导对称 × 楔积反对称 = 0”；从几何看，外微分 <MathTex math="\dd" /> 是边界算子{' '}
                    <MathTex math="\partial" /> 的对偶伴随，而<strong>边界的边界永远为空</strong>（<MathTex math="\partial^2 = 0" />，如实心球的边界是无边界闭合球面）！
                  </p>
                </div>
                <div className="editorial-card">
                  <h3>3. 闭形式 ≠ 恰当形式：看见孔洞！</h3>
                  <p>
                    满足 <MathTex math="\dd\omega = 0" /> 叫闭形式，形如 <MathTex math="\omega = \dd\alpha" /> 叫恰当形式。两者之差——<strong>de Rham 上同调群</strong>{' '}
                    <MathTex math="H^k_{\mathrm{dR}}(M) = \ker \dd_k / \operatorname{im}\dd_{k-1}" />——直接数出空间的拓扑孔洞数！
                  </p>
                </div>
              </div>

              <StokesExteriorLab onAskAI={askAI} />

              <SymbolicExteriorLab onAskAI={askAI} />
            </section>

            {/* ===============================================================
                CHAPTER 4: MODERN AI GEOMETRY FRONTIER
               =============================================================== */}
            <section id="ch4" className="chapter-section">
              <div className="chapter-badge">
                <Cpu size={14} /> CHAPTER 04 · GEOMETRIC DEEP LEARNING &amp; GENERATIVE AI
              </div>
              <h2 className="chapter-title">当外微分与张量丛遇见现代 AI：五大前沿范式</h2>
              <p className="chapter-intro">
                过去五年的 AI 突破——从 AlphaFold 预测蛋白质 3D 折叠、大模型二阶几何优化器，到物理守恒神经 PDE 求解器与流形扩散生成模型——本质上都是把「坐标无关的几何结构」从后验数据增强前移到了神经网络的<strong>纤维丛表示与外微分算子架构</strong>之中。点击下方五个标签页深入拆解：
              </p>

              {/* 5 Flagship AI Architecture Selector */}
              <div className="ai-pillar-tabs" role="tablist">
                {AI_PILLARS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={activePillarId === p.id}
                    className={`ai-pillar-tab ${activePillarId === p.id ? 'active' : ''}`}
                    onClick={() => setActivePillarId(p.id)}
                  >
                    {p.icon}
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="editorial-card" style={{ borderLeft: '4px solid var(--sem-ai)', marginBottom: '1.6rem' }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.6rem',
                    marginBottom: '0.65rem',
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        color: 'var(--sem-ai)',
                        background: 'var(--sem-ai-soft)',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '6px',
                      }}
                    >
                      {activePillar.badge}
                    </span>
                    <h3 style={{ marginTop: '0.45rem', fontSize: '1.22rem' }}>{activePillar.label}</h3>
                  </div>

                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
                    onClick={() => askAI(activePillar.prompt)}
                  >
                    <Sparkles size={14} color="#7c3aed" /> 向 AI 导师追问此架构
                  </button>
                </div>

                <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginBottom: '0.45rem' }}>
                  <strong>核心几何对象：</strong> {activePillar.mathObj}
                </div>

                <div
                  style={{
                    background: 'var(--bg-paper-warm)',
                    border: '1px solid var(--border-light)',
                    borderRadius: '11px',
                    padding: '0.7rem 1rem',
                    margin: '0.65rem 0 0.9rem',
                  }}
                >
                  <MathTex math={activePillar.formula} display />
                </div>

                <div className="card-grid-2" style={{ marginBottom: '0.8rem' }}>
                  <div>
                    <strong style={{ fontSize: '0.86rem', color: 'var(--ink-primary)' }}>几何原理如何赋能模型</strong>
                    <p style={{ marginTop: '0.25rem' }}>{activePillar.summary}</p>
                  </div>
                  <div>
                    <strong style={{ fontSize: '0.86rem', color: 'var(--sem-exterior)' }}>为什么朴素欧氏网络会失效</strong>
                    <p style={{ marginTop: '0.25rem' }}>{activePillar.whyNaiveFails}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink-muted)' }}>代表模型与框架：</span>
                  {activePillar.models.map((m) => (
                    <span
                      key={m}
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '999px',
                        background: 'var(--bg-paper-subtle)',
                        border: '1px solid var(--border-light)',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              {/* Triple Interactive Modern AI Geometry Workbench */}
              <AIGeometryLabs onAskAI={askAI} />
            </section>

            {/* ===============================================================
                CHAPTER 5: ROSETTA STONE & CODE MAPPING
               =============================================================== */}
            <section id="ch5" className="chapter-section">
              <div className="chapter-badge">
                <BookOpen size={14} /> CHAPTER 05 · ROSETTA STONE &amp; PYTORCH MAPPING
              </div>
              <h2 className="chapter-title">一图打通：微分几何 ↔ 离散网格 ↔ PyTorch / AI 代码</h2>
              <p className="chapter-intro">
                下表汇总了全站最核心的 7 组数学对象，从连续微分几何、离散单纯形复形（DEC）一直映射到真实可运行的 PyTorch /{' '}
                <code>e3nn</code> 代码实现。点击任意一行的「代码」按钮即可展开最小原型。
              </p>

              <RosettaStone />

              {/* Closing Interactive Prompt Banner */}
              <div
                style={{
                  marginTop: '2rem',
                  padding: '1.6rem 1.8rem',
                  borderRadius: '20px',
                  background: 'linear-gradient(135deg, #0b101b 0%, #1e1b4b 58%, #312e81 100%)',
                  color: '#f8fafc',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1.2rem',
                  boxShadow: 'var(--shadow-lab)',
                }}
              >
                <div style={{ maxWidth: '58ch' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: '#c4b5fd', marginBottom: '0.35rem' }}>
                    INTERACTIVE MASTERY CHECK · AI 随堂检验
                  </div>
                  <h3 style={{ margin: '0 0 0.4rem', color: '#ffffff', fontSize: '1.3rem' }}>
                    想检验自己是否真正打通了外微分、张量丛与 AI？
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: '#cbd5e1' }}>
                    打开内置 AI 几何导师，体验即时符号外微分计算、2 道直觉诊断思考题，或接入你自己的 Gemini / OpenAI API Key 展开一对一推导对话。
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="ai-trigger-btn"
                    style={{ padding: '0.68rem 1.2rem', fontSize: '0.9rem' }}
                    onClick={() => askAI('给我出 2 道外微分与张量丛随堂思考题')}
                  >
                    <Sparkles size={16} /> 开启 AI 随堂思考题
                  </button>
                  <button
                    type="button"
                    onClick={() => askAI('计算 d(x^2*y dx + y*z dy + x*z dz)')}
                    style={{
                      padding: '0.68rem 1.1rem',
                      borderRadius: '999px',
                      border: '1px solid rgba(255,255,255,0.28)',
                      background: 'rgba(255,255,255,0.08)',
                      color: '#fff',
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    试算符号外微分 dω
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>

        <footer className="site-footer">
          <div>
            <strong>外微分 × 张量丛 × 现代 AI</strong> · 交互式微分几何与几何深度学习讲解站
          </div>
          <div>
            全站数学渲染：KaTeX · 3D/2D 实验室与离散 Hodge 分解纯浏览器实时求解 · 支持零配置内置导师与 BYOK Gemini / OpenAI 直连
          </div>
        </footer>
      </main>

      {/* Floating Context-Aware AI Geometry Tutor Drawer */}
      <AITutorDrawer
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
        incomingPrompt={queuedPrompt}
        onConsumePrompt={() => setQueuedPrompt(null)}
      />
    </div>
  );
}
