import React, { useState } from 'react';
import { Code2, ChevronDown, ChevronUp } from 'lucide-react';
import { MathTex } from './MathTex';

interface RosettaEntry {
  id: string;
  category: 'bundle' | 'exterior' | 'ai';
  concept: string;
  symbol: string;
  geometryIntuition: string;
  discreteForm: string;
  aiRole: string;
  codeLang: string;
  code: string;
}

const ENTRIES: RosettaEntry[] = [
  {
    id: 'tangent-bundle',
    category: 'bundle',
    concept: '切丛 (Tangent Bundle)',
    symbol: 'TM = \\bigsqcup_{p \\in M} T_pM',
    geometryIntuition: '在流形每一点贴上局部切空间（速度/方向箭头集合）粘合而成的 2n 维光滑流形。',
    discreteForm: '网格顶点/面上的局部 2D 切平面标架',
    aiRole: '流形流匹配（Riemannian Flow Matching）学习的时变速度场 v_t ∈ Γ(TM)；参数更新步 Δθ ∈ TΘ。',
    codeLang: 'PyTorch (Riemannian Flow Matching)',
    code: `# 在球面 S^2 上投影任意欧氏网络输出到切空间 T_x S^2\ndef project_tangent_sphere(x, v):\n    return v - (x * v).sum(dim=-1, keepdim=True) * x`,
  },
  {
    id: 'cotangent-bundle',
    category: 'bundle',
    concept: '余切丛与 1-形式 (Cotangent Bundle)',
    symbol: 'T^*M, \\; \\alpha \\in \\Omega^1(M)',
    geometryIntuition: '衡量切向量的线性标尺（平行等高面层片）；无需度量即可求全微分 df。',
    discreteForm: '边上定义的有向信号 / 1-上链 ω ∈ C¹（流量、电位差）',
    aiRole: '反向传播得到的损失微分 dL ∈ T*Θ；自然梯度需用 Fisher 逆度量 g⁻¹ 升指标后才能更新参数。',
    codeLang: 'PyTorch (Natural Gradient / K-FAC)',
    code: `# 余切向量 grad_covec ∈ T*Θ 经度量逆矩阵升指标为切向量 Δθ ∈ TΘ\nfisher = compute_empirical_fisher(model, batch)\nnat_step = torch.linalg.solve(fisher + damping * I, grad_covec)\ntheta -= lr * nat_step`,
  },
  {
    id: 'tensor-section',
    category: 'bundle',
    concept: '(r,s)-张量丛截面 (Section)',
    symbol: 's \\in \\Gamma\\!\\left(T^{(r,s)}M\\right)',
    geometryIntuition: '在流形每个底点 p 平滑挑选出一个 (r,s) 型张量；换坐标时按 J^r ⊗ (J⁻ᵀ)^s 协同变换。',
    discreteForm: '每个节点或面上的不可约表示通道特征',
    aiRole: '几何深度学习的核心对象：SE(3) 等变 GNN (e3nn / Equiformer / AlphaFold) 中的 ℓ=0,1,2 节点特征场。',
    codeLang: 'e3nn (PyTorch Equivariant Tensor Bundle)',
    code: `from e3nn import o3\n# 定义混合阶张量丛纤维：16个标量(ℓ=0) + 8个向量(ℓ=1) + 4个二阶无迹张量(ℓ=2)\nirreps_in  = o3.Irreps("16x0e + 8x1o + 4x2e")\nirreps_out = o3.Irreps("16x0e + 8x1o")\ntp = o3.FullyConnectedTensorProduct(irreps_in, o3.Irreps("1o"), irreps_out)`,
  },
  {
    id: 'wedge',
    category: 'exterior',
    concept: '楔积与外幂丛 (Wedge Product)',
    symbol: '\\alpha \\wedge \\beta \\in \\Lambda^k T^*M',
    geometryIntuition: '把 k 个 1-形式编织成有向 k 维蜂巢/体积元；交换相邻项反号，重复项归零。',
    discreteForm: '高阶单形（三角形、四面体）上的有向面积与体积权重',
    aiRole: 'Normalizing Flows 坐标变换的雅可比行列式体积元；反对称双线性注意力与 Fermionic 神经网络（FermiNet）波函数。',
    codeLang: 'PyTorch (FermiNet / Determinant Volume Form)',
    code: `# 费米子量子化学 AI：用 Slater 行列式（n-形式楔积）严格满足反对称性\n# psi(r_1, ..., r_n) = det[ phi_i(r_j) ] = (phi_1 ∧ ... ∧ phi_n)(r_1..r_n)\nsign, logabsdet = torch.linalg.slogdet(orbital_matrix)`,
  },
  {
    id: 'exterior-d',
    category: 'exterior',
    concept: '外微分与幂零性 (Exterior Derivative)',
    symbol: '\\dd:\\Omega^k \\to \\Omega^{k+1},\\; \\dd^2 = 0',
    geometryIntuition: '无需度量的普适微分算子，三维下依次化身为 grad、curl、div；d²=0 对偶于「边界的边界为空」。',
    discreteForm: '关联矩阵转置 d₀ = B₁ᵀ（点→边差分）, d₁ = B₂ᵀ（边→面环流）',
    aiRole: '结构保持 PINN 与神经守恒律：学势场 A_θ 并输出 F = dA_θ，以架构硬约束保证无散/无旋守恒律 0 误差！',
    codeLang: 'PyTorch (Hard Divergence-Free Neural Field via d²=0)',
    code: `# 2D 不可压缩流体 AI：预测标量流函数 ψ_θ (0-形式)，取 ★dψ_θ 自动保证 ∇·v ≡ 0\npsi = mlp(xy).sum()\ngrad_psi = torch.autograd.grad(psi, xy, create_graph=True)[0]\nv_div_free = torch.stack([grad_psi[:, 1], -grad_psi[:, 0]], dim=-1)  # ★dψ`,
  },
  {
    id: 'hodge-laplacian',
    category: 'ai',
    concept: 'Hodge 星算子与拉普拉斯',
    symbol: '\\Delta_k = \\dd\\delta + \\delta\\dd,\\; L_1 = B_1^\\top B_1 + B_2 B_2^\\top',
    geometryIntuition: '结合度量把 k-形式对偶到 (n-k)-形式，并把任意流正交分解为梯度 + 旋度 + 绕洞调和三部分。',
    discreteForm: '单纯形复形上的高阶 Hodge 拉普拉斯矩阵 L_k',
    aiRole: '拓扑深度学习（Simplicial Attention / HodgeNet）：在边与面上做消息传递，识别图的环路、交通瓶颈与分子芳香环。',
    codeLang: 'PyTorch (Simplicial / Hodge Layer)',
    code: `# 1-上链边特征 X_1 上的 Hodge 拉普拉斯消息传递\nL1_down = B1.T @ B1   # 通过共享顶点传递（梯度耦合）\nL1_up   = B2 @ B2.T   # 通过共享三角形面传递（旋度耦合）\nX1_next = F.gelu(X1 @ W0 + L1_down @ X1 @ W1 + L1_up @ X1 @ W2)`,
  },
  {
    id: 'connection',
    category: 'ai',
    concept: '联络与平行移动 (Connection & Transport)',
    symbol: '\\nabla_X Y,\\; g_{p\\leftarrow q} \\in SO(d)',
    geometryIntuition: '定义弯曲空间中相邻切空间的向量比较规则；绕闭环平移的转角揭露黎曼曲率。',
    discreteForm: '相邻网格面局部标架之间的 2D 旋转角矩阵 R(θ_pq)',
    aiRole: 'Gauge Equivariant CNN（球面/3D 网格卷积）的核心算子，保证特征跨曲面传输不受局部标架选取影响。',
    codeLang: 'PyTorch (Gauge Equivariant Mesh Conv)',
    code: `# 将邻居切特征 f_q 经平行移动旋转矩阵 R_pq 对齐到 p 点切空间后再卷积\nf_aligned = torch.einsum("eij,ej->ei", R_parallel_transport, f_src)\nmsg = kernel_weight(rel_log_map) @ f_aligned`,
  },
];

