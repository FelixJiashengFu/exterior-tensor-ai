import type { LabId } from '../course'
import type { CodeNote, Concept, Lesson } from './types'
const tex = String.raw

export const lesson: Lesson = {
  lead: '左边一堆沙，右边一堆沙，要把左边的样子变成右边的样子。可以让左堆慢慢变淡、右堆慢慢变浓，也可以把沙子一路推过去。两种做法的起点和终点相同，中途的形状却完全不同。哪一种走的才是直路？',
  parts: [
    {
      title: '参数挪一点，分布变了多少',
      body: tex`抛硬币，正面概率从 0.5 改成 0.501，几乎看不出差别。从 0.01 改成 0.011，正面次数多了一成。所以参数的差不能当作分布的差，要改用 KL 散度 $\mathrm{KL}(p\Vert q)=\int p\ln(p/q)$。它在两个分布相同时取最小值 0，展开从二阶项开始，系数 $G$ 叫 Fisher 信息度量。密度对参数光滑、求导与积分可交换、各个得分 $\partial_i\ln p$ 线性无关时，$G$ 是参数空间上的黎曼度量。重复指标求和。`,
      math: tex`\mathrm{KL}(p_\theta\Vert p_{\theta+\mathrm d\theta})\approx\tfrac12G_{ij}\,\mathrm d\theta^i\mathrm d\theta^j,\qquad G_{ij}=\mathbb E_{p_\theta}[\partial_i\ln p_\theta\,\partial_j\ln p_\theta]`,
      example: tex`正面概率为 $p$ 时 $G=1/(p(1-p))$，在 0.5 处是 4，在 0.01 处约为 101。上面两次改动的 KL 约为 $2.0\times10^{-6}$ 和 $4.7\times10^{-5}$。改用对数几率 $s=\ln\frac p{1-p}$，由 $\mathrm dp/\mathrm ds=p(1-p)$ 得到 $G_{ss}=p(1-p)$。系数乘了两次导数，这是 $(0,2)$ 张量的变换律，长度不变。把一个类别按固定比例拆成几类，叫马尔可夫嵌入。Chentsov 定理说，给每个类别数 $n$ 的全体正概率分布各配一个黎曼度量，要求这样的拆分从不改变长度，那么只能取 Fisher 度量，至多整体乘一个正常数。`,
    },
    {
      title: '高斯分布住在双曲半平面里',
      body: tex`一维高斯由均值 $\mu$ 和标准差 $\sigma$ 决定，参数空间是上半平面 $\sigma>0$。对 $\ln p$ 求偏导，两两相乘再取期望，得到下面的度量。均值挪动同样的距离，分布越宽越难察觉，所以分母上有 $\sigma^2$。令 $u=\mu/\sqrt2$，度量变成 $2(\mathrm du^2+\mathrm d\sigma^2)/\sigma^2$，是曲率为 $-1$ 的双曲度量的 2 倍，所以高斯曲率 $K=-1/2$。在 $(u,\sigma)$ 平面里，测地线是圆心落在横轴上的半圆，或者竖直线。`,
      math: tex`\mathrm ds^2=\frac{\mathrm d\mu^2+2\,\mathrm d\sigma^2}{\sigma^2},\qquad d_{\mathrm{FR}}=\sqrt2\,\operatorname{arcosh}\!\left(1+\frac{(\mu_1-\mu_0)^2+2(\sigma_1-\sigma_0)^2}{4\sigma_0\sigma_1}\right)`,
      example: tex`从 $(\mu,\sigma)=(-2,0.5)$ 走到 $(2,0.5)$。保持 $\sigma$ 不变，长度是 $4/0.5=8$。测地线在 $(u,\sigma)$ 平面里是半径 $\sqrt{2+0.25}=1.5$ 的圆弧，最高点 $\sigma=1.5$，长度只有 $\sqrt2\,\operatorname{arcosh}17\approx4.986$。绕到分布较宽的地方去挪均值，总长更短。均值相同时路线竖直，长度是 $\sqrt2\,|\ln(\sigma_1/\sigma_0)|$。$\sigma$ 从 0.5 变到 2，长约 1.961，中点取几何平均 1。`,
    },
    {
      title: 'KL 有方向，也有勾股定理',
      body: tex`KL 的两端交换后数值一般会变，它不是距离。在指数族 $p=h(x)\exp(\theta^iT_i(x)-\psi(\theta))$ 里，它有另一种结构。$\theta$ 叫自然参数，$\eta_i=\mathbb E[T_i]=\partial_i\psi$ 叫期望参数，两者由勒让德变换互换，$G$ 就是 $\psi$ 的 Hessian。让 $\theta$ 坐标下的直线当测地线，得到 e-联络。让 $\eta$ 坐标下的直线当测地线，得到 m-联络。两支向量各按其中一个平行移动，内积不变，这叫对偶。两个联络各自平坦，取平均才是 $G$ 的 Levi-Civita 联络。`,
      math: tex`(\eta_p-\eta_q)_i\,(\theta_r-\theta_q)^i=0\iff\mathrm{KL}(p\Vert r)=\mathrm{KL}(p\Vert q)+\mathrm{KL}(q\Vert r)`,
      example: tex`这里 $p,q,r$ 属于同一指数族。左式说，在 $q$ 处，通向 $p$ 的 m-测地线与通向 $r$ 的 e-测地线正交。取 $p=N(1,2^2)$、$q=N(1,1)$、$r=N(0,1)$。取 $T=(x,x^2)$，高斯分布的期望参数是 $\eta=(\mu,\mu^2+\sigma^2)$，自然参数是 $\theta=(\mu/\sigma^2,-1/(2\sigma^2))$。于是 $\eta_p-\eta_q=(0,3)$，$\theta_r-\theta_q=(-1,0)$，配对为零，条件成立，$1.307=0.807+0.5$。三项的方向都反过来，$0.443\ne0.5+0.318$。把 $p$ 换成一般的 $N(\mu,\sigma^2)$，$\mathrm{KL}(p\Vert r)=\frac12(\mu^2+\sigma^2-1-\ln\sigma^2)$，这就是高斯变分自编码器的正则项。协方差取对角、先验取标准正态时，对每个隐变量算一次再相加。`,
    },
    {
      title: '把一堆概率搬到另一堆',
      body: tex`KL 和 Fisher 度量只比较同一位置上的密度，不知道两个位置相隔多远。最优传输从搬运出发。蒙日要找映射 $T$，把 $x$ 处的质量整份搬到 $T(x)$。若起点只有一处质量，终点却有两处，这样的映射不存在。康托罗维奇允许拆分，改找以 $p,q$ 为边缘的联合分布 $\pi$。在 $\R^d$ 上，两端二阶矩有限时，平均平方距离能取到最小值，开方就是 $W_2$ 距离。一维时从左到右依次配对最优，只需比较分位函数 $F^{-1}$。`,
      math: tex`W_2^2(p,q)=\min_{\pi\in\Pi(p,q)}\int\lVert x-y\rVert^2\,\mathrm d\pi\ \overset{d=1}{=}\ \int_0^1\bigl|F_p^{-1}(s)-F_q^{-1}(s)\bigr|^2\,\mathrm ds`,
      example: tex`一维高斯有 $W_2^2=(\mu_1-\mu_0)^2+(\sigma_1-\sigma_0)^2$，$N(0,1)$ 到 $N(3,5^2)$ 的距离是 5。高维时后一项换成 Bures 项 $\Tr\bigl(\Sigma_0+\Sigma_1-2(\Sigma_0^{1/2}\Sigma_1\Sigma_0^{1/2})^{1/2}\bigr)$。评价生成图像的 FID 给两组网络特征各拟合一个高斯，再算这个平方距离，因此只看得到均值和协方差。把质量全放在 0、1 或 10，0 到另两处的 $W_2$ 是 1 和 10。若只当成三个类别，Fisher–Rao 距离两两都是 $\pi$，分不出远近。`,
    },
    {
      title: '同样的两端，三条中途',
      body: tex`混合 $(1-t)p_0+tp_1$ 在每个位置对密度加权平均，结果通常不再是高斯。Fisher–Rao 测地线留在高斯族里，沿半圆弧按 Fisher 弧长匀速前进。位移插值让每一份质量沿最优配对匀速走直线，高斯之间的中途仍是高斯，$\mu$ 和 $\sigma$ 都线性变化。两端标准差同为 $\sigma$、均值相距 $\Delta$ 时，三个中点的方差如下。`,
      math: tex`\sigma_{\mathrm{mix}}^2=\sigma^2+\frac{\Delta^2}4,\qquad\sigma_{\mathrm{FR}}^2=\sigma^2+\frac{\Delta^2}8,\qquad\sigma_{W_2}^2=\sigma^2`,
      example: tex`实验默认两端均值为 $-2$ 和 $2$，标准差都是 0.5，三个中点的标准差约为 2.06、1.5 和 0.5。两端等宽、各占一半时，$\Delta>2\sigma$ 才有两个峰，这里 $4>1$。混合的 $\mathbb E[x]$ 与 $\mathbb E[x^2]$ 随 $t$ 线性变化，所以它的均值和标准差恰好沿一条 m-测地线走。所有长度缩小一半，$W_2$ 从 4 变成 2，Fisher–Rao 距离仍约为 4.986。若不限定高斯族，按 Fisher 度量的最短路会穿过非高斯分布，长度不超过 $\pi$。`,
      lab: 'information',
    },
    {
      title: '让概率沿最陡的方向流',
      body: tex`有了 $W_2$，就能对分布做梯度下降。JKO 格式的每一步既要降低目标 $F$，又不能搬得太远。令步长 $\tau\to0$，形式上得到 $\partial_t\rho=\operatorname{div}(\rho\nabla\frac{\delta F}{\delta\rho})$。取 $F=\int\rho\ln\rho\,\mathrm dx$，也就是熵的相反数，就得到热方程 $\partial_t\rho=\Delta\rho$，熵沿途增加。再加势能 $\int V\rho\,\mathrm dx$，得到 $\partial_t\rho=\operatorname{div}(\rho\nabla V)+\Delta\rho$，这是一类福克–普朗克方程。第 15 章的布朗运动取 $\frac12\Delta\rho$，对应负熵前乘 $\frac12$。`,
      math: tex`\rho_{k+1}=\operatorname*{arg\,min}_{\rho}\left\{F(\rho)+\frac1{2\tau}W_2^2(\rho,\rho_k)\right\}`,
      example: tex`在一维高斯上手算，$F$ 等于 $-\ln\sigma$ 加常数，$W_2$ 是 $(\mu,\sigma)$ 平面的欧氏距离，所以 $\dot\sigma=1/\sigma$，$\sigma^2=\sigma_0^2+2t$，与热方程一致。从 $\sigma=1$ 出发，$t=1.5$ 时 $\sigma=2$。换成第 4 章的自然梯度，由 $G_{\sigma\sigma}=2/\sigma^2$ 得 $\dot\sigma=\sigma/2$，变成指数增长。K-FAC 走这条路，用克罗内克积近似 Fisher 矩阵。把 $W_2$ 里的平方距离换成距离本身，得到 $W_1$，WGAN 用它的对偶形式训练判别网络。流匹配常用的直线条件路径是高斯之间的位移插值，对数据取平均以后，整体一般不再是最优传输。`,
    },
  ],
  references: [
    ['Nielsen · An elementary introduction to information geometry', 'https://arxiv.org/abs/1808.08271'],
    [
      'Costa、Santos 与 Strapasson · Fisher information distance: a geometrical reading',
      'https://arxiv.org/abs/1210.2354',
    ],
    ['Peyré 与 Cuturi · Computational Optimal Transport', 'https://arxiv.org/abs/1803.00567'],
    [
      'Santambrogio · {Euclidean, Metric, and Wasserstein} Gradient Flows: an overview',
      'https://arxiv.org/abs/1609.03890',
    ],
    ['Arjovsky 等 · Wasserstein GAN', 'https://arxiv.org/abs/1701.07875'],
  ],
}

