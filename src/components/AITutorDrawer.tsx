import React, { useEffect, useRef, useState } from 'react';
import { X, Send, Sparkles, Settings2, CheckCircle2, Trash2, GraduationCap } from 'lucide-react';
import { analyzeForm } from '../lib/symbolicExterior';
import { MathTex } from './MathTex';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'local' | 'gemini' | 'openai';
}

interface AITutorDrawerProps {
  open: boolean;
  onClose: () => void;
  incomingPrompt: string | null;
  onConsumePrompt: () => void;
}

type ProviderMode = 'local' | 'gemini' | 'openai';

const QUICK_PROMPTS = [
  '为什么反向传播梯度是余切向量(1-形式)而不是切向量？',
  '如何直观理解 d² = 0 和 ∂² = 0 的对偶？',
  '计算 d(x^2*y dx + y*z dy + x*z dz)',
  '为什么 SE(3) 等变网络不能直接对向量特征用 ReLU？',
  '给我出 2 道外微分与张量丛随堂思考题',
];

const SYSTEM_PROMPT = `你是「外微分 × 张量丛 × 现代 AI」交互网站的专属数学与几何深度学习导师。
请用清晰、富有直觉、严谨且优雅的中文回答用户问题，并在合适的地方使用标准 LaTeX 数学公式（行内公式用 $...$，独立公式块用 $$...$$）。
回答原则：
1. 始终建立「几何画面 → 严格公式 → 现代 AI 映射（如自然梯度、Gauge CNN、e3nn/AlphaFold、Simplicial GNN/Hodge Laplacian、Riemannian Flow Matching）」的三层联系。
2. 回答精炼有条理，避免空泛套话，长度控制在 250–450 字左右，除非用户要求完整证明。`;

