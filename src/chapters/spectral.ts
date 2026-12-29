import type { LabId } from '../course'
import type { CodeNote, Concept, Lesson } from './types'
const tex = String.raw

export const lesson: Lesson = {
  lead: '隔着墙敲两面鼓，鼓皮的材质和张力相同，边缘都固定。仪器把每一个泛音的频率记下来，两份清单逐项相同。1966 年，数学家 Mark Kac 用这个场景作论文题目。频率全都一样，两面鼓的形状就一定一样吗？',
  parts: [
    {
      title: '比一比周围的平均值',
      body: tex`在平面上取一点，画半径为 $\varepsilon$ 的小圆。函数 $f$ 在圆周上的平均值减去中心值，约为 $\varepsilon^2\Delta f/4$。所以 $\Delta f>0$ 表示周围平均更高。黎曼流形上，梯度的散度叫作拉普拉斯–贝尔特拉米算子。它只由度量决定，下式对重复指标求和。用第 3 章的 Hodge 星写，1-形式的余微分是 $\delta=-\star\mathrm d\star$，于是 $\Delta f=-\delta\,\mathrm df=\star\mathrm d\star\mathrm df$。`,
      math: tex`\Delta f=\mathrm{div}\,\mathrm{grad}\,f=\frac{1}{\sqrt{\det g}}\,\partial_i\!\left(\sqrt{\det g}\;g^{ij}\,\partial_jf\right)`,
      example: tex`取 $f=x^2+y^2$，任何小圆上的平均值都比圆心高 $\varepsilon^2$，而 $\Delta f=4$，两边吻合。换成极坐标，$f=r^2$，公式给出 $\frac1r\partial_r(r\cdot2r)=4$。单位球面上取高度 $z=\cos\theta$，$\theta$ 从北极量起，得到 $\Delta z=\frac{1}{\sin\theta}\partial_\theta(-\sin^2\theta)=-2\cos\theta$。北极附近弧长 $\varepsilon$ 的小圈低了 $1-\cos\varepsilon\approx\varepsilon^2/2$，也与 $-2\varepsilon^2/4$ 一致。`,
    },
    {
      title: '形状自己的振动模式',
      body: tex`把波速取作 1，鼓面的小振动满足 $\partial_t^2w=\Delta w$。若各点按同一频率起伏，写成 $w=u(x)\cos(\sqrt\lambda\,t)$，就得到 $-\Delta u=\lambda u$。满足它的非零函数叫特征函数，$\sqrt\lambda$ 是角频率。流形紧致、连通、无边界时，特征值是一列趋于无穷的离散数，每个只重复有限次，特征函数可以选成 $L^2$ 的正交归一基。边缘固定的有界区域也是这样，只是最小特征值大于零。`,
      math: tex`-\Delta u_k=\lambda_ku_k,\quad0=\lambda_0<\lambda_1\le\lambda_2\le\cdots\to\infty,\quad\int_Mu_ju_k\,\mathrm dV=\delta_{jk}`,
      example: tex`周长 $2\pi$ 的圆上，$e^{ikx}$ 的特征值是 $k^2$，$k\ne0$ 时 $\cos kx$ 与 $\sin kx$ 共用一个值。单位球面的特征值是 $\ell(\ell+1)$，重数 $2\ell+1$，与第 10 章 $D^\ell$ 的维数相同。上一节的 $z$ 和 $x,y$ 同属 $\ell=1$，特征值为 2，氢原子三个 p 轨道的角向部分就是它们。紧致不能省。整条直线上每个 $k$ 都行，$e^{ikx}$ 却不平方可积，谱是连续的。`,
    },
    {
      title: '从高音里读出面积和周长',
      body: tex`用 $N(\lambda)$ 数出不超过 $\lambda$ 的特征值，重复的按重数计。平面有界区域 $\Omega$ 固定边缘时，外尔定律说，$\lambda$ 很大时这个数由面积 $|\Omega|$ 决定。再让第 $k$ 个模式按 $e^{-\lambda_kt}$ 衰减，把衰减因子全部加起来，叫作热迹。区域是多边形或边界光滑时，$t\to0^+$ 的第一项给出面积，第二项给出周长 $|\partial\Omega|$。`,
      math: tex`N(\lambda)\sim\frac{|\Omega|}{4\pi}\lambda,\qquad\sum_ke^{-\lambda_kt}=\frac{|\Omega|}{4\pi t}-\frac{|\partial\Omega|}{8\sqrt{\pi t}}+O(1)`,
      example: tex`边长为 $\pi$ 的正方形，特征值是 $m^2+n^2$，$m,n\ge1$。数出 $\lambda\le100$ 的格点，共 69 个。外尔首项是 $\pi^2\times100/(4\pi)\approx78.5$，偏多，因为固定边缘去掉了坐标轴上的格点。再减去周长项 $|\partial\Omega|\sqrt\lambda/(4\pi)$，这里等于 10，得到 68.5。频率清单相同的两面鼓，面积和周长因此都相同。反过来，这两个数远不足以定出形状。`,
    },
    {
      title: '两面鼓，同一份频率清单',
      body: tex`Kac 问，全部特征值能否决定平面区域。1992 年 Gordon、Webb 和 Wolpert 给出两个不全等的八边形，特征值连同重数都相同，所以答案是不能。每面鼓由 7 块全等的等腰直角三角形拼成，相邻两块互为镜像。把鼓 A 的特征函数 $u$ 限制在第 $j$ 块，折到同一个三角形上，记作 $u_j$。每次取三块，带符号相加，就得到鼓 B 第 $i$ 块上的 $v_i$。`,
      math: tex`v_i=\sum_{j=1}^{7}T_{ij}\,u_j,\qquad T_{ij}\in\{-1,0,1\},\qquad\sum_{j=1}^{7}|T_{ij}|=3`,
      example: tex`按这套符号，$v$ 在边缘上为零，接缝两侧的值与法向导数也对得上，所以 $-\Delta v=\lambda v$。$T$ 可逆，每个特征值的重数因此相同。直角边取 2，两面鼓的面积都是 14，周长都是 $12+6\sqrt2\approx20.49$，$\lambda_1\approx2.53794$。同面积的正方形是 $2\pi^2/14\approx1.40994$，一听就不同。第 9 阶恰为 $5\pi^2/4$，它在每块三角形上都是最低的那个振动，相邻两块方向相反。`,
      lab: 'spectrum',
    },
    {
      title: '热从一点散开',
      body: tex`在流形的 $y$ 点放下单位热量，让温度满足 $\partial_tu=\Delta u$。时刻 $t$ 的分布叫热核 $p_t(x,y)$，用它加权积分任意初值，就得到算子 $e^{t\Delta}$。流形紧致时，热核可以按特征函数展开，$\lambda$ 大的模式先消失，细节因此先被抹平。时间很短时，热核又记得距离。Varadhan 公式说，在完备黎曼流形上，$t\to0^+$ 时下面第二式成立。`,
      math: tex`p_t(x,y)=\sum_ke^{-\lambda_kt}u_k(x)u_k(y),\qquad-4t\log p_t(x,y)\to d(x,y)^2`,
      example: tex`直线不紧致，热核仍有显式解 $p_t(x,0)=(4\pi t)^{-1/2}e^{-x^2/(4t)}$，于是 $-4t\log p_t=x^2+2t\log(4\pi t)$。取 $x=1$，$t=0.01$ 时读数是 0.959，$t=0.001$ 时是 0.991，逐渐靠近 1。图形学里的热方法就从一小步热扩散出发，近似求出网格上的测地距离。第 15 章取 $\partial_tp=\tfrac12\Delta p$，同样的过程慢一半，对应的极限是 $-2t\log p_t\to d^2$。`,
    },
    {
      title: '搬到网格和图上',
      body: tex`三角网格上，线性有限元给出下式，$\alpha_{ij},\beta_{ij}$ 是边 $ij$ 两侧的三角形里正对它的角。$L$ 对应 $-\Delta$ 在顶点周围的积分，没有负特征值。一般的图没有角度，权重都取 1，就得到 $L=D-A$，也就是第 4 章记号下的 $B_1B_1^\mathsf T$，$D$ 记录度数，$A$ 是邻接矩阵。谱图卷积计算 $g(L)x$。把 $g$ 换成 $K$ 次切比雪夫多项式，就不必求特征向量，每个顶点只用到 $K$ 步以内的邻居。`,
      math: tex`(Lu)_i=\sum_{j\sim i}w_{ij}(u_i-u_j),\qquad w_{ij}=\tfrac12\left(\cot\alpha_{ij}+\cot\beta_{ij}\right)`,
      example: tex`实验网格里，斜边正对两个直角，权重是 0，直角边正对两个 $45^\circ$，权重是 1。低频特征向量常用作图网络的位置编码，但 $u$ 与 $-u$ 同样合法，重特征值还允许整组旋转，模型要能承受这种任意性。只看谱也会漏掉信息。直角边分 3 格时，两面鼓内部的格点各连成一张 19 个顶点的图，邻接矩阵的特征值完全相同，度为 4 的顶点却分别有 1 个和 2 个。换成 $L=D-A$ 的特征值，这两张图就能分开。`,
    },
  ],
  references: [
    [
      'Gordon、Webb 与 Wolpert · One cannot hear the shape of a drum',
      'https://arxiv.org/abs/math/9207215',
    ],
    [
      'Canzani · Analysis on Manifolds via the Laplacian',
      'https://canzani.web.unc.edu/wp-content/uploads/sites/12623/2016/08/Laplacian.pdf',
    ],
    [
      'Giraud 与 Thas · Hearing shapes of drums: mathematical and physical aspects of isospectrality',
      'https://arxiv.org/abs/1101.1239',
    ],
    [
      'Defferrard 等 · Convolutional Neural Networks on Graphs with Fast Localized Spectral Filtering',
      'https://arxiv.org/abs/1606.09375',
    ],
    [
      'Lim 等 · Sign and Basis Invariant Networks for Spectral Graph Representation Learning',
      'https://arxiv.org/abs/2202.13013',
    ],
  ],
}

