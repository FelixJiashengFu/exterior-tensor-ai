export type Question = { ask: string; choices: string[]; answer: number; reason: string }
export const questions: Question[][] = [
  [
    {
      ask: '单位球北极 (0, 0, 1) 处，哪支向量是切向量？',
      choices: ['(0, 0, 1)', '(2, −1, 0)', '(1, 0, 1)'],
      answer: 1,
      reason: '切向量与球面法向量正交。在北极，法向量沿 z 轴，所以切向量的 z 分量必须为 0。',
    },
    {
      ask: '取 α = 2 dx − dy，沿 v = (1, 2) 运动，α(v) 是多少？',
      choices: ['0', '3', '4'],
      answer: 0,
      reason: '把 v 的分量代入线性函数，得到 2 × 1 − 2 = 0。这支向量平行于等值线。',
    },
    {
      ask: '沿半径为 2 的球面的一个八分体边界平行移动，回到起点时转角的绝对值是多少？',
      choices: ['45°', '180°', '90°'],
      answer: 2,
      reason: '区域面积为 2π，曲率为 1/4。曲率对面积的积分是 π/2，等于 90°。半径的贡献刚好消去。',
    },
  ],
  [
    {
      ask: '已知 α 和 β 都是 1-形式，交换它们后得到什么？',
      choices: ['β ∧ α = α ∧ β', 'β ∧ α = −α ∧ β', 'β ∧ α 恒为 0'],
      answer: 1,
      reason: '两个 1-形式交换产生一个负号。一般的 p、q 阶形式交换时，符号是 (−1) 的 pq 次方。',
    },
    {
      ask: '把 dx ∧ dy 作用在 (2, 1) 和 (−1, 2) 上，结果是多少？',
      choices: ['−5', '3', '5'],
      answer: 2,
      reason: '有向面积等于行列式 2 × 2 − (−1) × 1 = 5。把两支向量对调，结果才是 −5。',
    },
    {
      ask: '在双电子 Slater 行列式里交换两个同自旋电子后，哪一项保持不变？',
      choices: ['概率密度 |Ψ|²', '任意位置的波函数 Ψ', '两列的排列顺序'],
      answer: 0,
      reason: '交换两列，行列式变号。取模平方后，负号不再影响概率密度。若两列相同，行列式为零。',
    },
  ],
  [
    {
      ask: '令 ω = −y dx + x dy。它的外微分是什么？',
      choices: ['0', 'dx ∧ dy', '2 dx ∧ dy'],
      answer: 2,
      reason: '系数为 ∂ₓ(x) − ∂ᵧ(−y) = 1 − (−1) = 2。第一项翻转楔积次序后也贡献正号。',
    },
    {
      ask: '在带一个孔的平面区域上，外边界逆时针，按诱导方向应怎样走内边界？',
      choices: ['顺时针', '逆时针', '不用经过内边界'],
      answer: 0,
      reason: '沿边界走时，有效区域始终在左手边。这要求内边界与外边界的方向相反。',
    },
    {
      ask: '光滑的 1-形式 ω 满足 dω = 0，但绕孔一圈的积分为 2π。可以推出什么？',
      choices: ['斯托克斯定理失效了', 'ω 闭但不恰当', '存在全局单值函数 f 使得 ω = df'],
      answer: 1,
      reason: '如果存在全局单值势函数，那么沿任何闭路的积分都为零。绕孔得到非零积分排除了这种可能。',
    },
  ],
  [
    {
      ask: '若损失为 L = θᵀGθ/2、G 对称正定，使用同一个 G 作度量，自然梯度 G⁻¹dL 等于什么？',
      choices: ['θ', 'Gθ', 'G²θ'],
      answer: 0,
      reason: '损失微分的坐标列为 Gθ，用 G⁻¹ 升指标就得到 θ。这个简化依赖于例子中 Hessian 与度量相同。',
    },
    {
      ask: '三角网格的节点—边、边—面关联矩阵分别为 B₁ 和 B₂，为什么边流 B₂ψ 在节点处净流入为零？',
      choices: ['每个面都是等边三角形', 'ψ 必须处处相同', 'B₁B₂ = 0'],
      answer: 2,
      reason: '每个有向三角形的边界首尾相接。节点上的正负贡献两两抵消，与面势取值和三角形大小无关。',
    },
    {
      ask: '把孤立分子作刚体变换 x → Rx + t，等变力模型应满足什么？',
      choices: ['力始终不变', 'F(Rx + t) = RF(x)', 'F(Rx + t) = RF(x) + t'],
      answer: 1,
      reason: '力是方向向量，应随旋转而改变分量。整体平移只改变位置，不会给力增加平移向量。',
    },
  ],
  [
    {
      ask: '在代码里把 v 投影到单位球上 x 点的切空间，应返回什么？',
      choices: ['v + (x·v)x', '(x·v)x', 'v − (x·v)x'],
      answer: 2,
      reason: '单位法向为 x。减去法向投影 (x·v)x 后，剩余向量与 x 正交。',
    },
    {
      ask: '用 torch.linalg.slogdet(A) 计算反对称波函数时，哪一项记录交换两列后的变号？',
      choices: ['sign', 'logabsdet', '矩阵的行数'],
      answer: 0,
      reason: '非奇异实矩阵的两列交换后，sign 变号，logabsdet 只记录行列式绝对值的对数。',
    },
    {
      ask: '单位球上两点做普通线性插值，为什么中间样本通常需要额外处理？',
      choices: ['中间点总在球外', '中间点的范数通常小于 1', '线性插值没有速度'],
      answer: 1,
      reason:
        '两个不同的单位向量的严格凸组合落在球内。直接沿大圆短弧插值可保持单位范数，对跖点则需额外选定路径。',
    },
  ],
]
export const total = questions.flat().length
export type Answers = Record<string, number>
export const itemKey = (ch: number, n: number) => ch + '-' + n
export function validAnswers(raw: unknown): raw is Answers {
  return (
    !!raw &&
    typeof raw === 'object' &&
    !Array.isArray(raw) &&
    Object.entries(raw).every(([key, value]) => /^[1-5]-[0-2]$/.test(key) && [0, 1, 2].includes(value))
  )
}
export function scoresFrom(answers: Answers) {
  return questions.map((items, c) => items.filter((q, i) => q.answer === answers[itemKey(c + 1, i)]).length)
}
