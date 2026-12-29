import type { LabId } from './course'
type Passage = { title: string; body: string; math?: string; example?: string; lab?: LabId }
type Lesson = { lead: string; parts: Passage[]; references: [string, string][] }
const tex = String.raw
const ddg: [string, string] = [
  'Keenan Crane · 离散微分几何讲义',
  'https://www.cs.cmu.edu/~kmcrane/Projects/DDG/',
]
export const lessons: Lesson[] = [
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
]
