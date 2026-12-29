import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  ListChecks,
} from 'lucide-react'
import { type LabId, labs, labLink, two } from '../course'
import { saveFile, useCopy } from '../lib/site'
import { ChapterNav } from './Lesson'
import { MathTex } from './MathTex'
import '../styles/code.css'

const files = import.meta.glob<string>('../examples/*.py', { query: '?raw', import: 'default', eager: true })
const source = (id: LabId) => files['../examples/' + id + '.py'].trim()
const tex = String.raw
// Each snippet is also an independently executable Python file.
const entries: Record<LabId, [string, string, string, string, string]> = {
  bundle: [
    '切空间与余切',
    tex`P_x v=v-(x^\mathsf T v)x,\quad\|x\|=1`,
    '从速度中减去法向分量，就得到切向量。余切向量对它做线性测量。',
    '在球面网格的每个单位节点 x 上，将网络预测的三维速度投影到二维切空间。',
    '投影结果为 [1, 2, 0]，与给定余切向量配对得到 0。',
  ],
  transport: [
    '联络与平行移动',
    tex`v_{i+1}=R(n_i\to n_{i+1})\,v_i`,
    '单位球上沿短大圆弧移动向量，可用起终点法向之间的最小旋转表示。',
    '相邻网格点的特征通常位于不同的局部标架。规范等变卷积需要先对齐，再按核的变换律聚合。',
    '回到起点后，向量从 +x 转向 −z，绕 +y 转了 90°。',
  ],
  wedge: [
    '楔积与行列式',
    tex`(\alpha\wedge\beta)(v,u)=\det\!\left(\begin{bmatrix}\alpha\\\beta\end{bmatrix}[v\ u]\right)`,
    '有向面积取决于边的顺序，两列交换会让行列式变号。',
    '三角形的有向面积是两条边张成的平行四边形面积的一半。可逆生成模型的密度变换则使用雅可比行列式的绝对值。',
    '正序为 5，逆序为 −5。',
  ],
  slater: [
    'Slater 行列式',
    tex`\Psi(x_1,x_2)=\frac{\det[\phi_i(x_j)]}{\sqrt{2}}`,
    '列表示电子，行表示轨道。交换同自旋电子的位置时，两列互换。',
    '把各轨道在电子位置的取值排成矩阵。FermiNet 采用行列式来保证所需的反对称性。',
    '振幅约为 0.483892，交换后约为 −0.483892，密度保持在 0.234152 左右。',
  ],
  stokes: [
    '有向边界',
    tex`\langle B_2^\mathsf T\omega,c\rangle=\langle\omega,B_2c\rangle`,
    '把两个面的环流相加，公共边的贡献抵消，只留下正方形的外边界。',
    '关联矩阵 B₂ 的每列记录一个面的有向边界，转置把边信号聚合到面上，可构造单纯复形上的消息传递。',
    '两个面的通量分别为 1、1，边界环流为 2。',
  ],
  symbolic: [
    '外微分与守恒',
    tex`v=(-\partial_y\psi,\partial_x\psi),\qquad\nabla\cdot v=0`,
    '在标准定向的二维欧氏空间中，用星算子旋转梯度。两项混合偏导相减为零。',
    '可以把可微网络当作流函数，使用自动微分得到速度。这样构造的速度满足局部无散约束，边界条件仍需另行处理。',
    '示例位置的散度为 0，浮点误差应小于 10⁻¹⁰。',
  ],
  gradient: [
    'Fisher 度量',
    tex`Gv=\mathrm dL,\qquad\Delta\theta=-\eta v`,
    '度量把切向量映射到余切向量，求解线性方程可反向获得下降所需的方向。',
    '参数更新时按 Fisher 度量衡量步长。这里直接解一个 2 × 2 系统，大模型中可采用分块或 Kronecker 近似。',
    '微分为 [1, −3]，求解后的自然梯度为 [1, −2]。',
  ],
  hodge: [
    'Hodge 拉普拉斯',
    tex`L_1=B_1^\mathsf T B_1+B_2B_2^\mathsf T`,
    '标准内积下，边信号分解为梯度、余恰当分量和调和分量。',
    '一个填充三角形没有孔洞。用两个正交投影重构边信号，再对边特征施加 Hodge 拉普拉斯。',
    '调和分量的范数小于 10⁻⁵，L₁ω 为 [3, 6, 9]。',
  ],
  equivariance: [
    '旋转表示与 e3nn',
    tex`Q(v)=vv^\mathsf T-\tfrac13\|v\|^2I,\quad Q(Rv)=RQ(v)R^\mathsf T`,
    '三维向量按 ℓ = 1 表示旋转。对称无迹二阶矩有五个自由度，对应 ℓ = 2。',
    '将向量和二阶特征放在不同的表示通道。这里用 e3nn 检查 l = 1 的表示矩阵，再验证二阶张量的旋转律。',
    '绕 z 轴转 90°，向量变为 [−2, 1, 3]，两项等变性断言都通过。',
  ],
  flow: [
    '球面插值',
    tex`x_t=\exp_{x_0}(t\log_{x_0}x_1)`,
    '单位球上两个非对跖点间的短弧是一条最短测地线。',
    '沿路径采样 101 个时刻，得到可用于流匹配条件路径的样本。这里仅构造轨迹，不训练网络。',
    '球面路径的中点范数为 1，直线中点范数为 0.5。',
  ],
}