export const notes = {
  spectrum: [
    '等谱鼓的格点图',
    tex`\det(xI-A_{\mathrm A})=\det(xI-A_{\mathrm B}),\qquad\lambda_1\approx\frac{4-\mu_{\max}}{h^2}`,
    '在鼓面内铺方格，相邻格点连边，边缘取零。五点差分的特征值就由这张图的邻接矩阵决定，μ 是邻接矩阵的特征值，h 是格距。两面鼓的拼块规则让两张图同谱。',
    '网页用有限元和浮点迭代，脚本改用整数递推求特征多项式，逐项比较，没有舍入误差。如果图特征只取邻接谱，这样的两张图就分不开。',
    '直角边分 3、4、5 格时，两图各有 19、39、66 个顶点，特征多项式逐项相同。分 3 格时，度为 4 的顶点分别有 1 个和 2 个，所以两图不同构。分 16 格时 λ₁ 都是 2.544298，同面积正方形的精确值是 1.409943。',
  ],
} satisfies Partial<Record<LabId, CodeNote>>

export const help = {
  spectrum: tex`两面鼓的边缘固定，鼓皮上下振动。第 $k$ 阶振动满足下式，角频率是 $\sqrt{\lambda_k}$。
$$-\Delta u_k=\lambda_ku_k,\qquad u_k|_{\partial\Omega}=0$$
下方的竖线显示，鼓 A 与鼓 B 的频率逐阶重合，同面积的正方形却对不上。形状的差别留在节线里。第 4 阶时，鼓 A 被节线分成 4 块，鼓 B 只有 3 块。

点击右边的一块三角形，左边会标出三块和各自的符号。把它们折叠到一起，带符号相加，就得到右边这一块。任何一阶振动都能这样搬过去，频率不变。

接下来把阶数调到 9，节线正好落在拼接缝上，$\lambda_9=5\pi^2/4$。再把网格从 8 段换成 16 段，看算出的 $\lambda$ 怎样从上方靠近文献值。`,
} satisfies Partial<Record<LabId, string>>

