import type { LabId } from '../course'
import type { CodeNote, Concept, Lesson } from './types'
const tex = String.raw

export const lesson: Lesson = {
  lead: '一个皮球被捏得凹凸不平。现在让每一小片按自己的曲率伸缩，鼓得厉害的地方收紧，马鞍形的地方胀开。要算这件事，先得有一个能在任意维数里记录弯曲的量。一直伸缩下去，这个球会变成什么样？',
  parts: [
    {
      title: '绕一个小格子，方向差了多少',
      body: tex`第 1 章里，向量沿球面闭路平行移动后转了一个角。现在把闭路缩成小格子，四条边依次是 $\varepsilon X,\,\varepsilon Y,\,-\varepsilon X,\,-\varepsilon Y$，把移动一圈的结果记作 $P_\varepsilon Z$。它与 $Z$ 的差正比于 $\varepsilon^2$，系数由黎曼曲率张量 $R$ 给出，按这里的约定带负号。下式用 Levi-Civita 联络 $\nabla$，方括号是向量场的李括号。`,
      math: tex`\begin{gathered}R(X,Y)Z=\nabla_X\nabla_YZ-\nabla_Y\nabla_XZ-\nabla_{[X,Y]}Z\\P_\varepsilon Z-Z=-\varepsilon^2R(X,Y)Z+O(\varepsilon^3)\end{gathered}`,
      example: tex`单位球上边长 0.1 的格子，面积约 0.01，向量转过约 0.01 弧度，即 0.57°。记 $R(X,Y,Z,W)=\langle R(X,Y)Z,W\rangle$。它对前两个位置反对称，对后两个也反对称，前后两对可以互换，$X,Y,Z$ 轮换相加为零。扣掉这些关系，$n$ 维里剩 $n^2(n^2-1)/12$ 个独立分量，$n=2,3,4$ 时是 1、6、20。`,
    },
    {
      title: '每张切平面各有一个曲率',
      body: tex`曲面在一点只有一个高斯曲率。维数更高时，每张二维切平面各有一个。在 $T_pM$ 里选一张平面 $\sigma$，从 $p$ 沿 $\sigma$ 里的所有方向发出测地线，扫出一小片曲面。这片曲面在 $p$ 点的高斯曲率叫作 $\sigma$ 的截面曲率。$X,Y$ 可取 $\sigma$ 的任意一组基，分母是它们张成的平行四边形面积的平方。`,
      math: tex`K(\sigma)=\frac{\langle R(X,Y)Y,X\rangle}{\lVert X\rVert^2\lVert Y\rVert^2-\langle X,Y\rangle^2}`,
      example: tex`看单位球面乘一条直线的空间 $S^2\times\R$。与球面相切的平面曲率为 1，含直线方向的平面曲率为 0。保留一个球面方向，把另一个方向朝直线倾斜 $\beta$，曲率变成 $\cos^2\beta$，倾斜 60° 时是 0.25。第 7 章的雅可比方程在这里写成 $J''+R(J,\dot\gamma)\dot\gamma=0$，偏离的快慢随 $J$ 的方向而变。`,
    },
    {
      title: '小球比平坦时少了多少体积',
      body: tex`取单位向量 $v$，补成正交单位基 $v,e_2,\dots,e_n$。把 $v$ 与各个 $e_i$ 所张平面的截面曲率加起来，得到里奇曲率 $\mathrm{Ric}(v,v)$。它控制体积。沿 $v$ 射出一小束测地线，走到距离 $\rho$ 时，体积密度是平坦时的 $1-\mathrm{Ric}(v,v)\rho^2/6$ 倍，后面还有高阶项。对所有基方向再求和，就是标量曲率 $\mathrm{Scal}$。`,
      math: tex`\mathrm{Scal}=\sum_{i=1}^n\mathrm{Ric}(e_i,e_i),\qquad\frac{\mathrm{Vol}(B_\rho)}{\omega_n\rho^n}=1-\frac{\mathrm{Scal}}{6(n+2)}\rho^2+O(\rho^4)`,
      example: tex`分母 $\omega_n\rho^n$ 是同半径欧氏球的体积。单位球面 $S^n$ 有 $\mathrm{Ric}=(n-1)g$，$\mathrm{Scal}=n(n-1)$。在 $S^3$ 上取 $\rho=0.5$，体积 $2\pi\rho-\pi\sin2\rho$ 约为 0.4980，欧氏球为 0.5236，比值 0.951，展开式给 0.950。$S^2$ 上的比值是 0.9793，展开式给 0.9792。二维时 $\mathrm{Scal}=2K$，把第 6 章的圆周长展开对半径积分，就得到这一条。`,
    },
    {
      title: '把曲率写进引力方程',
      body: tex`曲率的导数满足比安基恒等式 $(\nabla_XR)(Y,Z)+(\nabla_YR)(Z,X)+(\nabla_ZR)(X,Y)=0$。缩并两次可知，爱因斯坦张量 $G=\mathrm{Ric}-\frac12\mathrm{Scal}\,g$ 的散度恒为零，能与守恒的能量动量张量 $T$ 配对。时空度量的符号取 $(-,+,+,+)$。在正交标架里，$T$ 的单位是焦耳每立方米，$G$ 的单位是每平方米，$G_N$ 是牛顿常数。`,
      math: tex`\nabla^iG_{ij}=0,\qquad \mathrm{Ric}-\tfrac12\mathrm{Scal}\,g+\Lambda g=\frac{8\pi G_N}{c^4}\,T`,
      example: tex`静止的水能量密度约 $9.0\times10^{19}$，乘上系数 $2.08\times10^{-43}$，得到 $1.9\times10^{-23}$ 每平方米，弯曲极弱。在 $\Lambda=0$ 的四维真空里，对方程取迹得 $\mathrm{Scal}=0$，于是 $\mathrm{Ric}=0$。$R$ 有 20 个分量，$\mathrm{Ric}$ 只占 10 个，所以真空里仍有潮汐力。三维时两者都是 6 个，真空必定局部平坦。二维时 $\mathrm{Ric}=Kg$，$G$ 恒为零。`,
    },
    {
      title: '让度量按曲率流动',
      body: tex`理查德·哈密顿在 1982 年提出里奇流 $\partial_tg=-2\,\mathrm{Ric}$。选取适当的坐标，$-2\,\mathrm{Ric}$ 的最高阶项就是把拉普拉斯算子作用在度量分量上。这个算子比较一点的值与周围的平均值，热量正是按它抹平温度差，第 13 章细讲。所以里奇流像一个非线性热方程。圆球会缩小，半径满足 $\rho(t)^2=\rho_0^2-2(n-1)t$。在闭曲面上补一项 $r$，取标量曲率 $2K$ 的平均值，总面积 $A$ 就不变，只剩形状在变。`,
      math: tex`\partial_tg=(r-2K)\,g,\qquad r=\frac1A\int_M2K\,\mathrm dA=\frac{4\pi\chi}{A}`,
      example: tex`实验取球面，面积定为 $4\pi$，所以 $r=2$。哈密顿与 Chow 证明，球面上任何光滑初始度量都收敛到常曲率度量。在圆球附近，把小起伏按球谐函数展开，$\ell$ 越大起伏越密，$\ell$ 阶分量的衰减率是 $\ell(\ell+1)-2$，二阶为 4，三阶为 10。三维哑铃的细颈却可能在有限时间内掐断。佩雷尔曼在断口做手术后让流继续，由此证明闭的单连通三维流形同胚于 $S^3$，这就是庞加莱猜想。`,
      lab: 'ricci',
    },
    {
      title: '图上的曲率与拥堵的桥',
      body: tex`图神经网络每层只与邻居交换消息。两团节点之间若只有一条边，远处的信息都要挤过它，输出对远处输入的导数会很小，这叫过度挤压。Topping 等人用平衡 Forman 曲率给每条边打分。端点度数为 $d_i,d_j$，$t$ 是含这条边的三角形数，$Q\ge0$ 来自内部没有对角线的四边形。有一端度数为 1 时规定为零。`,
      math: tex`\mathrm{Ric}(i,j)=\frac2{d_i}+\frac2{d_j}-2+\frac{2t}{\max(d_i,d_j)}+\frac{t}{\min(d_i,d_j)}+Q`,
      example: tex`两个四节点团用一条边相连。桥的两端度数都是 4，曲率为 $\frac24+\frac24-2=-1$，团内不碰桥的边是 $\frac43$。在旁边加一条平行的桥，原桥落进一个四边形，$Q=\frac{1+1}4$，曲率升到 $-\frac12$。照此加边是启发式重连，Tori 等人在真实数据集上复查，没有看到稳定的提升。第 7 章的角亏把曲率放在顶点上，这里放在边上。`,
    },
  ],
  references: [
    ['Carroll · 广义相对论讲义，含曲率张量与爱因斯坦方程', 'https://arxiv.org/abs/gr-qc/9712019'],
    ['Chen、Lu 与 Tian · 用里奇流证明黎曼曲面的单值化', 'https://arxiv.org/abs/math/0505163'],
    ['Perelman · 三维流形上带手术的里奇流', 'https://arxiv.org/abs/math/0303109'],
    ['Topping 等 · 用曲率理解图上的过度挤压与瓶颈', 'https://arxiv.org/abs/2111.14522'],
    ['Tori 等 · 重新检验基于曲率的图重连', 'https://arxiv.org/abs/2407.09381'],
  ],
}