export const RosettaStone: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'bundle' | 'exterior' | 'ai'>('all');
  const [openCodeId, setOpenCodeId] = useState<string | null>('exterior-d');

  const rows = filter === 'all' ? ENTRIES : ENTRIES.filter((e) => e.category === filter);

  return (
    <div className="rosetta-wrap">
      <div className="rosetta-toolbar">
        <div>
          <strong style={{ fontSize: '0.96rem' }}>几何–离散–AI 全景罗塞塔石碑</strong>
          <div style={{ fontSize: '0.79rem', color: 'var(--ink-muted)' }}>
            点击任意行右侧「代码映射」展开对应的最小 PyTorch / e3nn / DEC 实现片段
          </div>
        </div>
        <div className="seg-group" style={{ maxWidth: '390px' }}>
          {(
            [
              ['all', '全部概念'],
              ['bundle', '张量丛'],
              ['exterior', '外微分'],
              ['ai', 'AI 架构'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              style={{
                padding: '0.38rem 0.72rem',
                borderRadius: '8px',
                border: '1px solid var(--border-strong)',
                background: filter === id ? 'var(--ink-primary)' : '#fff',
                color: filter === id ? '#fff' : 'var(--ink-secondary)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rosetta-table-scroll">
        <table className="rosetta-table">
          <thead>
            <tr>
              <th style={{ minWidth: 165 }}>几何概念 &amp; 符号</th>
              <th style={{ minWidth: 210 }}>几何直觉</th>
              <th style={{ minWidth: 185 }}>离散网格 (DEC)</th>
              <th style={{ minWidth: 245 }}>现代 AI / 深度学习映射</th>
              <th style={{ minWidth: 105 }}>代码</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const isOpen = openCodeId === r.id;
              return (
                <React.Fragment key={r.id}>
                  <tr>
                    <td>
                      <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{r.concept}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--sem-ai)' }}>
                        <MathTex math={r.symbol} />
                      </div>
                    </td>
                    <td style={{ color: 'var(--ink-secondary)' }}>{r.geometryIntuition}</td>
                    <td style={{ color: 'var(--ink-secondary)', fontSize: '0.84rem' }}>{r.discreteForm}</td>
                    <td style={{ color: 'var(--ink-primary)', fontWeight: 500 }}>{r.aiRole}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setOpenCodeId(isOpen ? null : r.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          padding: '0.35rem 0.66rem',
                          borderRadius: '8px',
                          border: '1px solid rgba(124, 58, 237, 0.28)',
                          background: isOpen ? 'rgba(124, 58, 237, 0.12)' : '#fff',
                          color: '#5b21b6',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        <Code2 size={13} />
                        {isOpen ? '收起' : '代码'}
                        {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={5} style={{ background: '#f8fafc', paddingTop: '0.45rem', paddingBottom: '1rem' }}>
                        <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                          {r.codeLang}
                        </div>
                        <pre className="code-snippet-box">
                          <code>{r.code}</code>
                        </pre>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
