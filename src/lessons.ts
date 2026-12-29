import type { LabId } from './course'
type Passage = { title: string; body: string; math?: string; example?: string; lab?: LabId }
type Lesson = { lead: string; parts: Passage[]; references: [string, string][] }
const tex = String.raw
const ddg: [string, string] = [
  'Keenan Crane · 离散微分几何讲义',
  'https://www.cs.cmu.edu/~kmcrane/Projects/DDG/',
]
const riemann: [string, string] = [
  '宾夕法尼亚大学 · 黎曼几何讲义，第 9 章雅可比场',
  'https://www.cis.upenn.edu/~cis6100/Riemann.pdf#page=86',
]
// Chapter 5 has a dedicated interactive code reader.
export const lessons: (Lesson | null)[] = [
  {
    lead: '站在旋转木马上，靠内和靠外的两个人同时转过 30°。两人经历的角度变化相同，脚下划过的弧长却不同。要从坐标算出真实的运动，先弄清坐标里的“一步”代表什么。',
    parts: [
      {
        title: '在一小块区域里给点编号',
        body: tex`平面上的点可以用 $(x,y)$ 表示，也可以用半径和角度 $(r,\theta)$ 表示。坐标图把空间中的一小块对应到一组数，下面的 $F$ 则反过来把这组数还原成点。`,
        math: tex`F(r,\theta)=(r\cos\theta,r\sin\theta)`,
        example: tex`取 $r>0$ 且 $-\pi<\theta<\pi$，就避开了原点和负半轴。在另一张图中把角度范围换成 $(0,2\pi)$，就可以覆盖负半轴。两张图重叠处能光滑地换算坐标。光滑流形正是靠这样的局部坐标图来做微积分。原点可以改用直角坐标覆盖。`,
      },
      {
        title: '两列向量，两个基本动作',
        body: tex`先固定角度，只改变半径，再固定半径，只改变角度。两次求偏导得到两支向量，它们是雅可比矩阵的两列。在正则点，两列线性无关，任意速度都能唯一写成它们的线性组合。角度一律按弧度计算。`,
        math: tex`J=DF=\begin{pmatrix}\cos\theta&-r\sin\theta\\\sin\theta&r\cos\theta\end{pmatrix},\qquad\det J=r`,
        example: tex`在 $(r,\theta)=(2,0)$，两列为 $(1,0)$ 和 $(0,2)$。沿半径每秒走 3 个单位，同时每秒转 1 弧度，速度就是 $(3,2)$。在 $r=0$，第二列消失了，这说明极坐标在这里失效，平面本身仍然光滑。`,
      },
      {
        title: '让一步缩短一半',
        body: tex`把起点记作 $q$，坐标增量记作 $h$。真实位移由两个位置相减得到，线性预测只需要起点处的矩阵。对这里的光滑映射，当 $h$ 足够小时，误差的范数不超过 $C\lVert h\rVert^2$，其中 $C$ 与步长无关。`,
        math: tex`F(q+h)-F(q)=Jh+O(\lVert h\rVert^2)`,
        example: tex`从半径 1.5 处出发，同时增加 1 个长度单位和 $\pi/6$ 弧度。默认实验的误差约为 0.573。把两个增量同时减半，误差降到约 0.142。若只沿半径走，映射已经是线性的，误差为零。`,
        lab: 'polar',
      },
      {
        title: '速度往前推，测量往回拉',
        body: tex`把运动写成曲线 $q(t)$，链式法则告诉我们，速度 $v=\dot q$ 经 $F$ 推前后是 $Jv$。假如终点有一支温度计，记录空间里的温度 $f$，也可以先把温度写成坐标的函数，再对时间求导。这两种测量必须一致。`,
        math: tex`\mathrm d(f\circ F)_q(v)=\mathrm df_{F(q)}(Jv),\qquad F^*\alpha=J^\mathsf{T}\alpha`,
        example: tex`把余切向量的系数写成列。取 $f(x,y)=x+2y$，在 $(r,\theta)=(2,0)$ 取坐标速度 $(3,1)$，空间速度为 $(3,2)$，直接测得 $3+2\times2=7$。把测量拉回去得到 $(1,4)$，与坐标速度 $(3,1)$ 配对仍是 7。这个配对就是下一章的起点。`,
      },
    ],
    references: [
      [
        'MIT 18.02 · 换元、局部线性化与雅可比矩阵',
        'https://ocw.mit.edu/courses/18-02-multivariable-calculus-fall-2007/fc290ffd36e6ad414dd303887f353523_lec_week8.pdf',
      ],
      ddg,
    ],
  },
  {
    lead: '想象你在地球上记录风向。两座城市都报告“向东”，但从太空看，两支箭头可能指向完全相反的方向。要比较这些数据，先要问每支箭头属于哪个空间。',
    parts: [
      {
        title: '每个点有自己的方向',
        body: tex`在曲面 $M$ 上取一点 $p$。让一条曲线从这里出发，它在这一刻的速度就是切向量。所有可能的速度组成切空间 $T_pM$。把每个点连同它自己的切空间一起收集起来，就得到切丛。投影 $\pi$ 只保留箭头的起点。`,
        math: tex`TM=\bigsqcup_{p\in M}T_pM,\qquad\pi(p,v)=p`,
        example: tex`在单位球上对 $x\cdot x=1$ 求导，得到 $x\cdot v=0$。所以在北极 $(0,0,1)$，向量 $(1,0,0)$ 是切向量，到赤道上的 $(1,0,0)$ 处，它却指向球外。`,
      },
      {
        title: '用一个数描述方向',
        body: tex`温度场 $f$ 在点 $p$ 的微分 $\mathrm d f_p$ 接收一个速度，返回沿该方向的温度变化率。这种线性测量叫作余切向量，属于 $T_p^*M$。把取值相同的位置画成平行线，穿过等值线越快，读数的绝对值就越大。`,
        math: tex`\alpha=a\,\mathrm dx+b\,\mathrm dy,\quad \alpha(v)=av^x+bv^y`,
        example: tex`取 $\alpha=2\,\mathrm dx-\mathrm dy$。沿 $(1,2)$ 运动，读数为 0。改沿 $(2,1)$ 运动，读数就变成 3。这说明沿等值线走也可以有非零速度。`,
        lab: 'bundle',
      },
      {
        title: '从张量到特征场',
        body: tex`在每个点，把 $r$ 份切空间与 $s$ 份余切空间做张量积就得到 $(r,s)$ 型张量的纤维。给每个点光滑地选一个元素，叫作这个丛的截面。风速场是切丛的截面，给两个速度计算内积的度量 $g$ 是 $(0,2)$ 型张量场。`,
        math: tex`(T^{(r,s)}M)_p=(T_pM)^{\otimes r}\otimes(T_p^*M)^{\otimes s}`,
        example: tex`换坐标时，若向量分量变为 $Jv$，余切分量作为列向量就变成 $J^{-\mathsf T}\alpha$。两者配对仍是 $\alpha^\mathsf T v$。这个标量不依赖坐标的选择。`,
      },
      {
        title: '把风向带回起点',
        body: tex`沿路径平行移动时，Levi-Civita 联络要求向量的协变导数为零。在嵌入三维空间的曲面上，这意味着向量的瞬时变化只沿法向。走完闭路后，向量可能转过一个角度，称为和乐角。`,
        math: tex`\nabla_{\dot\gamma}v=0,\qquad \Delta\theta\equiv\iint_D K\,\mathrm dA \pmod {2\pi}`,
        example: tex`取球面的八分之一作区域，边界按正向绕行。面积是 $\pi R^2/2$，高斯曲率是 $1/R^2$，相乘得到 $\pi/2$。规范等变网格卷积也要把邻居的方向先对齐，才能合并向量特征。`,
        lab: 'transport',
      },
    ],
    references: [ddg, ['Gauge Equivariant Mesh CNNs · 网格上的局部标架', 'https://arxiv.org/abs/2003.05425']],
  },
  {
    lead: '把两支箭头依次放在桌面上，它们围出的面积有大小，也记录了你先沿哪一条边出发。这种对顺序的敏感性，既出现在积分里，也出现在电子波函数里。',
    parts: [
      {
        title: '从点值到面积',
        body: tex`一个光滑函数是 0-形式。一张沿曲线计量的线性标尺是 1-形式。2-形式接收两支向量，给出带方向的面积权重。一般的 $k$-形式在每一点都是交替的 $k$ 线性映射。所有光滑 $k$-形式构成 $\Omega^k(M)$。`,
        math: tex`\Omega^k(M)=\Gamma(\Lambda^k T^*M)`,
        example: tex`在三维中，$\mathrm dx\wedge\mathrm dy$ 测量投影到 $xy$ 平面后的有向面积。若一条边平行于 $z$ 轴，投影会塌缩，读数为零。`,
      },
      {
        title: '交换一次，翻转一次',
        body: tex`把两个 1-形式 $\alpha,\beta$ 组合起来，先分别测量两支向量，再从第一种配对的乘积中减去交叉配对的乘积。这恰好是一个二阶行列式。交换两列或两行都会变号。`,
        math: tex`(\alpha\wedge\beta)(v,u)=\alpha(v)\beta(u)-\alpha(u)\beta(v)`,
        example: tex`令 $\alpha=\mathrm dx,\ \beta=\mathrm dy$，取 $v=(2,1)$、$u=(-1,2)$，就得到 $2\times2-(-1)\times1=5$。交换两支向量后得到 $-5$，若让它们平行就得到 0。`,
        lab: 'wedge',
      },
      {
        title: '坐标变换如何改变体积',
        body: tex`若 $\omega$ 是 $p$-形式、$\eta$ 是 $q$-形式，交换两者的符号是 $(-1)^{pq}$。所以奇数阶形式和自身的楔积总为零，偶数阶不一定。最高阶形式的拉回，正好带出坐标变换的雅可比行列式。`,
        math: tex`f^*(\mathrm dy^1\wedge\cdots\wedge\mathrm dy^n)=\det(Df)\,\mathrm dx^1\wedge\cdots\wedge\mathrm dx^n`,
        example: tex`在可逆生成模型中，若 $y=f(x)$，密度满足 $p_Y(y)=p_X(x)/|\det Df(x)|$。概率质量没有正负之分，所以这里对行列式取绝对值。`,
      },
      {
        title: '交换两个同自旋电子',
        body: tex`取两个正交归一的空间轨道。两电子占据这两个轨道时，反对称的空间波函数可以用 Slater 行列式表示。交换两个同自旋电子相当于交换两列，因此波函数翻号，概率密度保持不变。`,
        math: tex`\Psi(x_1,x_2)=\frac{1}{\sqrt2}\begin{vmatrix}\phi_0(x_1)&\phi_0(x_2)\\\phi_1(x_1)&\phi_1(x_2)\end{vmatrix}`,
        example: tex`当 $x_1=x_2$ 时，两列完全相同，行列式为 0。FermiNet 将类似的反对称结构嵌入神经网络。实验使用一维谐振子的解析轨道，方便单独看清交换这一步。`,
        lab: 'slater',
      },
    ],
    references: [ddg, ['Pfau 等 · FermiNet 与多电子波函数', 'https://arxiv.org/abs/1909.02487']],
  },
  {
    lead: '在一片平面水流里铺满小方格。沿每个格子的边界逆时针走一圈，记录水流在行进方向上的累积作用。把全部读数相加，会留下哪些边？',
    parts: [
      {
        title: '把微小环流加起来',
        body: tex`令 $\omega=P\,\mathrm dx+Q\,\mathrm dy$。外微分给出单位有向面积上的局部环流密度。两个相邻格子沿公共边的行进方向相反，同一条边的积分恰好抵消。`,
        math: tex`\mathrm d\omega=(\partial_x Q-\partial_y P)\,\mathrm dx\wedge\mathrm dy`,
        example: tex`取 $P=-y,\ Q=x$。单位面积上环流为 2，所以边长 2.5 的正方形上，边界环流恰好为 $2\times 2.5^2=12.5$。`,
      },
      {
        title: '边界也可能在内部',
        body: tex`对紧致有向流形 $D$ 和光滑的相应次数形式，斯托克斯定理把区域内的外微分积分变成边界上的积分。边界采用诱导定向。在平面上沿边界走，区域应一直在左手边，外圈逆时针、内圈顺时针。`,
        math: tex`\int_D\mathrm d\omega=\int_{\partial D}\omega`,
        example: tex`在去掉原点的平面上，角度形式 $\omega=(-y\,\mathrm dx+x\,\mathrm dy)/(x^2+y^2)$ 处处闭合。外圈环流为 $2\pi$，内圈为 $-2\pi$。漏算内圈才会出现矛盾。`,
        lab: 'stokes',
      },
      {
        title: '为什么连续求两次得到零',
        body: tex`外微分把 $k$-形式变成 $(k+1)$-形式，不需要度量。它对乘积满足带符号的莱布尼茨律。对光滑函数，混合二阶偏导对称，楔积却是反对称的，成对项因此相消。同样的道理适用于每个形式系数。`,
        math: tex`\mathrm d(\alpha\wedge\beta)=\mathrm d\alpha\wedge\beta+(-1)^k\alpha\wedge\mathrm d\beta,\qquad \mathrm d^2=0`,
        example: tex`若 $\mathrm d\omega=0$，称它为闭形式。若 $\omega=\mathrm d\alpha$，称它为恰当形式。恰当形式必闭。带孔区域的角度形式绕圈积分不为零，因此没有全局单值势函数。这个差别由 de Rham 上同调刻画。`,
      },
      {
        title: '把三维向量微积分翻译回来',
        body: tex`在标准定向的欧氏三维空间，度量把向量和 1-形式相互转换。Hodge 星算子再把 $k$-形式变成 $(3-k)$-形式。用这两步转换，外微分的三个阶段就对应熟悉的梯度、旋度和散度。`,
        math: tex`\mathrm{grad}\,f=(\mathrm df)^\sharp,\quad\mathrm{curl}\,F=(\star\mathrm dF^\flat)^\sharp,\quad\mathrm{div}\,F=\star\mathrm d\star F^\flat`,
        example: tex`取 $f=x^2y$，得到 $\mathrm df=2xy\,\mathrm dx+x^2\,\mathrm dy$。再求一次，系数是 $2x-2x=0$。可以把这些系数直接填入计算器。`,
        lab: 'symbolic',
      },
    ],
    references: [['Math Insight · 从微小环流到格林公式', 'https://mathinsight.org/greens_theorem_idea'], ddg],
  },
  {
    lead: '一个几何问题可以改变模型的更新方向、隐藏特征和输出约束。这里用四个可以独立复算的小模型，分开观察每种选择的效果。',
    parts: [
      {
        title: '优化器如何定义“一小步”',
        body: tex`损失微分 $\mathrm d L$ 告诉我们各方向的一阶变化。要从中选出最陡的下降方向，还需定义哪些方向的步长相同。自然梯度用模型分布的 Fisher 信息作为度量。在正则、非奇异的模型中，它描述了相邻分布的局部差异。`,
        math: tex`G=\mathbb E_{p_\theta}[\nabla\log p_\theta\,\nabla\log p_\theta^\mathsf T],\qquad \Delta\theta=-\eta G^{-1}\mathrm dL`,
        example: tex`用固定协方差的高斯分布拟合均值，Fisher 矩阵就是精度矩阵。实验中它恰好也等于损失 Hessian。离开这个例子，两者通常有区别，有限步的更新也未必具有严格的重参数化不变性。`,
        lab: 'gradient',
      },
      {
        title: '把守恒写进边信号',
        body: tex`用 $B_1$ 记录每条边的起点与终点，用 $B_2$ 记录每个三角形的有向边。每个三角形的边界没有端点，所以 $B_1B_2=0$。在标准离散内积下，边信号可以分成正交的梯度、余恰当和调和三部分。`,
        math: tex`\omega=B_1^\mathsf T\phi+B_2\psi+h,\quad B_1h=0,\quad B_2^\mathsf T h=0`,
        example: tex`如果网络输出面势 $\psi$，再取 $B_2\psi$，节点净流入就会自动抵消。只用这种约束也可能排除绕洞调和流。物理信息神经网络还要单独满足边界条件与动力学方程。`,
        lab: 'hodge',
      },
      {
        title: '旋转分子后哪些量要跟着转',
        body: tex`孤立分子的能量是标量，整体旋转或平移不应改变它。力向量应跟着旋转。对称无迹二阶张量的五个独立分量则一起按二阶表示变换。这是三类不同的输出约束。`,
        math: tex`E(Rx+t)=E(x),\quad F(Rx+t)=RF(x),\quad Q(Rx+t)=RQ(x)R^\mathsf T`,
        example: tex`等变网络用旋转表示及其张量积来组织特征。另一个局部问题是曲面上每个节点的坐标标架也可以独立旋转。规范等变卷积要同时考虑邻点间的平行移动和卷积核的变换律，第一章的闭路实验展示了为什么路径会有影响。`,
        lab: 'equivariance',
      },
      {
        title: '生成路径必须留在曲面上吗',
        body: tex`球面上的两点用直线相连，轨迹通常会穿过球内部。流形流匹配选择与空间相容的概率路径，用切向量场描述样本运动。在单位球上，非对跖点之间的短弧给出一条简单的条件路径。`,
        math: tex`x_t=\exp_{x_0}(t\log_{x_0}x_1),\qquad\partial_t\rho+\operatorname{div}_g(\rho v_t)=0`,
        example: tex`地球上的位置可以用球面描述，分子扭转角则具有周期性，适合用圆或多个圆的乘积描述。实验跟踪一对端点之间的路径，不涉及训练生成网络。`,
        lab: 'flow',
      },
    ],
    references: [
      ['Martens · 自然梯度法', 'https://arxiv.org/abs/1412.1193'],
      ['Signal processing on simplicial complexes · 单纯复形信号', 'https://arxiv.org/abs/2106.07471'],
      ['Thomas 等 · Tensor Field Networks', 'https://arxiv.org/abs/1802.08219'],
      ['Chen 与 Lipman · Flow Matching on General Geometries', 'https://arxiv.org/abs/2302.03660'],
    ],
  },
  null,
  {
    lead: '把一张纸松松地卷成圆柱，沿纸面量两点间一小段铅笔线的长度。只要没有拉伸，长度就不变。但手指沿着圆周滑动时，方向却在变。怎样分开描述这两件事？',
    parts: [
      {
        title: '用第一基本形式量长度',
        body: tex`设曲面由 $X(u,v)$ 参数化，两列偏导组成矩阵 $J=[X_u\ X_v]$。沿参数速度 $a$ 移动，空间速度为 $Ja$。把它与自身点乘得到第一基本形式，也就是曲面的诱导度量。它还决定局部的夹角和面积。`,
        math: tex`g=J^\mathsf{T}J,\quad \lVert Ja\rVert^2=a^\mathsf{T}ga,\quad \mathrm dA=\sqrt{\det g}\,\mathrm du\,\mathrm dv`,
        example: tex`取 $X(u,v)=(R\cos(u/R),R\sin(u/R),v)$，这里 $u$ 是绕圆周的弧长。两列偏导正交且都是单位向量，所以 $g=I$。圆柱与平面局部等距。但绕一周后 $u$ 增加 $2\pi R$，却回到了同一点，平面没有这个周期。`,
      },
      {
        title: '用第二基本形式量弯曲',
        body: tex`取单位法向 $N$。沿曲线对位置求两次导数，投到法向，含参数加速度的项就消失了。剩下的二阶偏导组成第二基本形式 $b$。用法向加速度除以速率的平方，就得到沿这一方向的法曲率。`,
        math: tex`b_{ij}=\langle X_{ij},N\rangle,\quad k_n(a)=\frac{a^\mathsf T b a}{a^\mathsf T g a},\quad S=g^{-1}b`,
        example: tex`形算子 $S=-\mathrm dN$ 的两个特征值是主曲率。圆柱沿轴向的法曲率是零，沿圆周的绝对值是 $1/R$。高斯曲率 $K=k_1k_2$ 为零，平均曲率 $H=(k_1+k_2)/2$ 却非零。反转法向会使 $H$ 变号，$K$ 保持不变。`,
      },
      {
        title: '在马鞍面找一条不弯的截线',
        body: tex`过一点，沿给定切向和法向张成的平面切开曲面，得到法截线。取正交单位主方向作基，令 $\theta$ 从第一主方向量起，欧拉公式给出该方向的法曲率。`,
        math: tex`k_n(\theta)=k_1\cos^2\theta+k_2\sin^2\theta`,
        example: tex`在 $z=(x^2-y^2)/2$ 的原点取向上法向，主曲率为 $1$ 和 $-1$。沿 $45^\circ$ 切开时，两项抵消。这条渐近方向上法曲率为零，但该点的高斯曲率仍为 $-1$。`,
        lab: 'curvature',
      },
      {
        title: '为什么测地线在空间里也能弯',
        body: tex`沿曲面走时，坐标基也在变化。把空间加速度投影到切平面，所得切向加速度就是速度的协变导数。它为零的曲线是仿射参数化的测地线。下式中的克里斯托费尔符号记录坐标基的切向变化，重复指标求和。`,
        math: tex`\ddot u^k+\Gamma^k_{ij}\dot u^i\dot u^j=0,\qquad \Gamma^k_{ij}=g^{k\ell}\langle X_{ij},X_\ell\rangle`,
        example: tex`把卷起的纸摊平，斜直线在圆柱上对应螺旋线。它的加速度可以沿法向，切向分量却为零。测地线在足够短的区间上最短，继续延长就未必了。单位球上的大圆走过半圈后，反向绕过去更短。`,
      },
      {
        title: '不离开曲面，能测出弯曲吗',
        body: tex`高斯绝妙定理说明，虽然 $K$ 可以用法向算出，它也完全由度量及其导数决定。一位只能在曲面内测距的观察者，可以比较半径为 $\rho$ 的小测地圆的周长和欧氏圆的周长。`,
        math: tex`L(\rho)=2\pi\rho\left(1-\frac{K(p)}6\rho^2+o(\rho^2)\right)`,
        example: tex`单位球上，从北极走弧长 $\rho$ 到达的纬圈半径为 $\sin\rho$，周长为 $2\pi\sin\rho$。展开后读出 $K=1$。下一章把这条纬圈拆开，追踪相邻经线间的间隔。`,
      },
    ],
    references: [ddg, riemann],
  },
  {
    lead: '从北极沿两条经线以同样的速度向南走。赤道之前越走越远，过了赤道又逐渐靠近，最后在南极相遇。接下来先看一束测地线，再把视野扩大到整个曲面。',
    parts: [
      {
        title: '微调出发方向',
        body: tex`以弧长 $s$ 为参数，沿初始方向角 $\alpha$ 发出单位速测地线 $\gamma_\alpha(s)$。对 $\alpha$ 求导就得到雅可比场 $J$。在曲面上，把初始转向 $E(0)=\partial_\alpha\dot\gamma_\alpha(0)$ 沿参考路径平行移动，得到始终垂直于速度的单位切向量 $E$，就可以写成 $J=jE$。`,
        math: tex`j''(s)+K(\gamma(s))j(s)=0,\quad j(0)=0,\quad j'(0)=1`,
        example: tex`同一点出发给出初值 0，每弧度的初始转向给出初始导数 1。小夹角 $\Delta\alpha$ 下，两点的距离一阶近似为 $|j(s)\Delta\alpha|$。极坐标里的雅可比矩阵描述一个映射的微分，这里的场描述一族测地线的变化。`,
      },
      {
        title: '什么时候会再次相遇',
        body: tex`当曲率恒定，方程有显式解。在单位球上，横向偏离先增后减，到 $s=\pi$ 时再次归零。这时存在两端都为零的非平凡雅可比场，南极因此是北极沿这条经线的共轭点。`,
        math: tex`j(s)=\begin{cases}\sin(\sqrt K s)/\sqrt K& K>0\\s&K=0\\\sinh(\sqrt{-K}s)/\sqrt{-K}&K<0\end{cases}`,
        example: tex`把 $K$ 改为 $1/4$，首个共轭点移到 $2\pi$，已在实验的显示范围之外。单位球两极之间有无穷多条最短弧，这也解释了球面流匹配实验为什么避开对跖点。`,
        lab: 'jacobi',
      },
      {
        title: '把曲率加到整张曲面上',
        body: tex`对紧致、连通、可定向且无边界的光滑曲面，高斯–博内定理把总高斯曲率与欧拉示性数 $\chi$ 联系起来。若曲面有 $g$ 个把手，则 $\chi=2-2g$。带边界的区域还需要加入边界的测地曲率和角点的外转角。`,
        math: tex`\int_M K\,\mathrm dA=2\pi\chi(M)=4\pi(1-g)`,
        example: tex`半径为 $R$ 的球面处处有 $K=1/R^2$，乘以整个球面积 $4\pi R^2$ 得 $4\pi$。标准环面的外圈为正，内圈为负，总和为零。总和为零并不意味着每一点都平坦。`,
      },
      {
        title: '只用三角形也能算出总曲率',
        body: tex`沿一个顶点剪开相邻的平面三角形，把它们摊到桌面上。围绕顶点的角度加起来若不够一周，留下的缺口就是角亏 $\delta_v$。若摊开时发生重叠，角亏为负。网格各顶点的角亏是集中在这些点上的积分曲率。`,
        math: tex`\sum_v\delta_v=2\pi V-\pi F=2\pi(V-E+F)`,
        example: tex`每个三角形的内角和是 $\pi$，所以减去 $\pi F$。封闭网格每条边恰好由两个面共享，故 $3F=2E$。这个等式对三角多面体精确成立，无须先取无限细的网格。正八面体的 6 个顶点各缺 $120^\circ$，合计 $720^\circ$。`,
        lab: 'gauss',
      },
      {
        title: '回到外微分与 Hodge 分解',
        body: tex`对连通闭可定向曲面，贝蒂数 $b_k$ 是第 $k$ 个实系数上同调空间的维数。Hodge 理论给每个上同调类选出唯一的调和代表。由 $b_0=b_2=1$ 可以直接读出独立的调和 1-形式有多少。`,
        math: tex`\chi=b_0-b_1+b_2,\qquad b_1=2g`,
        example: tex`球面没有非零调和 1-形式，环面有两条独立的周期方向。第 4 章的带孔平面网格有边界，只有一个独立绕孔方向。那里要用对应的离散复形计算，不能套用闭曲面的 $2g$。`,
      },
    ],
    references: [riemann, ddg],
  },
]
