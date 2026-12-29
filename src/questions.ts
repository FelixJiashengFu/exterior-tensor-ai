export type Question = {
  ask: string
  choices: string[]
  answer: number
  reason: string
  review: [string, string]
}
export const questions: Question[][] = [
  [
    {
      ask: '在极坐标 (r, θ) = (2, 0) 处只改变角度，每秒转 1 弧度。平面上的速度是多少？',
      review: ['比较角向推前与弧长', '#lab/polar?mode=angle&r=2&theta=0'],
      choices: ['(1, 0)', '(0, 1)', '(0, 2)'],
      answer: 2,
      reason: '对角度求导得到 (−r sin θ, r cos θ)。代入得到 (0, 2)，半径越大，同一角速度对应的线速度越大。',
    },
    {
      ask: '极坐标映射在 r = 0 时的雅可比行列式为零。这说明什么？',
      review: ['把底点移到原点', '#lab/polar?r=0&mode=angle'],
      choices: ['平面在原点不光滑', '角度方向的变化无法区分不同的点', '原点只有一个切向量'],
      answer: 1,
      reason: '所有角度都映到原点，角向导数为零。换用直角坐标，原点附近仍有两支独立的坐标基向量。',
    },
    {
      ask: '若推前矩阵是 diag(1, 2)，把目标空间的测量 α = dx + 2 dy 拉回，系数是多少？',
      review: ['复习推前与拉回', '#ch0?part=4'],
      choices: ['(1, 4)', '(1, 1)', '(2, 2)'],
      answer: 0,
      reason: '拉回按转置矩阵作用在系数列上。先推前速度再测量，与先拉回测量再作用在原速度上，结果相同。',
    },
  ],
  [
    {
      ask: '单位球北极 (0, 0, 1) 处，哪支向量是切向量？',
      review: ['复习球面切向量', '#ch1?part=1'],
      choices: ['(0, 0, 1)', '(2, −1, 0)', '(1, 0, 1)'],
      answer: 1,
      reason: '切向量与球面法向量正交。在北极，法向量沿 z 轴，所以切向量的 z 分量必须为 0。',
    },
    {
      ask: '取 α = 2 dx − dy，沿 v = (1, 2) 运动，α(v) 是多少？',
      review: ['回看等值线例子', '#ch1?part=2'],
      choices: ['0', '3', '4'],
      answer: 0,
      reason: '把 v 的分量代入线性函数，得到 2 × 1 − 2 = 0。这支向量平行于等值线。',
    },
    {
      ask: '沿半径为 2 的球面的一个八分体边界平行移动，回到起点时转角的绝对值是多少？',
      review: ['沿球面三角形走一圈', '#lab/transport?size=90'],
      choices: ['45°', '180°', '90°'],
      answer: 2,
      reason: '区域面积为 2π，曲率为 1/4。曲率对面积的积分是 π/2，等于 90°。半径的贡献刚好消去。',
    },
  ],
  [
    {
      ask: '已知 α 和 β 都是 1-形式，交换它们后得到什么？',
      review: ['交换向量的次序', '#lab/wedge'],
      choices: ['β ∧ α = α ∧ β', 'β ∧ α = −α ∧ β', 'β ∧ α 恒为 0'],
      answer: 1,
      reason: '两个 1-形式交换产生一个负号。一般的 p、q 阶形式交换时，符号是 (−1) 的 pq 次方。',
    },
    {
      ask: '把 dx ∧ dy 作用在 (2, 1) 和 (−1, 2) 上，结果是多少？',
      review: ['核对有向面积', '#lab/wedge?vx=2&vy=1&ux=-1&uy=2'],
      choices: ['−5', '3', '5'],
      answer: 2,
      reason: '有向面积等于行列式 2 × 2 − (−1) × 1 = 5。把两支向量对调，结果才是 −5。',
    },
    {
      ask: '在双电子 Slater 行列式里交换两个同自旋电子后，哪一项保持不变？',
      review: ['交换两个电子', '#lab/slater'],
      choices: ['概率密度 |Ψ|²', '任意位置的波函数 Ψ', '两列的排列顺序'],
      answer: 0,
      reason: '交换两列，行列式变号。取模平方后，负号不再影响概率密度。若两列相同，行列式为零。',
    },
  ],
  [
    {
      ask: '令 ω = −y dx + x dy。它的外微分是什么？',
      review: ['逐步计算外微分', '#lab/symbolic?degree=1&a=-y&b=x&c=0'],
      choices: ['0', 'dx ∧ dy', '2 dx ∧ dy'],
      answer: 2,
      reason: '系数为 ∂ₓ(x) − ∂ᵧ(−y) = 1 − (−1) = 2。第一项翻转楔积次序后也贡献正号。',
    },
    {
      ask: '在带一个孔的平面区域上，外边界逆时针，按诱导方向应怎样走内边界？',
      review: ['检查内外边界方向', '#lab/stokes?field=hole&cancel=100&n=5'],
      choices: ['顺时针', '逆时针', '不用经过内边界'],
      answer: 0,
      reason: '沿边界走时，有效区域始终在左手边。这要求内边界与外边界的方向相反。',
    },
    {
      ask: '光滑的 1-形式 ω 满足 dω = 0，但绕孔一圈的积分为 2π。可以推出什么？',
      review: ['观察绕孔环流', '#lab/stokes?field=hole&cancel=100&n=5'],
      choices: ['斯托克斯定理失效了', 'ω 闭但不恰当', '存在全局单值函数 f 使得 ω = df'],
      answer: 1,
      reason: '如果存在全局单值势函数，那么沿任何闭路的积分都为零。绕孔得到非零积分排除了这种可能。',
    },
  ],
  [
    {
      ask: '若损失为 L = θᵀGθ/2、G 对称正定，使用同一个 G 作度量，自然梯度 G⁻¹dL 等于什么？',
      review: ['比较两条优化路径', '#lab/gradient'],
      choices: ['θ', 'Gθ', 'G²θ'],
      answer: 0,
      reason: '损失微分的坐标列为 Gθ，用 G⁻¹ 升指标就得到 θ。这个简化依赖于例子中 Hessian 与度量相同。',
    },
    {
      ask: '三角网格的节点—边、边—面关联矩阵分别为 B₁ 和 B₂，为什么边流 B₂ψ 在节点处净流入为零？',
      review: ['查看余恰当分量', '#lab/hodge?layer=coexact'],
      choices: ['每个面都是等边三角形', 'ψ 必须处处相同', 'B₁B₂ = 0'],
      answer: 2,
      reason: '每个有向三角形的边界首尾相接。节点上的正负贡献两两抵消，与面势取值和三角形大小无关。',
    },
    {
      ask: '把孤立分子作刚体变换 x → Rx + t，等变力模型应满足什么？',
      review: ['改变分子取向', '#lab/equivariance?angle=90'],
      choices: ['力始终不变', 'F(Rx + t) = RF(x)', 'F(Rx + t) = RF(x) + t'],
      answer: 1,
      reason: '力是方向向量，应随旋转而改变分量。整体平移只改变位置，不会给力增加平移向量。',
    },
  ],
  [
    {
      ask: '在代码里把 v 投影到单位球上 x 点的切空间，应返回什么？',
      review: ['查看切平面投影代码', '#ch5?topic=bundle'],
      choices: ['v + (x·v)x', '(x·v)x', 'v − (x·v)x'],
      answer: 2,
      reason: '单位法向为 x。减去法向投影 (x·v)x 后，剩余向量与 x 正交。',
    },
    {
      ask: '用 torch.linalg.slogdet(A) 计算反对称波函数时，哪一项记录交换两列后的变号？',
      review: ['查看行列式示例', '#ch5?topic=slater'],
      choices: ['sign', 'logabsdet', '矩阵的行数'],
      answer: 0,
      reason: '非奇异实矩阵的两列交换后，sign 变号，logabsdet 只记录行列式绝对值的对数。',
    },
    {
      ask: '单位球上两点做普通线性插值，为什么中间样本通常需要额外处理？',
      review: ['比较两条路径的中点', '#lab/flow?angle=120&t=50'],
      choices: ['中间点总在球外', '中间点的范数通常小于 1', '线性插值没有速度'],
      answer: 1,
      reason:
        '两个不同的单位向量的严格凸组合落在球内。直接沿大圆短弧插值可保持单位范数，对跖点则需额外选定路径。',
    },
  ],
  [
    {
      ask: '把一张平纸无拉伸地卷成半径 R 的圆柱，哪一对数值描述它的主曲率绝对值？',
      review: ['沿柱面的母线切开', '#lab/curvature?k1=1&k2=0&angle=90'],
      choices: ['0 和 0', '0 和 1/R', '1/R 和 1/R'],
      answer: 1,
      reason: '轴向截线是直线，圆周方向的截线是圆。两者乘积为零，符合圆柱与平面局部等距。',
    },
    {
      ask: '主曲率为 1 和 −1 的点上，偏离第一主方向 45° 时，法曲率与高斯曲率分别是多少？',
      review: ['把截面转到 45°', '#lab/curvature?angle=45'],
      choices: ['0 和 −1', '0 和 0', '1 和 −1'],
      answer: 0,
      reason: '欧拉公式中两个权重都是 1/2，法曲率抵消。高斯曲率始终是两个主曲率的乘积。',
    },
    {
      ask: '在光滑曲面上，匀速运动的曲线满足哪一项时是测地线？',
      review: ['回看圆柱螺旋线', '#ch6?part=4'],
      choices: ['空间加速度必须为零', '速度平行于曲面法向', '加速度在切平面上的投影为零'],
      answer: 2,
      reason: '这正是沿曲线的协变加速度为零。沿大圆匀速行进时，空间加速度指向球心，切向分量为零。',
    },
  ],
  [
    {
      ask: '从半径为 2 的球面北极沿经线出发，走多长的弧才能到达第一个共轭点？',
      review: ['查看首个共轭点的弧长', '#lab/jacobi?k=0.25&t=100'],
      choices: ['π/2', 'π', '2π'],
      answer: 2,
      reason: 'K = 1/4，横向偏离为 2 sin(s/2)。出发后的第一个零点是 s = 2π，即从北极到南极走了半个大圆。',
    },
    {
      ask: '正八面体的每个顶点有四个等边三角形相交。一个顶点的角亏是多少？',
      review: ['用正八面体脚本核对', '#ch5?topic=gauss'],
      choices: ['60°', '120°', '240°'],
      answer: 1,
      reason: '360° 减去四个 60° 得到 120°。六个顶点的总角亏为 720°，即 4π 弧度。',
    },
    {
      ask: '闭合三角网格有 128 个顶点、384 条边和 256 个面。由离散高斯–博内定理能推出什么？',
      review: ['比较环面内外圈', '#lab/gauss?surface=torus&n=8&vertex=73'],
      choices: ['所有顶点角亏之和为 0', '每个顶点都平坦', '总角亏是 4π'],
      answer: 0,
      reason: '欧拉示性数是 128 − 384 + 256 = 0。总角亏为 2πχ，但正负角亏可以相互抵消。',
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
    Object.entries(raw).every(([key, value]) => {
      const match = /^(0|[1-9]\d*)-(0|[1-9]\d*)$/.exec(key)
      const q = match && questions[Number(match[1])]?.[Number(match[2])]
      return !!q && Number.isInteger(value) && value >= 0 && value < q.choices.length
    })
  )
}
export function scoresFrom(answers: Answers) {
  return questions.map((items, c) => items.filter((q, i) => q.answer === answers[itemKey(c, i)]).length)
}