export const notes = {
  ricci: [
    '球面上的归一化里奇流',
    tex`\partial_te^{2u}=2\bar K e^{2u}-2(1-\Delta_0u),\qquad\bar K=\frac{4\pi}{A}`,
    '每一小片按“K 的平均值减去当地的 K”伸缩。负曲率处胀开，曲率过大处收缩，总面积不变。',
    '用有限体积法把球面切成 81 条纬带。相邻纬带共用的通量一正一负，求和时抵消，所以面积与总曲率在离散后仍然守恒。实验改用谱方法，两套程序互相核对。',
    '哑铃 a = 0.6，赤道曲率在 t = 0、0.4 时为 −1.70、0.71。极差从 3.502 降到 t = 1.6 时的 0.009，衰减率 3.99，线性理论值为 4。',
  ],
} satisfies Partial<Record<LabId, CodeNote>>

export const help = {
  ricci: tex`先看下方的曲线。蓝色是正曲率，橙色是负曲率，绿线是最终到达的常数 1。度量写成 $g=e^{2u}g_0$，每一点的放大倍数按当地的曲率变化。
$$\partial_tu=1-K,\qquad K=e^{-2u}(1-\Delta_0u)$$
面积和 $\int K\,\mathrm dA$ 始终是 $4\pi$。前者靠归一化保持，后者来自高斯–博内定理。

接下来选梨形，把幅度调到 0.05，比较 $t=0.1$ 与 $t=1.6$ 的衰减率。先是约 10，后来约 4。三阶起伏的线性衰减率是 $3\cdot4-2=10$。它消失后，剩下非线性作用留下的二阶起伏，衰减率是 $2\cdot3-2=4$。`,
} satisfies Partial<Record<LabId, string>>

