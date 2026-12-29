import { analyzeForm, type FormDegree } from './symbolicExterior.ts'
import { chapters, labs, labLink, type LabId } from '../course.ts'

export type Provider = 'local' | 'gemini' | 'openai'
export interface Config {
  provider: Provider
  base: string
  model: string
  key: string
}
export type Message = {
  role: 'assistant' | 'user'
  text: string
  link?: string
  source?: Provider
  failed?: boolean
}
export const initialConfig: Config = {
  provider: 'local',
  base: 'https://api.openai.com/v1',
  model: '',
  key: '',
}
const system =
  '你是几何图谱课程的中文数学导师。先用实验或反例建立直觉，再逐步说明公式和适用条件。区分教学示例和实际训练结果。使用 $...$ 或 $$...$$ 标记数学公式。'

/** Read the balanced expression after d(...). Keep additive terms inside coefficient parentheses intact. */
export function readForm(input: string): { degree: FormDegree; values: string[] } | null {
  const start = /(?:^|[^a-z])d\s*\(/i.exec(input)
  if (!start) return null
  const body = input
    .slice(start.index + start[0].length)
    .replaceAll('−', '-')
    .replaceAll('∧', '^')
  let depth = 0,
    stop = -1,
    last = 0
  const terms: string[] = []
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '(') depth++
    if (body[i] === ')') {
      if (!depth) {
        stop = i
        break
      }
      depth--
    }
    if (depth === 0 && i > last && /[+-]/.test(body[i]) && !/[*/^]$/.test(body.slice(0, i).trimEnd())) {
      terms.push(body.slice(last, i))
      last = i
    }
  }
  if (stop <= 0 || !body.slice(0, stop).trim()) throw new Error('请把完整的表达式写在 d( ) 中。')
  terms.push(body.slice(last, stop))
  if (!/d[xyz]/i.test(body.slice(0, stop))) return { degree: 0, values: [body.slice(0, stop)] }
  const values = ['', '', '']
  let degree: FormDegree | undefined
  for (const piece of terms) {
    const m = piece
      .replace(/\s/g, '')
      .toLowerCase()
      .match(/^(.*?)(d[xyz](?:\^d[xyz]){0,2})$/)
    if (!m) throw new Error('每一项都要带相同阶数的基，例如 (x+y) dx + x dy。')
    const basis = m[2].replace(/[\^d]/g, '')
    if (degree && degree !== basis.length) throw new Error('请使用同阶数的形式。')
    degree = basis.length as FormDegree
    if (new Set(basis).size !== basis.length) continue
    const pos =
      degree === 1
        ? 'xyz'.indexOf(basis)
        : degree === 2
          ? ['yz', 'zx', 'xy'].findIndex((k) => k === basis || k === basis[1] + basis[0])
          : 0
    const backwards =
      (degree === 2 && !['yz', 'zx', 'xy'].includes(basis)) ||
      (degree === 3 && !['xyz', 'yzx', 'zxy'].includes(basis))
    const prefix = m[1].replace(/\*$/, '')
    const coeff = ['', '+', '-'].includes(prefix) ? prefix + '1' : prefix
    values[pos] += (backwards ? '-' : values[pos] ? '+' : '') + '(' + coeff + ')'
  }
  return { degree: degree!, values: values.slice(0, degree === 3 ? 1 : 3).map((t) => t || '0') }
}

