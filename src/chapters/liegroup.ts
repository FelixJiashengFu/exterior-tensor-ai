import type { LabId } from '../course'
import type { CodeNote, Concept, Lesson } from './types'
const tex = String.raw

export const lesson: Lesson = {
  lead: '把手机平放在桌上，屏幕朝上。先绕长边转 90°，再绕短边转 90°。另一部手机把两步对调。两部手机最后的朝向相差一次 120° 的旋转。如果每步只转 10°，差别就剩下 1.74°。这个数从哪里来？',
  parts: [
    {
      title: '所有旋转排成一个三维空间',
      body: tex`三维旋转写成矩阵 $R$，满足 $R^\mathsf T R=I$ 和 $\det R=1$。两次旋转相乘仍是旋转，每个旋转都能倒回去，这样的集合叫群。姿态又可以连续改变，像曲面上移动的点。既是群又是光滑流形，并且乘法和求逆都光滑，就叫李群。沿姿态曲线 $R(t)$ 对约束求导，就知道速度受什么限制。`,
      math: tex`R^\mathsf T R=I\ \Longrightarrow\ \Omega^\mathsf T+\Omega=0,\qquad\Omega=R^\mathsf T\dot R`,
      example: tex`九个矩阵元受六个独立方程约束，剩下三个自由度。反对称矩阵 $\Omega$ 的对角元为零，也恰好由三个数决定。所以旋转群 $SO(3)$ 是三维的。把立方体转回自身的旋转只有 24 个，它们也成群，却彼此分立。从其中一个出发，没有办法连续地走到另一个，速度只能是零。`,
    },
    {
      title: '用三个数写出一个旋转',
      body: tex`单位矩阵处的切空间，配上下一节的括号，叫作李代数，这里记作 $\mathfrak{so}(3)$。给定角速度 $\omega\in\R^3$，用 $\hat\omega v=\omega\times v$ 定义反对称矩阵 $\hat\omega$。保持这个角速度转一个单位时间，得到的旋转就是指数映射 $\exp(\hat\omega)$。令转角 $\theta=\lVert\omega\rVert$，矩阵级数可以求和，结果叫罗德里格斯公式。`,
      math: tex`\exp(\hat\omega)=\sum_{k\ge0}\frac{\hat\omega^k}{k!}=I+\frac{\sin\theta}{\theta}\,\hat\omega+\frac{1-\cos\theta}{\theta^2}\,\hat\omega^2`,
      example: tex`取 $\omega=(0,0,\pi/2)$，$x$ 轴被转到 $y$ 轴。反过来由 $R$ 求 $\omega$ 叫对数映射。限定 $0\le\theta<\pi$ 时答案唯一。转角恰好为 $\pi$ 时，绕 $n$ 和绕 $-n$ 给出同一个矩阵，对数有两个取值。指数映射能覆盖整个 $SO(3)$，别的李群未必如此。行列式为 1 的 $\mathrm{diag}(-2,-\tfrac12)$ 就不是任何实矩阵的指数。`,
    },
    {
      title: '四步小旋转留下的缺口',
      body: tex`取两条单位转轴 $a,b$，记 $X=\hat a$、$Y=\hat b$。矩阵作用在列向量上，乘积里最右边的因子先执行，转轴固定在空间里。于是下面第二行依次绕 $b,a$ 各倒转 $\varepsilon$，再绕 $b,a$ 各正转 $\varepsilon$。若旋转可以交换，四步会抵消。实际剩下的转动由李括号 $[X,Y]=XY-YX$ 给出，它对应向量 $a\times b$。若把 $X$ 当作空间里的速度场 $p\mapsto Xp$，用第 0 章的公式算出的括号是 $-(XY-YX)$，与这里差一个负号。`,
      math: tex`\begin{aligned}\log(e^Xe^Y)&=X+Y+\tfrac12[X,Y]+\tfrac1{12}\bigl([X,[X,Y]]+[Y,[Y,X]]\bigr)+\cdots\\ \log(e^{\varepsilon X}e^{\varepsilon Y}e^{-\varepsilon X}e^{-\varepsilon Y})&=\varepsilon^2[X,Y]+\tfrac12\varepsilon^3[X+Y,[X,Y]]+O(\varepsilon^4)\end{aligned}`,
      example: tex`第一行叫 BCH 公式，$X,Y$ 足够小时级数收敛。两轴垂直、每步 $10^\circ$ 时，$\varepsilon^2=0.030462$ 弧度，合 $1.7453^\circ$，实际剩余 $1.7409^\circ$。旋转向量的误差是 $\varepsilon^3$ 阶，只比较转角则是 $\varepsilon^4$ 阶，因为三阶项与 $a\times b$ 垂直。每步 $90^\circ$ 时剩余恰为 $120^\circ$。两轴平行时剩余为零。`,
      lab: 'lie',
    },
    {
      title: '同一个角速度，两种读数',
      body: tex`陀螺仪固定在机身上，读到的角速度写成矩阵是 $R^\mathsf T\dot R$。地面上的人读到 $\dot R R^\mathsf T$。两者相差一次伴随作用 $\mathrm{Ad}_R$。让 $g=e^{tX}$，在 $t=0$ 对 $\mathrm{Ad}_gY$ 求导，得到 $\mathrm{ad}_XY=[X,Y]$。机身读数把速度 $\dot g$ 变成 $g^{-1}\dot g$，写成取值在李代数里的 1-形式，就是毛雷尔–嘉当形式。它习惯上也记作 $\theta$，与转角无关。`,
      math: tex`\mathrm{Ad}_gY=gYg^{-1},\qquad\theta=g^{-1}\,\mathrm dg,\qquad\mathrm d\theta+\theta\wedge\theta=0`,
      example: tex`设 $R$ 绕 $z$ 轴转了 $90^\circ$。机身读数 $(1,0,0)$ 换到空间是 $(0,1,0)$，因为 $\mathrm{Ad}_R\hat\omega=\widehat{R\omega}$。对 $g^{-1}g=I$ 求导就能推出最后一式，其中 $(\theta\wedge\theta)(u,v)=[\theta(u),\theta(v)]$。在 $SO(3)$ 里，它的一个分量是 $\mathrm d\theta^3=-\theta^1\wedge\theta^2$。平面旋转可以交换，只剩 $\mathrm d\theta=0$。下一章的场强沿用这个组合。`,
    },
    {
      title: '把表示拆成不能再分的块',
      body: tex`群表示给每个旋转 $R$ 指定一个可逆矩阵 $\rho(R)$，随 $R$ 连续变化，并保持乘法 $\rho(RS)=\rho(R)\rho(S)$。如果没有更小的非零子空间被所有 $\rho(R)$ 保持，就叫不可约表示。$SO(3)$ 的有限维不可约表示 $D^\ell$ 由 $\ell=0,1,2,\dots$ 编号，维数为 $2\ell+1$。同一 $\ell$ 的球谐函数旋转后只在内部混合，s、p、d 轨道的角向部分就是前三种。`,
      math: tex`D^1\otimes D^1\cong D^0\oplus D^1\oplus D^2,\qquad 3\times3=1+3+5`,
      example: tex`两支向量的九个乘积 $u_iv_j$ 分成三块。点积占 1 个数，叉积占 3 个，对称无迹部分占 5 个，旋转时互不掺杂。描述电子自旋要换成 $SU(2)$，它二对一地覆盖 $SO(3)$，$U$ 与 $-U$ 对应同一个旋转。自旋 $\tfrac12$ 的态转 $360^\circ$ 变号，转 $720^\circ$ 才复原。单独测量看不到这个负号，与未转动的态干涉时才显出来。`,
    },
    {
      title: '网络权重和优化步都守住旋转',
      body: tex`分子转动时，它受的力要跟着转，第 4 章会用实验检验。等变网络把特征按 $\ell$ 分组。线性层 $W$ 若对所有旋转满足下式左边，舒尔引理就给出右边。不同 $\ell$ 之间权重为零，同一 $\ell$ 只混合通道，$2\ell+1$ 个分量共用系数。实、复系数下都是如此，换成 $SO(2)$ 的实表示则要放宽。不同 $\ell$ 的信息要靠上一节的张量积交换，也叫 Clebsch–Gordan 积。`,
      math: tex`W\rho_{\mathrm{in}}(R)=\rho_{\mathrm{out}}(R)W\ \Longrightarrow\ W=\bigoplus_\ell W_\ell\otimes I_{2\ell+1}`,
      example: tex`输入输出都是 8 个标量和 4 个向量，共 20 维。稠密层有 400 个权重，等变层只有 $8^2+4^2=80$ 个。姿态估计最小化 $\tfrac12\sum_i\lVert Rp_i-q_i\rVert^2$ 时，取 $\xi=\sum_i p_i\times R^\mathsf Tq_i$，更新 $R\leftarrow R\exp(\eta\hat\xi)$，除舍入误差外不会离开 $SO(3)$。改用欧拉角，俯仰到 $90^\circ$ 时两条轴重合，少掉一个自由度。损失自身的鞍点仍在，初值还是重要。`,
    },
  ],
  references: [
    [
      'Brian Hall · An Elementary Introduction to Groups and Representations',
      'https://arxiv.org/abs/math-ph/0005032',
    ],
    ['Solà 等 · A micro Lie theory for state estimation in robotics', 'https://arxiv.org/abs/1812.01537'],
    ['Geiger 与 Smidt · e3nn: Euclidean Neural Networks', 'https://arxiv.org/abs/2207.09453'],
    [
      'Zhou 等 · On the Continuity of Rotation Representations in Neural Networks',
      'https://arxiv.org/abs/1812.07035',
    ],
  ],
}