function PythonCode({ code }: { code: string }) {
  const tokens = code.split(
    /(#[^\n]*|"[^"\n]*"|\b(?:from|import|assert|def|return|for|in|True|False|print)\b|\b\d+(?:\.\d*)?(?:e-?\d+)?\b)/g,
  )
  return (
    <pre tabIndex={0} aria-label="Python 示例代码">
      <code>
        {tokens.map((token, i) =>
          i % 2 ? (
            <span
              key={i}
              className={
                token[0] === '#'
                  ? 'comment'
                  : token[0] === '"'
                    ? 'string'
                    : /^\d/.test(token)
                      ? 'number'
                      : 'keyword'
              }
            >
              {token}
            </span>
          ) : (
            token
          ),
        )}
      </code>
    </pre>
  )
}

export function RosettaStone() {
  const selected = new URLSearchParams(location.hash.split('?')[1]).get('topic')
  const item = labs.find((l) => l.id === selected) ?? labs[0]
  const [name, formula, meaning, implementation, expected] = entries[item.id]
  const code = source(item.id)
  const { status, copy } = useCopy(code)
  function save(all = false) {
    const text = all ? labs.map((l) => '# %% ' + l.name + '\n' + source(l.id)).join('\n\n') : code
    saveFile(
      (all ? 'geometry-atlas' : item.id) + '.py',
      new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' }),
    )
  }
  const topic = (id: string) => '#ch5?topic=' + id
  return (
    <article className="wrap inner-page code-page">
      <div className="crumb">
        <a href="#home">首页</a>
        <ChevronRight />
        <a href="#chapters">课程章节</a>
        <ChevronRight />第 5 章
      </div>
      <ChapterNav n={5} />
      <div className="page-title">
        <div>
          <h1>公式与代码</h1>
          <p>每个实验对应一个可单独运行的 Python 示例，附结果与断言。</p>
        </div>
        <button className="btn small" onClick={() => save(true)}>
          <Download size={16} />
          下载全部示例 .py
        </button>
      </div>
      <div className="code-layout">
        <aside>
          <div className="topics" role="navigation" aria-label="代码主题">
            {labs.map((lab, i) => (
              <a key={lab.id} href={topic(lab.id)} aria-current={lab.id === item.id ? 'page' : undefined}>
                <small>{two(i + 1)}</small>
                {entries[lab.id][0]}
              </a>
            ))}
          </div>
          <select
            className="compact-topics"
            value={item.id}
            aria-label="选择代码主题"
            onChange={(e) => (location.hash = topic(e.target.value))}
          >
            {labs.map((lab, i) => (
              <option key={lab.id} value={lab.id}>
                {two(i + 1)}　{entries[lab.id][0]}
              </option>
            ))}
          </select>
          <p className="small-note">
            示例使用 PyTorch，第 09 例还需{' '}
            <a href="https://e3nn.org/" target="_blank" rel="noreferrer">
              e3nn
            </a>
            。本地验证版本为 PyTorch 2.13.0 和 e3nn 0.6.0。
          </p>
        </aside>
        <div className="snippet">
          <div className="section-title">
            <h2>{name}</h2>
            <a className="text-link" href={labLink(item.id)}>
              打开实验
              <ArrowUpRight size={16} />
            </a>
          </div>
          <MathTex math={formula} display />
          <p>
            <b>几何直觉</b>
            {meaning}
          </p>
          <p>
            <b>离散与 AI</b>
            {implementation}
          </p>
          <div className="code-box">
            <div>
              <span>{item.id}.py</span>
              <button onClick={copy}>
                {status === 'done' ? (
                  <>
                    <Check />
                    已复制
                  </>
                ) : (
                  <>
                    <Copy />
                    复制代码
                  </>
                )}
              </button>
              <button onClick={() => save()} aria-label="下载当前代码" title="下载当前代码">
                <Download />
              </button>
            </div>
            <PythonCode code={code} />
          </div>
          {status === 'failed' && <p role="status">剪贴板不可用，请选中代码手动复制，或直接下载脚本。</p>}
          <p>
            <b>验证结果</b>
            {expected}
          </p>
        </div>
      </div>
      <div className="end-links">
        <a className="text-link" href="#ch4">
          <ArrowLeft size={16} />
          上一章
        </a>
        <a className="btn primary" href="#quiz/5">
          本章自测
          <ListChecks size={17} />
        </a>
        <a className="text-link" href="#labs">
          实验目录
          <ArrowRight size={16} />
        </a>
      </div>
    </article>
  )
}