export const terms: [LabId, RegExp][] = [
  [
    'spectrum',
    /鼓(?!励)|等谱|同谱|节线|节域|振动模式|谱几何|贝尔特拉米|beltrami|isospectral|drum|gordon|wolpert|\bkac\b/i,
  ],
]

export const concepts: Concept[] = [
  {
    id: 'laplace-beltrami',
    name: '拉普拉斯–贝尔特拉米算子',
    en: 'Laplace–Beltrami operator',
    ch: 13,
    part: 1,
    gist: '黎曼流形上梯度的散度，只由度量决定。它比较函数在一点的值与周围小圈上的平均值，按本课约定没有正特征值。',
    math: tex`\Delta f=\star\mathrm d\star\mathrm df`,
    needs: ['hodge-star', 'first-form'],
  },
  {
    id: 'eigenfunction',
    name: '特征函数',
    en: 'Laplacian eigenfunction',
    ch: 13,
    part: 2,
    gist: '满足 $-\\Delta u=\\lambda u$ 的非零函数，即形状自己的振动模式。紧致流形上特征值离散，特征函数可以选成一组正交归一基。',
    math: tex`-\Delta u=\lambda u`,
    needs: ['laplace-beltrami'],
  },
  {
    id: 'weyl-law',
    name: '外尔定律',
    en: 'Weyl’s law',
    ch: 13,
    part: 3,
    gist: '特征值个数的增长率由体积决定。对平面有界区域，不超过 $\\lambda$ 的个数约为面积乘 $\\lambda/(4\\pi)$，$\\lambda$ 越大越准。',
    math: tex`N(\lambda)\sim\frac{|\Omega|}{4\pi}\lambda`,
    needs: ['eigenfunction'],
  },
  {
    id: 'isospectral',
    name: '等谱流形',
    en: 'Isospectral manifolds',
    ch: 13,
    part: 4,
    gist: '特征值连同重数都相同的流形。它们的体积必然相同，却可以不等距。Gordon–Webb–Wolpert 的两面平面鼓就是不等距的例子。',
    math: tex`\lambda_k(\Omega_{\mathrm A})=\lambda_k(\Omega_{\mathrm B}),\quad k=1,2,\dots`,
    needs: ['weyl-law'],
  },
  {
    id: 'heat-kernel',
    name: '热核',
    en: 'Heat kernel',
    ch: 13,
    part: 5,
    gist: '从一点放出的单位热量在时刻 $t$ 的分布。特征函数展开给出它的长时间行为，短时间内它的对数给出测地距离的平方。',
    math: tex`p_t(x,y)=\sum_ke^{-\lambda_kt}u_k(x)u_k(y)`,
    needs: ['eigenfunction', 'geodesic'],
  },
  {
    id: 'cotangent-weights',
    name: '余切权重',
    en: 'Cotangent weights',
    ch: 13,
    part: 6,
    gist: '三角网格上拉普拉斯算子的边权，取边两侧对角余切的平均。它来自线性有限元，两角之和超过 $\\pi$ 时权重为负。',
    math: tex`w_{ij}=\tfrac12(\cot\alpha_{ij}+\cot\beta_{ij})`,
    needs: ['laplace-beltrami'],
  },
  {
    id: 'spectral-gnn',
    name: '谱图卷积',
    en: 'Spectral graph convolution',
    ch: 13,
    part: 6,
    gist: '对图信号逐个频率缩放的卷积，写成 $g(L)x$，$L$ 是图拉普拉斯矩阵。用 $K$ 次多项式代替 $g$，每个顶点就只用到 $K$ 步以内的邻居。',
    math: tex`g(L)x\approx\sum_{k=0}^{K}\theta_kT_k(\tilde L)x`,
    needs: ['eigenfunction'],
  },
]