export const notes = {
  lie: [
    '旋转的交换子',
    tex`e^{\varepsilon X}e^{\varepsilon Y}e^{-\varepsilon X}e^{-\varepsilon Y}=\exp\bigl(\varepsilon^2[X,Y]+O(\varepsilon^3)\bigr)`,
    '绕两条轴各退一步，再各进一步，剩下的小旋转大致沿两轴的叉积方向。它量出两个旋转不能交换的程度。',
    '网页把旋转矩阵相乘后取对数，脚本改用单位四元数，两条途径互相核对。合并相邻的小角增量时，½ a × b 这一项用来修正次序造成的偏差。',
    '两轴垂直、每步 10° 时剩余 1.7409°，李括号给出 1.7453°，向量误差 0.003744 rad。每步 90° 时剩余 120°。误差阶为向量 3.00、转角 4.00。自旋 1/2 转一整圈得到 −1。',
  ],
} satisfies Partial<Record<LabId, CodeNote>>

export const help = {
  lie: tex`轴固定在空间里时，四步依次是绕 b、a 各倒转 ε，再绕 b、a 各正转 ε。轴跟着机身转时，次序反过来。如果旋转可以交换，纸飞机会回到起点。蓝色轨迹没有合拢，缺口就是两种次序的差别。
$$\log\bigl(e^{\varepsilon X}e^{\varepsilon Y}e^{-\varepsilon X}e^{-\varepsilon Y}\bigr)=\varepsilon^2[X,Y]+O(\varepsilon^3)$$
这里 $[X,Y]$ 对应 $a\times b$，长度是两轴夹角的正弦。剩余转角约为 $\varepsilon^2\sin\varphi$，角度要用弧度代入。

把 ε 从 20° 减到 10°，两轴保持垂直。剩余转角从 6.912° 变成 1.741°，约为四分之一。再把两轴夹角调到 0°，缺口就会消失。`,
} satisfies Partial<Record<LabId, string>>