export const terms: [LabId, RegExp][] = [
  [
    'ricci',
    /里奇|ricci|黎曼曲率|曲率张量|截面曲率|标量曲率|比安基|爱因斯坦|einstein|庞加莱猜想|佩雷尔曼|perelman|过度挤压|over-?squash/i,
  ],
]

export const concepts: Concept[] = [
  {
    id: 'riemann-tensor',
    name: '黎曼曲率张量',
    en: 'Riemann curvature tensor',
    ch: 8,
    part: 1,
    gist: tex`向量绕小格子平行移动一圈后留下的差，正比于格子的面积，系数就是这个张量。它为零等价于局部能找到平直坐标。`,
    math: tex`R(X,Y)Z=\nabla_X\nabla_YZ-\nabla_Y\nabla_XZ-\nabla_{[X,Y]}Z`,
    needs: ['covariant-derivative', 'lie-bracket', 'holonomy'],
  },
  {
    id: 'sectional',
    name: '截面曲率',
    en: 'Sectional curvature',
    ch: 8,
    part: 2,
    gist: tex`给每张二维切平面一个数，等于沿这张平面射出的测地线所扫曲面在该点的高斯曲率。全部截面曲率能还原整个曲率张量。`,
    math: tex`K(\sigma)=\frac{\langle R(X,Y)Y,X\rangle}{\lVert X\rVert^2\lVert Y\rVert^2-\langle X,Y\rangle^2}`,
    needs: ['riemann-tensor', 'geodesic', 'theorema-egregium'],
  },
  {
    id: 'ricci',
    name: '里奇曲率',
    en: 'Ricci curvature',
    ch: 8,
    part: 3,
    gist: tex`把含同一单位向量的正交平面的截面曲率相加。它决定沿这个方向射出的一束测地线体积密度怎样偏离平坦空间。`,
    math: tex`\mathrm{Ric}(v,v)=\sum_{i=2}^nK(\mathrm{span}\{v,e_i\})`,
    needs: ['sectional', 'jacobi-field'],
  },
  {
    id: 'scalar-curvature',
    name: '标量曲率',
    en: 'Scalar curvature',
    ch: 8,
    part: 3,
    gist: tex`里奇曲率在一组正交单位方向上的总和。它为正时，足够小的测地球体积小于同半径的欧氏球。曲面上它等于 $2K$。`,
    math: tex`\mathrm{Scal}=\sum_i\mathrm{Ric}(e_i,e_i)`,
    needs: ['ricci'],
  },
  {
    id: 'einstein',
    name: '爱因斯坦方程',
    en: 'Einstein field equations',
    ch: 8,
    part: 4,
    gist: tex`用能量与动量的分布规定时空的里奇曲率。左边的散度恒为零，来自比安基恒等式，与能量动量守恒相容。`,
    math: tex`\mathrm{Ric}-\tfrac12\mathrm{Scal}\,g+\Lambda g=\tfrac{8\pi G_N}{c^4}T`,
    needs: ['scalar-curvature'],
  },
  {
    id: 'ricci-flow',
    name: '里奇流',
    en: 'Ricci flow',
    ch: 8,
    part: 5,
    gist: tex`让度量沿负的里奇曲率方向演化，像热方程那样抹平起伏。球面上保持面积的版本总会收敛到常曲率度量。`,
    math: tex`\partial_tg=-2\,\mathrm{Ric}`,
    needs: ['ricci', 'gauss-bonnet'],
  },
  {
    id: 'graph-ricci',
    name: '图上的里奇曲率',
    en: 'Graph Ricci curvature',
    ch: 8,
    part: 6,
    gist: tex`给图的每条边一个数，团内的边为正，连接两团的桥为负。它能标出消息传递的瓶颈，供启发式加边使用。`,
    math: tex`\tfrac2{d_i}+\tfrac2{d_j}-2+\cdots`,
    needs: ['ricci'],
  },
]