const tex = String.raw
const help: Record<LabId, string> = {
  bundle: tex`先看切平面上的等值线。切向量 v 表示运动，余切向量 α 表示测量。二者配对 $\alpha(v)$ 表示沿 v 每单位时间跨过的有向层数。

把箭头调到与等值线平行，读数会变为 0。再把箭头反向，读数符号会翻转。这也解释了为什么微分本身还没有指定一个最陡方向。`,
  transport: tex`每一小步都把速度留在切平面里，并要求它的切向变化为零。绕弯曲的区域一圈，局部规则可能累积出一个转角。

把球面上两条经线的夹角改成 60°，面积就是球面的十二分之一，曲率积分为 $\pi/3$。网格网络合并不同点的向量特征时，也需要先选定对齐规则。`,
  wedge: tex`把 v、u 作为两列，分别用 α、β 测量它们。所得二阶矩阵的行列式就是楔积的读数。
$$\alpha(v)\beta(u)-\alpha(u)\beta(v)$$
对调两列会改变符号。如果两列成比例，两项相消。现在试着同时交换两列和两行，看看读数是否恢复。`,
  slater: tex`Slater 行列式的两列分别在电子 1 和 2 的位置上取值。交换同自旋电子使两列互换，因而 $\Psi$ 变号，$|\Psi|^2$ 保持不变。

将两个位置调成相同数值，两列就完全相同，波函数为零。这个一维模型只展示空间反对称性。`,
  stokes: tex`让相邻小方格各自逆时针绕一圈。它们经过共享边时方向相反，所以相加后只剩区域边界。
$$\int_D \mathrm d\omega=\int_{\partial D}\omega$$
带孔区域还有内边界。角度形式沿外圈积分得到 $2\pi$，内圈沿顺时针得到 $-2\pi$。只算外圈就会漏掉这一项。`,
  symbolic: tex`先对每个系数求偏导，再把新得到的微分基放在原有基的左侧。重复的基使该项为零，交换两个不同的基引入负号。
$$\mathrm d(P\,\mathrm dx+Q\,\mathrm dy)=(Q_x-P_y)\,\mathrm dx\wedge\mathrm dy$$
这里 P、Q 只依赖 x、y。连续做两次外微分时，光滑系数的混合偏导对称，楔积反对称，因此相消。离散版本对应边界的边界为零。`,
  gradient: tex`反向传播给出的是线性测量 $\mathrm dL$。要得到能更新参数的向量，需要用度量比较长度。自然梯度求解 $Gv=\mathrm dL$，普通梯度对应坐标中的单位度量。

在本例里 Fisher 矩阵正好是损失 Hessian。当学习率超过 $2/\kappa$，普通梯度的陡峭方向分量不再收缩。试着把条件数改成 1，再比较两条轨迹。`,
  hodge: tex`在标准离散内积下，边流由三份正交信号构成。
$$\omega=B_1^\mathsf T\phi+B_2\psi+h$$
梯度来自点势，旋度来自面势。调和流既没有节点净流入，也没有局部面环流。填掉中心孔洞，调和空间就消失。由 $B_1 B_2=0$，任何面势产生的边流都自动满足节点守恒。`,
  equivariance: tex`比较同一个构型的两种顺序。先预测力再旋转，与先旋转再预测力，结果应一致。距离网络的输入在刚体变换下保持不变，因此能量不变，负梯度随旋转而转。

坐标网络没有这种保证。逐分量 ReLU 同样可能破坏等变性，例如先把正 x 方向旋转 180° 再截断，会得到零向量。`,
  flow: tex`在单位球上，切向速度满足 $x\cdot v=0$。因此平方范数的导数为 $2x\cdot v=0$，轨迹一直留在球面上。

把端点夹角调为 120°、进度调为 50%。沿直线走到的中点半径只有 0.5，沿测地线走到的点半径仍为 1。流匹配可利用这种路径的切向速度构造训练目标。`,
}
const terms: [LabId, RegExp][] = [
  ['slater', /slater|电子|费米|fermi|波函数|轨道/i],
  ['transport', /平行移动|和乐|holonomy|gauge|规范|联络|闭路|方向变了/i],
  ['equivariance', /se\(3\)|so\(3\)|等变|分子|e3nn|旋转|relu/i],
  ['gradient', /反向传播|损失|自然梯度|sgd|fisher|梯度下降|优化器|参数更新/i],
  ['flow', /流匹配|测地线|球面插值|生成模型|flow matching/i],
  ['hodge', /hodge 分解|调和|边信号|拉普拉斯|dec|守恒|pinn|单纯/i],
  ['stokes', /边界|斯托克斯|stokes|环流|闭形式|恰当|孔洞|上同调|格林/i],
  ['wedge', /楔|∧|面积|行列式|反对称|wedge/i],
  ['symbolic', /微分形式|外微分|d[²2]|d\^2|符号|旋度|散度|偏导|求导/i],
  ['bundle', /张量|纤维|切空间|切向量|余切|度量|底点|曲面|流形|曲率/i],
]
export function localAnswer(q: string): Message {
  const answer = (text: string, link?: string): Message => ({
    role: 'assistant',
    source: 'local',
    text,
    link,
  })
  if (/思考题|自测|测验|练习|quiz|考考/i.test(q))
    return answer(
      '试着先回答两个问题。\n\n1. 沿等温线走，温度的微分读数是多少？\n2. 在去掉原点的平面上，闭形式沿一圈的积分一定是零吗？\n\n可以进入随堂自测，选择章节答题并查看解析。',
      '#quiz',
    )
  const fromLab = labs.find((l) => q.startsWith('我在做「' + l.name + '」'))
  if (fromLab) return answer(help[fromLab.id], labLink(fromLab.id))
  try {
    const input = readForm(q)
    if (input) {
      const result = analyzeForm(input.degree, input.values)
      return answer(
        '按标准三维欧氏度量和定向计算。\n$$' +
          result.inputLatex +
          '$$\n$$' +
          result.derivativeLatex +
          '$$\n$$' +
          result.hodgeDualLatex +
          '$$\n$$' +
          result.d2Latex +
          '$$\n' +
          (result.d2Verified ? result.d2Detail : '结果未化简完全。光滑形式在其定义域内满足 d² = 0。'),
        labLink('symbolic') +
          '?' +
          new URLSearchParams({
            degree: String(input.degree),
            a: input.values[0],
            b: input.values[1] ?? '0',
            c: input.values[2] ?? '0',
          }).toString(),
      )
    }
  } catch (e) {
    return answer(
      (e instanceof Error ? e.message : '无法读取这个表达式') + ' 试试 d(-y dx + x dy)，或分开填写每个分量。',
      labLink('symbolic'),
    )
  }
  const chapter = chapters.findIndex((ch) => ch.question === q)
  if (chapter === 3)
    return answer(
      '可以从三个问题开始。更新参数时，用什么度量衡量距离？旋转分子时，哪些输出应跟着旋转？预测流动时，有没有必须严格满足的守恒条件？\n\n这分别对应自然梯度、等变网络和离散 Hodge 分解。',
      '#ch4',
    )
  if (/hodge|星算子|对偶星|★|⋆/i.test(q) && !/分解|调和|拉普拉斯/.test(q))
    return answer(
      tex`Hodge 星使用度量和定向，把 k-形式映射成 (n−k)-形式。在标准三维欧氏空间里，$\star\mathrm dx=\mathrm dy\wedge\mathrm dz$。这让一支向量的法向通量可以写成面积形式。试着在计算器输入 1、0、0 三个分量。`,
      labLink('symbolic'),
    )
  const topic = terms.find(([, re]) => re.test(q))?.[0]
  if (topic) return answer(help[topic], labLink(topic))
  return answer(
    '本地模式按课程主题查找讲解，也可以计算 d(表达式)。这条问题没有匹配到合适的解释。可试试“余切向量”“楔积”“斯托克斯”“自然梯度”或“等变性”。',
    '#labs',
  )
}