export const terms: [LabId, RegExp][] = [
  [
    'lie',
    /(?<!向量场的)李括号|交换子|\bbch\b(?! ?公式)|罗德里格斯|rodrigues|对数映射|轴角|四元数|欧拉角|前倾|侧倾|俯仰|偏航|旋转的?(次序|顺序)|lie bracket/i,
  ],
]

export const concepts: Concept[] = [
  {
    id: 'lie-group',
    name: '李群',
    en: 'Lie group',
    ch: 10,
    part: 1,
    gist: tex`既是群又是光滑流形，并且乘法和求逆都光滑的集合。三维旋转组成李群 $SO(3)$，它的维数是 3。`,
    math: tex`R^\mathsf T R=I,\quad\det R=1`,
    needs: ['chart'],
  },
  {
    id: 'lie-algebra',
    name: '李代数',
    en: 'Lie algebra',
    ch: 10,
    part: 2,
    gist: tex`李群在单位元处的切空间，配上李括号。$SO(3)$ 的李代数由反对称矩阵组成，可以用角速度向量表示，括号对应叉积。`,
    math: tex`[\hat a,\hat b]=\widehat{a\times b}`,
    needs: ['lie-group', 'tangent-space', 'lie-bracket'],
  },
  {
    id: 'exponential',
    name: '指数映射',
    en: 'Exponential map',
    ch: 10,
    part: 2,
    gist: tex`以固定速度 $X$ 从单位元出发走一个单位时间，到达 $\exp X$。它把李代数中零附近的一块光滑可逆地映到单位元附近。`,
    math: tex`\frac{\mathrm d}{\mathrm dt}e^{tX}=e^{tX}X`,
    needs: ['lie-algebra'],
  },
  {
    id: 'bch',
    name: 'BCH 公式',
    en: 'Baker–Campbell–Hausdorff formula',
    ch: 10,
    part: 3,
    gist: tex`把两个指数的乘积写成一个指数。修正项全部由李括号组成，两个元素可交换时只剩相加。元素足够小时级数收敛。`,
    math: tex`\log(e^Xe^Y)=X+Y+\tfrac12[X,Y]+\cdots`,
    needs: ['exponential'],
  },
  {
    id: 'adjoint',
    name: '伴随表示',
    en: 'Adjoint representation',
    ch: 10,
    part: 4,
    gist: tex`群元素 $g$ 用共轭作用在李代数上，相当于换一个标架读同一个速度。对 $g$ 求导，得到李代数自身的作用 $\mathrm{ad}_XY=[X,Y]$。`,
    math: tex`\mathrm{Ad}_gY=gYg^{-1}`,
    needs: ['exponential'],
  },
  {
    id: 'maurer-cartan',
    name: '毛雷尔–嘉当形式',
    en: 'Maurer–Cartan form',
    ch: 10,
    part: 4,
    gist: tex`取值在李代数里的 1-形式，把群上任一点的速度搬回单位元。对旋转群，它给出机身坐标里的角速度。`,
    math: tex`\theta=g^{-1}\mathrm dg,\quad\mathrm d\theta+\theta\wedge\theta=0`,
    needs: ['lie-algebra', 'exterior-derivative'],
  },
  {
    id: 'representation',
    name: '群表示',
    en: 'Group representation',
    ch: 10,
    part: 5,
    gist: tex`给每个群元素指定一个可逆矩阵，并保持乘法。同一个旋转作用在标量、向量和二阶张量上，用的是不同的表示。`,
    math: tex`\rho(gh)=\rho(g)\rho(h)`,
    needs: ['lie-group'],
  },
  {
    id: 'irrep',
    name: '不可约表示',
    en: 'Irreducible representation',
    ch: 10,
    part: 5,
    gist: tex`没有更小的非零不变子空间的非零表示。$SO(3)$ 的有限维不可约表示由非负整数 $\ell$ 编号，维数是 $2\ell+1$，张量积可以再拆成它们的直和。`,
    math: tex`D^1\otimes D^1\cong D^0\oplus D^1\oplus D^2`,
    needs: ['representation', 'tensor'],
  },
]