export const notes = {
  information: [
    '高斯之间的两种距离',
    tex`d_{\mathrm{FR}}=\int\frac{\sqrt{\dot\mu^2+2\dot\sigma^2}}{\sigma}\,\mathrm dt,\qquad W_2^2=\Delta\mu^2+\Delta\sigma^2`,
    'Fisher–Rao 按分布的可分辨程度量长度，分布越宽，挪动均值越便宜。W₂ 按搬运质量的路程量长度，挪动均值的代价与宽窄无关。',
    '脚本从弧的最高点出发积分测地线方程，再用等质量配对计算 W₂，两处都不调用闭式。换成样本数据时，一维 W₂ 只需把两组等量样本各自排序后配对。',
    'N(−2, 0.5²) 到 N(2, 0.5²)，Fisher–Rao 距离 4.9858，W₂ 距离 4.0000。中点标准差依次为混合 2.0616、Fisher–Rao 1.5000、W₂ 0.5000，混合有 2 个峰。JKO 从 σ = 1 走到 t = 1.5，得到 2.0000。',
  ],
} satisfies Partial<Record<LabId, CodeNote>>

export const help = {
  information: tex`默认参数下，两端形状相同，只是均值不同。走到一半，混合有两个峰，Fisher–Rao 给出一个又宽又矮的高斯，$W_2$ 把原来的形状搬到中间。设两端标准差同为 $\sigma$，均值相距 $\Delta$，中点的方差依次为
$$\sigma^2+\frac{\Delta^2}4,\qquad\sigma^2+\frac{\Delta^2}8,\qquad\sigma^2$$
Fisher–Rao 把每一小段的长度取作 $\sqrt{2\,\mathrm{KL}}$ 再累加，均值的位移要除以 $\sigma$，所以路线绕向较宽的分布。$W_2$ 来自最优传输，量的是搬运质量的路程，挪动均值的代价与宽窄无关。

接下来点“单位缩小一半”。四个参数都减半，$W_2$ 从 4 变成 2，Fisher–Rao 距离仍约为 4.986。再保持两端等宽，把均值拖到相距 $2\sigma$ 以内，看混合的两个峰怎样合成一个。`,
} satisfies Partial<Record<LabId, string>>