/** Render markdown-lite text containing $$...$$ and $...$ math expressions using KaTeX */
const RichMathText: React.FC<{ text: string }> = ({ text }) => {
  // Split display math $$...$$ first
  const blocks = text.split(/(\$\$[\s\S]+?\$\$)/g);

  return (
    <div>
      {blocks.map((block, bi) => {
        if (block.startsWith('$$') && block.endsWith('$$')) {
          const math = block.slice(2, -2).trim();
          return <MathTex key={bi} math={math} display />;
        }

        // Split lines for simple paragraph/list readability
        const lines = block.split('\n');
        return lines.map((line, li) => {
          if (!line.trim()) return <div key={`${bi}-${li}`} style={{ height: '0.45rem' }} />;
          // Split inline math $...$ and **bold**
          const parts = line.split(/(\$[^$\n]+?\$|\*\*[^*\n]+?\*\*|`[^`\n]+?`)/g);
          return (
            <div key={`${bi}-${li}`} style={{ marginBottom: '0.2rem' }}>
              {parts.map((part, pi) => {
                if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
                  return <MathTex key={pi} math={part.slice(1, -1)} />;
                }
                if (part.startsWith('**') && part.endsWith('**')) {
                  return <strong key={pi}>{part.slice(2, -2)}</strong>;
                }
                if (part.startsWith('`') && part.endsWith('`')) {
                  return (
                    <code
                      key={pi}
                      style={{
                        background: 'rgba(15, 23, 42, 0.07)',
                        padding: '0.08rem 0.3rem',
                        borderRadius: '4px',
                        fontSize: '0.84em',
                      }}
                    >
                      {part.slice(1, -1)}
                    </code>
                  );
                }
                return <React.Fragment key={pi}>{part}</React.Fragment>;
              })}
            </div>
          );
        });
      })}
    </div>
  );
};

/** Local symbolic + pedagogical geometry engine (zero-config, always works) */
function runLocalTutor(query: string): string {
  const q = query.trim();
  const ql = q.toLowerCase();

  // 1. Live symbolic exterior derivative detector: e.g., d(P dx + Q dy + R dz) or d(x^2*y)
  const dMatch = q.match(/d\s*\(([^)]+(?:\([^)]*\)[^)]*)*)\)/i);
  if (dMatch && (ql.includes('计算') || ql.includes('求') || q.trim().startsWith('d(') || ql.includes('dx'))) {
    const inner = dMatch[1].trim();
    try {
      if (/d[xyz]/i.test(inner)) {
        // Parse P dx + Q dy + R dz heuristically
        const extract = (axis: 'x' | 'y' | 'z') => {
          const re = new RegExp(`([+-]?\\s*[^+\\-]*?)\\*?\\s*d${axis}(?![\\w])`, 'i');
          const m = inner.match(re);
          if (!m) return '0';
          const raw = m[1].trim().replace(/^\+/, '').trim();
          if (!raw) return '1';
          if (raw === '-') return '-1';
          return raw;
        };
        const P = extract('x');
        const Q = extract('y');
        const R = extract('z');
        const res = analyzeForm(1, [P, Q, R]);
        return `我用内置符号外微分内核为你实时算出了这个 1-形式的外微分：\n\n**输入：**\n$$${res.inputLatex}$$\n**外微分结果（对应三维旋度）：**\n$$${res.derivativeLatex}$$\n**Hodge 对偶与矢量微积分对应：**\n$$${res.vectorCalcFormula}$$\n**自动检验幂零性：** $${res.d2Latex}$ ${res.isClosed ? '（该形式恰好是**闭形式**！）' : ''}\n\n**AI 关联：** ${res.aiConnection}`;
      } else {
        const res = analyzeForm(0, [inner]);
        return `这是一个 0-形式（标量函数），内置符号内核给出：\n\n**全微分 1-形式：**\n$$${res.derivativeLatex}$$\n**梯度对应：** $${res.vectorCalcFormula}$\n**验证：** $${res.d2Latex}$\n\n在深度学习中，这就好比把标量损失 $f(\\theta)$ 微分得到余切梯度场 $\\mathrm{d}f \\in T^*\\Theta$。`;
      }
    } catch {
      // Fall through to conceptual tutor
    }
  }

  // 2. Quiz generator
  if (ql.includes('思考题') || ql.includes('测验') || ql.includes('quiz') || ql.includes('考考')) {
    return `这里为你准备了 **2 道串联几何与 AI 的核心诊断题**：\n\n**题 1（张量丛与优化器）：**\n如果把神经网络权重做坐标缩放 $\\tilde{\\theta} = 10\\theta$，为什么损失微分 $\\mathrm{d}\\mathcal{L}$ 的分量会缩小为 $1/10$，而切向量更新 $\\Delta\\theta$ 却应该放大 $10$ 倍？\n*提示*：回想协变（余切丛 $T^*\\Theta$）与逆变（切丛 $T\\Theta$）的变换律，以及为什么乘上 Fisher 度量逆矩阵 $g^{-1}$ 后两者才能对齐！\n\n**题 2（外微分与守恒 AI）：**\n在无散流体预测任务中，如果你想让神经网络的输出场 $F$ **严格满足** $\\nabla\\cdot F \\equiv 0$（误差为 $0$ 而非靠 soft loss 惩罚），你应该让网络直接预测 $F$，还是预测某个 1-形式势场 $A_\\theta$ 再令 $F = \\star\\mathrm{d}A_\\theta$？为什么？\n\n你可以直接把你的想法发给我，我来帮你点评！`;
  }

  // 3. Natural gradient / covector vs tangent vector / optimizer
  if (
    ql.includes('自然梯度') ||
    ql.includes('余切') ||
    ql.includes('优化器') ||
    ql.includes('fisher') ||
    ql.includes('k-fac') ||
    ql.includes('sgd') ||
    ql.includes('切向量')
  ) {
    return `这是一个极其深刻却常被教材忽略的「几何类型」洞察：\n\n**1. 为什么反向传播得到的是余切向量（1-形式）？**\n微分的本质是线性泛函：给定一个微小参数位移（切向量 $v = \\delta\\theta \\in T_\\theta\\Theta$），损失变化是一阶线性配对\n$$\\delta\\mathcal{L} = \\mathrm{d}\\mathcal{L}(v) = \\sum_i \\frac{\\partial\\mathcal{L}}{\\partial\\theta^i} v^i$$\n在几何上，$\\mathrm{d}\\mathcal{L}$ 是一组**等高面层片**（属于余切丛 $T^*\\Theta$），而参数更新 $\\Delta\\theta$ 是一支**位移箭头**（属于切丛 $T\\Theta$）。两者甚至不在同一个向量空间里！\n\n**2. 度量张量 $g_{ij}$ 扮演「音乐同构」桥梁**\n要从余切向量变出切向量，必须依赖黎曼度量 $g$ 升指标（$\\sharp$ 同构）：\n$$\\Delta\\theta = -\\eta\\, g^{-1}(\\theta)\\,\\mathrm{d}\\mathcal{L}(\\theta) \\in T_\\theta\\Theta$$\n\n**3. 现代大模型优化器都在近似 $g^{-1}$**\n- **Vanilla SGD**：硬设 $g = I$，在条件数 $\\kappa$ 很大时剧烈震荡；\n- **Adam**：用对角二阶矩近似对角度量；\n- **K-FAC / Shampoo / Muon**：用 Kronecker 因子或正交矩阵近似非对角 Fisher/Hessian 度量，因此能在弯曲参数流形上沿更接近测地线的方向收敛！`;
  }

  // 4. SE(3) / ReLU / Equivariant / Tensor Field Network / AlphaFold
  if (
    ql.includes('relu') ||
    ql.includes('se(3)') ||
    ql.includes('等变') ||
    ql.includes('e3nn') ||
    ql.includes('alphafold') ||
    ql.includes('张量场')
  ) {
    return `**为什么不能直接对 $\\ell=1$ 向量特征做逐分量 ReLU？**\n\n假设某原子上的 3D 受力向量特征是 $v = (1, -1, 0) \\in T_p\\mathbb{R}^3$。\n- 若先做逐分量 ReLU 再旋转 $90^\\circ$：$\\operatorname{ReLU}(v) = (1, 0, 0) \\xrightarrow{R} (0, 1, 0)$；\n- 若先旋转 $90^\\circ$ 再做 ReLU：$Rv = (1, 1, 0) \\xrightarrow{\\operatorname{ReLU}} (1, 1, 0)$！\n\n两者不相等！逐坐标截断偷偷依赖了人为选定的 $(x,y,z)$ 坐标轴，**破坏了 $SO(3)$ 张量丛的等变性**。\n\n**等变张量网络（TFN / e3nn / Equiformer / AlphaFold）的优雅解法：**\n把节点特征分解为 $SO(3)$ 不可约表示直和 $V_0 \\oplus V_1 \\oplus V_2 \\oplus \\cdots$：\n1. **门控非线性（Norm / Gated Nonlinearity）**：只对**旋转不变的模长** $\\|v\\|$（它是 $\\ell=0$ 标量！）过 $\\sigma(\\|v\\| + b)$，再数乘回向量 $v$；\n2. **特征混合**：用 **Clebsch–Gordan 张量积** $\\otimes_{\\text{CG}}$ 把 $\\ell_1$ 与 $\\ell_2$ 几何特征耦合成新的 $\\ell_3$ 张量，保证 $f(Rx) = D(R)f(x)$ 严格成立（误差恒为 $0$）！`;
  }

  // 5. Parallel transport / holonomy / Gauge CNN / Curvature
  if (
    ql.includes('平行移动') ||
    ql.includes('和乐') ||
    ql.includes('gauge') ||
    ql.includes('曲率') ||
    ql.includes('球面') ||
    ql.includes('环面')
  ) {
    return `**为什么弯曲流形上的卷积必须引入「平行移动」与「规范等变」？**\n\n在平坦图片 $\\mathbb{R}^2$ 上，所有像素共享同一个全局“上北下南”坐标系，所以 CNN 卷积核可以直接平移相乘。但在球面 $S^2$（如天气大模型 GraphCast）或 3D 网格上：\n1. **没有全局无奇点标架**（毛球定理），每个点 $p$ 只能自选局部正交标架（称为一次**规范选择 / Gauge**）；\n2. **曲率导致路径依赖和乐（Holonomy）**：正如你在 Lab 01 看到的，把向量沿球面测地三角形平行移动一圈回来，会转过高斯–博内角\n$$\\Delta\\theta = \\iint_D K\\,\\mathrm{d}A$$\n\n**Gauge Equivariant CNN（Cohen et al., ICML 2019）的做法：**\n在把邻居 $q$ 的特征聚合到中心点 $p$ 之前，先用 Levi-Civita 联络的**平行移动矩阵** $g_{p\\leftarrow q} \\in SO(2)$ 把 $q$ 处切空间的特征对齐到 $p$ 处切空间：\n$$(K \\star f)(p) = \\sum_{q \\in \\mathcal{N}(p)} K(\\log_p q)\\,\\rho(g_{p\\leftarrow q})\\,f(q)$$\n这样无论每个点怎么旋转局部参考系，网络输出都作为**张量丛截面** $s \\in \\Gamma(E)$ 严格协变！`;
  }

  // 6. d^2 = 0, Stokes, DEC, Hodge Laplacian, Cohomology
  if (
    ql.includes('d²') ||
    ql.includes('d^2') ||
    ql.includes('斯托克斯') ||
    ql.includes('hodge') ||
    ql.includes('dec') ||
    ql.includes('拓扑') ||
    ql.includes('孔洞') ||
    ql.includes('上同调') ||
    ql.includes('守恒')
  ) {
    return `**「边界的边界为空」$\\partial^2 = 0$ 与「外微分两次为零」$\\mathrm{d}^2 = 0$ 是一枚硬币的两面！**\n\n1. **广义斯托克斯定理的对偶本质**：\n$$\\int_\\Omega \\mathrm{d}\\omega = \\int_{\\partial\\Omega} \\omega \\iff \\langle \\Omega, \\mathrm{d}\\omega \\rangle = \\langle \\partial\\Omega, \\omega \\rangle$$\n连用两次得到 $\\langle \\Omega, \\mathrm{d}^2\\omega \\rangle = \\langle \\partial^2\\Omega, \\omega \\rangle = 0$！比如一个实心球体的边界是闭合球面，闭合球面本身没有边界（$\\partial^2 = 0$）。在网格上，相邻格胞的共享边方向相反精确抵消。\n\n2. **离散外微积分（DEC）与矩阵写法**：\n在三角网格上，边界算子就是点–边关联矩阵 $B_1$ 和边–面关联矩阵 $B_2$，天然满足 $B_1 B_2 = 0$；它们的转置就是离散外微分 $\\mathrm{d}_0 = B_1^\\top, \\mathrm{d}_1 = B_2^\\top$，因此 $\\mathrm{d}_1\\mathrm{d}_0 = 0$ 恒成立！\n\n3. **Hodge 拉普拉斯与 AI 两大杀手锏**：\n- **拓扑深度学习（Simplicial GNN）**：用 $L_1 = B_1^\\top B_1 + B_2 B_2^\\top$ 同时沿点与面传递高阶边信息，其零空间 $\\ker(L_1)$ 的维数恰好等于孔洞数（第一贝蒂数 $b_1$），能捕捉绕洞的调和流！\n- **硬守恒物理 AI（Conservation PINN）**：让网络预测势场 $A_\\theta$ 并通过外微分输出 $F = \\mathrm{d}A_\\theta$，借助 $\\mathrm{d}^2 = 0$ 把无散/无磁单极子定律以 $0$ 误差写进架构！`;
  }

  // 7. Wedge product / k-forms / Jacobian / Normalizing flows / Flow Matching
  if (
    ql.includes('楔积') ||
    ql.includes('层片') ||
    ql.includes('蜂巢') ||
    ql.includes('行列式') ||
    ql.includes('雅可比') ||
    ql.includes('流匹配') ||
    ql.includes('扩散')
  ) {
    return `**为什么 1-形式画成平行层片、2-形式画成蜂巢格胞，且它直接连着现代生成式 AI？**\n\n- **1-形式 $\\alpha$（层片堆栈）**：切向量 $v$ 穿过多少片等值面，数值 $\\alpha(v)$ 就是多少——完全不需要尺子（度量）就能定义测量！\n- **楔积 $\\alpha \\wedge \\beta$（交织格胞）**：两组层片斜交切出有向平行四边形网格；交换次序定向翻转（$\\alpha \\wedge \\beta = -\\beta \\wedge \\alpha$），一旦共线格胞退化为零（$\\alpha \\wedge \\alpha = 0$）。\n- **行列式与 Normalizing Flows**：对坐标变换 $y = f(x)$ 做拉回（Pullback），最高阶体积形式自动乘上雅可比行列式：\n$$f^*(\\mathrm{d}y^1\\wedge\\cdots\\wedge\\mathrm{d}y^n) = \\det(J_f)\\,\\mathrm{d}x^1\\wedge\\cdots\\wedge\\mathrm{d}x^n$$\n这正是可逆流模型（Normalizing Flows）里概率密度变换公式的几何来源！\n- **流形流匹配（Riemannian Flow Matching）**：在 $SO(3)$ 或环面 $T^n$ 上生成蛋白质/分子时，学一个时变切向量场 $v_t \\in \\Gamma(TM)$，密度演化由连续性方程控制，其中的散度正是 $\\operatorname{div}_g(v) = \\star\\mathrm{d}\\star(v^\\flat)$。`;
  }

  // Default comprehensive guidance
  return `很好的问题！我们可以从**几何直觉 × 现代 AI**的角度来拆解「${q.slice(0, 32)}${q.length > 32 ? '...' : ''}」：\n\n- **张量丛 $T^{(r,s)}M$** 把流形上每一点局部不同的切空间 $T_pM$ 与余切空间 $T_p^*M$ 粘合成统一舞台；AI 中的特征图本质上是丛上的**光滑截面** $s \\in \\Gamma(E)$。\n- **外微分 $\\mathrm{d}$** 统一了梯度、旋度与散度，其核心法则 $\\mathrm{d}^2 = 0$ 与斯托克斯定理 $\\int_\\Omega \\mathrm{d}\\omega = \\int_{\\partial\\Omega}\\omega$ 直接驱动了离散外微积分（DEC）、Hodge 拉普拉斯图网络与守恒律 PINN。\n\n你可以试试：\n1. 直接让我**符号计算**，例如输入 \`计算 d(-y dx + x dy + z^2 dz)\`；\n2. 问我关于**自然梯度、SE(3) 等变网络、平行移动、Hodge 分解**的具体机制；\n3. 点击右上角齿轮图标接入你自己的 **Gemini / OpenAI API Key**，解锁完全自由的深度对话！`;
}

export const AITutorDrawer: React.FC<AITutorDrawerProps> = ({
  open,
  onClose,
  incomingPrompt,
  onConsumePrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      source: 'local',
      content:
        '你好！我是你的 **AI 几何导师**。\n\n我默认运行在**零配置内置几何与符号引擎**模式：你可以直接问我关于**张量丛、外微分、斯托克斯定理、自然梯度、e3nn 等变网络、Hodge 拉普拉斯**的任何问题，甚至直接输入 `计算 d(x^2*y dx + y*z dy)` 让我现场推导！\n\n点击右上角齿轮还可随时接入你自己的 **Gemini / OpenAI API Key** 进行自由深度探讨。',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [provider, setProvider] = useState<ProviderMode>(() => {
    return (localStorage.getItem('eta_ai_provider') as ProviderMode) || 'local';
  });
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem('eta_ai_key') || '');
  const [modelName, setModelName] = useState<string>(
    () => localStorage.getItem('eta_ai_model') || 'gemini-2.5-flash'
  );
  const [baseUrl, setBaseUrl] = useState<string>(
    () => localStorage.getItem('eta_ai_baseurl') || 'https://api.openai.com/v1'
  );

  const messagesWrapRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    localStorage.setItem('eta_ai_provider', provider);
  }, [provider]);
  useEffect(() => {
    localStorage.setItem('eta_ai_key', apiKey);
  }, [apiKey]);
  useEffect(() => {
    localStorage.setItem('eta_ai_model', modelName);
  }, [modelName]);
  useEffect(() => {
    localStorage.setItem('eta_ai_baseurl', baseUrl);
  }, [baseUrl]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      if (messagesWrapRef.current) {
        messagesWrapRef.current.scrollTop = messagesWrapRef.current.scrollHeight;
      }
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
    return () => cancelAnimationFrame(raf);
  }, [messages, loading, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      if (provider === 'gemini' && apiKey.trim()) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          modelName || 'gemini-2.5-flash'
        )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
        const history = messages.slice(-6).map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }],
        }));
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [...history, { role: 'user', parts: [{ text: trimmed }] }],
          }),
        });
        if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
        const json = await res.json();
        const reply =
          json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') ||
          '（未收到有效文本回复）';
        setMessages((prev) => [
          ...prev,
          { id: `a_${Date.now()}`, role: 'assistant', content: reply, source: 'gemini' },
        ]);
      } else if (provider === 'openai' && apiKey.trim()) {
        const url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey.trim()}`,
          },
          body: JSON.stringify({
            model: modelName || 'gpt-4o-mini',
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
              { role: 'user', content: trimmed },
            ],
          }),
        });
        if (!res.ok) throw new Error(`API HTTP ${res.status}`);
        const json = await res.json();
        const reply = json?.choices?.[0]?.message?.content || '（未收到有效文本回复）';
        setMessages((prev) => [
          ...prev,
          { id: `a_${Date.now()}`, role: 'assistant', content: reply, source: 'openai' },
        ]);
      } else {
        // Zero-config smart local engine
        await new Promise((r) => setTimeout(r, 220));
        const reply = runLocalTutor(trimmed);
        setMessages((prev) => [
          ...prev,
          { id: `a_${Date.now()}`, role: 'assistant', content: reply, source: 'local' },
        ]);
      }
    } catch (err) {
      const fallback = runLocalTutor(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          source: 'local',
          content: `> 外部 API 调用失败（${err instanceof Error ? err.message : '网络错误'}），已自动切回内置几何导师引擎为你作答：\n\n${fallback}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Auto-dispatch context prompt from any interactive lab
  useEffect(() => {
    if (open && incomingPrompt) {
      const p = incomingPrompt;
      onConsumePrompt();
      void sendMessage(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, incomingPrompt]);

  if (!open) return null;

  return (
    <>
      <div className="tutor-backdrop" onClick={onClose} />
      <aside className="tutor-drawer" aria-label="AI 几何导师">
        <div className="tutor-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #6d28d9, #0284c7)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <GraduationCap size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.2 }}>AI 几何直觉导师</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                {provider === 'local' || !apiKey
                  ? '内置符号+教学引擎 (免 Key 就绪)'
                  : provider === 'gemini'
                  ? `已连接 Gemini (${modelName})`
                  : `已连接 OpenAI 兼容 (${modelName})`}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <button
              type="button"
              title="配置 Gemini / OpenAI API Key"
              onClick={() => setShowSettings((s) => !s)}
              style={{
                border: '1px solid var(--border-light)',
                background: showSettings ? '#ede9fe' : '#fff',
                color: showSettings ? '#6d28d9' : 'var(--ink-secondary)',
                borderRadius: 8,
                padding: '0.4rem',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Settings2 size={16} />
            </button>
            <button
              type="button"
              title="关闭导师面板"
              onClick={onClose}
              style={{
                border: '1px solid var(--border-light)',
                background: '#fff',
                color: 'var(--ink-secondary)',
                borderRadius: 8,
                padding: '0.4rem',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {showSettings && (
          <div className="tutor-settings-panel">
            <div style={{ fontWeight: 600, color: 'var(--ink-primary)', display: 'flex', justifyContent: 'space-between' }}>
              <span>AI 模型接入配置（仅保存在浏览器本地）</span>
              {apiKey && (
                <button
                  type="button"
                  onClick={() => {
                    setApiKey('');
                    setProvider('local');
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#e11d48',
                    fontSize: '0.74rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.2rem',
                  }}
                >
                  <Trash2 size={12} /> 清除 Key
                </button>
              )}
            </div>
            <select value={provider} onChange={(e) => {
              const p = e.target.value as ProviderMode;
              setProvider(p);
              if (p === 'gemini' && !modelName.includes('gemini')) setModelName('gemini-2.5-flash');
              if (p === 'openai' && modelName.includes('gemini')) setModelName('gpt-4o-mini');
            }}>
              <option value="local">内置几何与符号引擎（零配置免费离线）</option>
              <option value="gemini">Google Gemini API（BYOK 浏览器直连）</option>
              <option value="openai">OpenAI / DeepSeek / 兼容接口（BYOK）</option>
            </select>

            {provider !== 'local' && (
              <>
                <input
                  type="password"
                  placeholder={provider === 'gemini' ? '粘贴 Gemini API Key (AIza...)' : '粘贴 API Key (sk-...)'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
                <div style={{ display: 'grid', gridTemplateColumns: provider === 'openai' ? '1fr 1fr' : '1fr', gap: '0.45rem' }}>
                  <input
                    type="text"
                    placeholder="模型名 (如 gemini-2.5-flash)"
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                  />
                  {provider === 'openai' && (
                    <input
                      type="text"
                      placeholder="Base URL (如 https://api.openai.com/v1)"
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                    />
                  )}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <CheckCircle2 size={13} color="#059669" /> Key 仅存于 localStorage，不会上传至任何第三方中转。
                </div>
              </>
            )}
          </div>
        )}

        <div className="tutor-messages" ref={messagesWrapRef}>
          {messages.map((m) => (
            <div key={m.id} className={`tutor-msg ${m.role}`}>
              {m.role === 'assistant' ? <RichMathText text={m.content} /> : m.content}
            </div>
          ))}
          {loading && (
            <div className="tutor-msg assistant" style={{ color: 'var(--ink-muted)' }}>
              <Sparkles size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
              正在推演几何结构与公式…
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="tutor-quick-prompts">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              className="quick-prompt-pill"
              onClick={() => void sendMessage(qp)}
            >
              {qp}
            </button>
          ))}
        </div>

        <form
          className="tutor-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
        >
          <input
            type="text"
            placeholder="提问概念，或输入：计算 d(x^2*y dx + y*z dy)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn-primary" style={{ padding: '0.55rem 0.9rem' }} disabled={loading}>
            <Send size={15} />
          </button>
        </form>
      </aside>
    </>
  );
};