export function serviceURL(config: Config) {
  if (config.provider === 'gemini')
    return new URL(
      'https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(config.model) +
        ':generateContent',
    )
  const base = new URL(config.base)
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash)
    throw new Error('请使用不含凭据、查询参数或片段的 HTTPS 地址。')
  base.pathname = base.pathname.replace(/\/+$/, '') + '/chat/completions'
  return base
}

export async function remoteAnswer(
  config: Config,
  history: Message[],
  signal: AbortSignal,
): Promise<Message> {
  const { provider, key, model } = config
  if (provider === 'local' || !key || !model) throw new Error('请先配置服务、模型名和密钥。')
  const gemini = provider === 'gemini'
  const turns = history.filter((m) => m.source === provider && !m.failed).slice(-9)
  while (turns[0]?.role === 'assistant') turns.shift()
  const body = gemini
    ? {
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        })),
      }
    : {
        model,
        messages: [
          { role: 'system', content: system },
          ...turns.map((m) => ({ role: m.role, content: m.text })),
        ],
      }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (gemini) headers['x-goog-api-key'] = key
  else headers.Authorization = 'Bearer ' + key
  const res = await fetch(serviceURL(config), {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify(body),
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  })
  if (!res.ok) throw new Error('请求失败（HTTP ' + res.status + '），请检查模型、权限或额度。')
  const data = await res.json()
  const text = gemini
    ? data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('')
    : data.choices?.[0]?.message?.content
  if (typeof text !== 'string' || !text.trim()) throw new Error('服务没有返回可显示的文字。')
  return { role: 'assistant', text: text.slice(0, 18000), source: provider }
}