export const terms: [LabId, RegExp][] = [
  [
    'information',
    /^(?!.*自然梯度).*(信息几何|信息度量|fisher.{0,3}(rao|度量)|\bkl\b|相对熵|对偶联络|指数族|布雷格曼|bregman|高斯分布|wasserstein|瓦瑟斯坦|最优传输|optimal transport|位移插值|bures|jko)/i,
  ],
]

export const concepts: Concept[] = [
  {
    id: 'divergence',
    name: '散度与 KL',
    en: 'Kullback–Leibler divergence',
    ch: 14,
    part: 1,
    gist: 'KL 散度衡量两个分布的差别，非负，只在两者相同时为零，但交换两端后数值一般会变。它与向量场的散度只是同名。',
    math: tex`\mathrm{KL}(p\Vert q)=\int p\ln\frac pq`,
    needs: ['density'],
  },
  {
    id: 'fisher-metric',
    name: 'Fisher 度量',
    en: 'Fisher information metric',
    ch: 14,
    part: 1,
    gist: '把一族概率分布看成流形，用对数密度对参数的导数算出协方差，当作度量。它是 KL 散度的二阶项，换参数时按 $(0,2)$ 张量变换。',
    math: tex`G_{ij}=\mathbb E[\partial_i\ln p\,\partial_j\ln p]`,
    needs: ['first-form', 'divergence'],
  },
  {
    id: 'gaussian-geometry',
    name: '高斯分布的双曲几何',
    en: 'Hyperbolic geometry of Gaussians',
    ch: 14,
    part: 2,
    gist: '一维高斯的 Fisher 度量让 $(\\mu,\\sigma)$ 上半平面成为曲率 $-1/2$ 的双曲平面。均值不同时，测地线朝较宽的分布一侧拱起。',
    math: tex`\mathrm ds^2=\frac{\mathrm d\mu^2+2\,\mathrm d\sigma^2}{\sigma^2}`,
    needs: ['fisher-metric', 'theorema-egregium'],
  },
  {
    id: 'dual-connection',
    name: '对偶联络',
    en: 'Dual connections',
    ch: 14,
    part: 3,
    gist: '指数族上的 e-联络和 m-联络各以自然参数、期望参数的直线为测地线。它们关于 Fisher 度量对偶，使 KL 满足广义勾股定理。',
    math: tex`X\langle Y,Z\rangle=\langle\nabla^{(e)}_XY,Z\rangle+\langle Y,\nabla^{(m)}_XZ\rangle`,
    needs: ['fisher-metric', 'covariant-derivative'],
  },
  {
    id: 'wasserstein',
    name: 'Wasserstein 距离',
    en: 'Wasserstein distance',
    ch: 14,
    part: 4,
    gist: '把一个分布搬成另一个分布所需的最小均方路程，再开平方。它用到样本空间里点与点的距离，支撑不相交时仍能分出远近。',
    math: tex`W_2^2=\min_\pi\mathbb E_\pi\lVert X-Y\rVert^2`,
    needs: ['density'],
  },
  {
    id: 'displacement',
    name: '位移插值',
    en: 'Displacement interpolation',
    ch: 14,
    part: 5,
    gist: '让每份质量沿最优配对匀速走直线，中途的分布就是 $W_2$ 测地线。两个高斯之间的中途仍是高斯，一维时均值和标准差都线性变化。',
    math: tex`X_t=(1-t)X_0+tX_1`,
    needs: ['wasserstein', 'geodesic'],
  },
  {
    id: 'gradient-flow',
    name: 'Wasserstein 梯度流',
    en: 'Wasserstein gradient flow',
    ch: 14,
    part: 6,
    gist: '以 $W_2$ 为度量，让分布沿目标下降最快的方向演化。取负熵 $\\int\\rho\\ln\\rho$ 作目标得到热方程，加上势能得到福克–普朗克方程。',
    math: tex`\partial_t\rho=\operatorname{div}\!\left(\rho\nabla\frac{\delta F}{\delta\rho}\right)`,
    needs: ['wasserstein', 'natural-gradient', 'heat-kernel'],
  },
]
