import type { LabId } from '../course'
import type { CodeNote, Concept, Lesson } from './types'
const tex = String.raw

export const lesson: Lesson = {
  lead: '给每座城市的钟各调一个时差，电子波函数的相位也可以这样逐点重设。找到电子的概率一处都没变，相邻两点的相位差却全乱了。带着相位绕一圈再回来，哪些读数不受调钟影响？其中什么量始终是整数？',
  parts: [
    {
      title: '每一点都能另选参考相位',
      body: tex`电子波函数在一点的值是复数，它的相位要对着一个参考方向读。这个参考方向叫局部标架，可以逐点另选。把一点处全部可选的标架收成一条纤维，就得到主丛。同一点的两个标架相差结构群 $G$ 的唯一一个元素，这里 $G=U(1)$，元素是 $e^{i\chi}$。两块区域各选一套标架，重叠处的读数由转移函数换算。它与第 1 章的写法相同，只是取值限定在 $G$ 里。`,
      math: tex`\psi_a=t_{ab}\,\psi_b,\qquad t_{ab}\,t_{bc}=t_{ac},\qquad t_{ab}(x)\in G`,
      example: tex`某点读数是 $3+4i$，概率密度是 25。换一个参考相位，读数乘以 $i$ 变成 $-4+3i$，密度仍是 25。球面至少要用两块坐标片，赤道附近的转移函数可以取 $e^{in\varphi}$，$\varphi$ 是经度。绕赤道一圈，它转 $n$ 周。只要 $n\ne0$，两套标架就不能连续地改成同一套。这个 $n$ 改不掉，第 5 节会用积分把它读出来。`,
    },
    {
      title: '让导数经得起改相位',
      body: tex`把 $\psi$ 换成 $e^{i\chi}\psi$ 再求导，会多出一项 $i\,\mathrm d\chi$。为了抵消它，引入规范势 $A$，它是实值 1-形式，也就是联络在所选标架下的写法。协变导数取 $D=\mathrm d-iA$，改相位时 $A$ 同步变成 $A+\mathrm d\chi$。矩阵群的情形用李代数值的势 $\mathcal A$，写 $D=\mathrm d+\mathcal A$。两种写法的换算是 $\mathcal A=-iA$。要求 $D\psi$ 也只乘上 $g$，就推出势的变换规则，它叫规范变换。`,
      math: tex`D'(g\psi)=g\,D\psi\ \Longrightarrow\ \mathcal A'=g\mathcal A g^{-1}-\mathrm dg\,g^{-1}`,
      example: tex`在直线上取 $\psi=1$、$A=0$，则 $D\psi=0$。改相位得 $\psi'=e^{3ix}$，普通导数变成 $3i\,e^{3ix}\,\mathrm dx$。新的势是 $A'=3\,\mathrm dx$，于是 $D'\psi'=(3i-3i)\,e^{3ix}\,\mathrm dx=0$，结论没有变。从零势变来的 $-\mathrm dg\,g^{-1}$ 叫纯规范。令 $h=g^{-1}$，它等于 $h^{-1}\mathrm dh$，正是第 10 章毛雷尔–嘉当形式的样子。`,
    },
    {
      title: '绕小方格一圈，读出场强',
      body: tex`势可以随意改。要找改不掉的量，就沿小方格走一圈。协变导数先走 $x$ 再走 $y$，与先 $y$ 后 $x$ 的差，由场强 $\mathcal F$ 给出。它是李代数值 2-形式，也是联络的曲率。换标架时 $\mathcal F$ 只被 $g$ 共轭，不带导数项。$U(1)$ 的元素可以交换，二次项为零，于是 $F=\mathrm dA$ 完全不变，换算是 $\mathcal F=-iF$。`,
      math: tex`\mathcal F=\mathrm d\mathcal A+\mathcal A\wedge\mathcal A,\quad\mathcal F'=g\mathcal Fg^{-1},\quad D_{\mathcal A}\mathcal F=\mathrm d\mathcal F+\mathcal A\wedge\mathcal F-\mathcal F\wedge\mathcal A=0`,
      example: tex`$A=-y\,\mathrm dx+x\,\mathrm dy$ 给出 $F=2\,\mathrm dx\wedge\mathrm dy$。加上 $\mathrm d(xy)$ 后势变成 $2x\,\mathrm dy$，场强仍是同一个。最后一式叫比安基恒等式，对 $U(1)$ 就是 $\mathrm dF=0$，即第 3 章麦克斯韦方程的第一行。矩阵群里，常值势也能有场强。取 $\mathcal A=a\,\mathrm dx+b\,\mathrm dy$，则 $\mathcal F=[a,b]\,\mathrm dx\wedge\mathrm dy$，两矩阵不交换时它不为零。`,
    },
    {
      title: '让场自己满足方程',
      body: tex`把场强的平方积分成作用量 $S$。迹在共轭下不变，所以 $S$ 不依赖标架。下式取 $G\subset U(n)$ 和黎曼度量，此时 $S\ge0$，换成时空号差要整体变号。对势作变分得到杨–米尔斯方程，$\mathcal J$ 是外加的源。对 $U(1)$ 取 $\mathcal J=-iJ$，它变成 $\mathrm d\star F=\star J$，正是第 3 章麦克斯韦方程的第二行。非交换时 $\mathcal F$ 含势的二次项，场会与自己作用，两个解相加一般不再是解。`,
      math: tex`S=-\tfrac12\int\Tr(\mathcal F\wedge\star\mathcal F),\qquad D_{\mathcal A}\star\mathcal F=\star\mathcal J`,
      example: tex`记 $\sigma_1,\sigma_2,\sigma_3$ 为三个泡利矩阵，也写作 $\sigma_x,\sigma_y,\sigma_z$。它们的平方都是单位矩阵，满足 $\sigma_1\sigma_2=-\sigma_2\sigma_1=i\sigma_3$ 及其轮换。取 $T_k=-\tfrac i2\sigma_k$，则 $[T_1,T_2]=T_3$。平坦空间里的常值势 $T_1\,\mathrm dx+T_2\,\mathrm dy$ 给出作用量密度 $\tfrac14$，势加倍后变成 $4$，是原来的 16 倍。格点规范理论把势换成每条边上的群元，用绕小方格的乘积取迹来构造作用量。规范等变的归一化流可以直接提议整组群元，还要用 Metropolis 接受步骤校正，样本分布才会收敛到目标。Kanwar 等人的演示限于二维 $U(1)$ 理论。`,
    },
    {
      title: '相位绕一圈，曲面上数出整数',
      body: tex`哈密顿量随参数缓慢变化，所选能级始终不与别的能级相碰。沿回路把本征态 $|u\rangle$ 选得光滑，并且首尾相同。参数绕回原处时，态除能量累积的动力学相位外，还多出贝里相位 $\oint A$。两能级系统除去常数项可写成 $H=\mathbf d\cdot\boldsymbol\sigma$，这个相位等于 $\mathbf d$ 的方向所围有向立体角的一半，下能级取正号，上能级取负号。若参数面 $\Sigma$ 闭合且有向，$F$ 的总通量必为 $2\pi$ 的整数倍，这个整数 $C$ 叫陈数。$F/2\pi$ 的上同调类叫第一陈类，换一个联络也不变。这种只由丛决定的上同调类统称示性类。`,
      math: tex`A=i\langle u|\mathrm du\rangle,\qquad F=\mathrm dA,\qquad C=\frac1{2\pi}\int_\Sigma F\in\Z`,
      example: tex`让 $\mathbf d$ 走遍单位球面，$\theta$ 是极角，取下能级。北半球用 $A_N=\sin^2\tfrac\theta2\,\mathrm d\varphi$，南半球用 $A_S=-\cos^2\tfrac\theta2\,\mathrm d\varphi$，场强都是 $\tfrac12\sin\theta\,\mathrm d\theta\wedge\mathrm d\varphi$。由斯托克斯定理，总通量等于赤道上的 $\oint(A_N-A_S)=\oint\mathrm d\varphi=2\pi$，所以 $C=1$。它就是第 1 节转移函数里的 $n$，数出下能级本征态组成的复线丛扭转了几周。一般闭曲面挖去一个圆盘，也只需两套标架。两势之差是转移函数相位的微分，绕一圈必得整周。`,
      lab: 'chern',
    },
    {
      title: '整数在哪里出现，又在哪里失效',
      body: tex`二维晶体的动量取遍布里渊区，对边相接成为环面。化学势落在能隙里、温度为零、忽略电子间相互作用时，霍尔电导由各满带的陈数之和 $C$ 决定。$C=1$ 对应霍尔电阻约 $25812.807\,\Omega$。改动材料参数，只要能隙不关闭，$C$ 就不变。化学势进入能带后，这个公式不再适用。分子里也有类似的相位。两张势能面相碰的地方叫圆锥交叉，绕单个交叉一圈，实值的电子波函数会变号。`,
      math: tex`\sigma_{yx}=C\,\frac{e^2}{h},\qquad j_y=\sigma_{yx}E_x`,
      example: tex`圆锥交叉附近取 $H=x\sigma_z+y\sigma_x$。绕原点一圈，$\mathbf d$ 沿大圆转一周，立体角 $2\pi$ 的一半是 $\pi$，相位因子为 $-1$。核波函数要补上同样的负号，总波函数才单值。只算固定构型的能量则不受影响。第 1 章的和乐同理。把有向球面的切平面看成复直线，Levi-Civita 联络的场强是 $F=K\,\mathrm{vol}_g$，$\mathrm{vol}_g$ 是面积形式，转角就是所围通量。整张球面给出 $C=4\pi/2\pi=2$，等于第 7 章的欧拉示性数。`,
    },
  ],
  references: [
    ['David Tong · Gauge Theory 讲义', 'https://davidtong.org/teaching/gauge-theory/'],
    ['Xiao 等 · Berry Phase Effects on Electronic Properties', 'https://arxiv.org/abs/0907.2021'],
    [
      'Fukui 等 · Chern Numbers in Discretized Brillouin Zone',
      'https://arxiv.org/abs/cond-mat/0503172',
    ],
    [
      'Ryabinkin 与 Izmaylov · Geometric phase effects in dynamics near conical intersections',
      'https://arxiv.org/abs/1306.6387',
    ],
    [
      'Kanwar 等 · Equivariant flow-based sampling for lattice gauge theory',
      'https://arxiv.org/abs/2003.06413',
    ],
  ],
}

export const notes = {
  chern: [
    '贝里曲率与陈数',
    tex`F_{xy}=-2\,\mathrm{Im}\frac{\langle-|\partial_xH|+\rangle\langle+|\partial_yH|-\rangle}{(E_+-E_-)^2},\qquad C=\frac1{2\pi}\int F_{xy}\,\mathrm dk_x\,\mathrm dk_y`,
    '下能带的相位可以逐点乱改，绕每个小格一圈得到的相位却改不掉。把整张环面上的通量相加，总和是 2π 的整数倍。',
    '脚本用速度矩阵元算贝里曲率，全程不对本征态求导。再给 12 × 12 个格点的态乘上随机相位，用链变量重算。只要所选能带与其他能带分开，这套链变量法也可用于电子结构计算得到的布洛赫态。',
    'm 依次取 −2.5、−1.5、1.5、2.5，两种算法都得到 0、1、−1、0。绕球面八分之一的边界一圈，下、上能级的相位分别是 +0.785398 和 −0.785398，即 ±π/4。',
  ],
} satisfies Partial<Record<LabId, CodeNote>>

export const help = {
  chern: tex`热图里每个小格的颜色，表示下能带的态绕这一格走一圈多出的相位，也就是贝里通量 $F_\square$。全部相加再除以 $2\pi$，得到陈数。
$$C=\frac1{2\pi}\sum_\square F_\square$$
把 m 从 −1.5 拖向 0，通量从 $(0,0)$ 转移到 $(\pi,0)$ 和 $(0,\pi)$ 附近，总和一直是 $2\pi$。m 恰好为 0 时两条能带相碰，陈数没有定义。再往前一格，陈数变成 −1。

现在打开随机改相位，把热图切到链相位。颜色变得杂乱，陈数却没有动。绕小格走一圈时，每个格点的相位进出各出现一次，符号相反，恰好抵消。`,
} satisfies Partial<Record<LabId, string>>

export const terms: [LabId, RegExp][] = [
  [
    'chern',
    /陈数|陈类|示性类|贝里|\bberry\b|\bchern\b|杨.{0,3}米尔斯|yang.{0,3}mills|规范势|规范场|规范变换|场强|主丛|磁单极|量子霍尔|霍尔电导|拓扑绝缘体|圆锥交叉|能隙|\bqwz\b/i,
  ],
]

export const concepts: Concept[] = [
  {
    id: 'principal-bundle',
    name: '主丛',
    en: 'Principal bundle',
    ch: 11,
    part: 1,
    gist: tex`把每一点全部可选的标架收成一条纤维。同一点的两个标架相差结构群 $G$ 的唯一一个元素，局部看像底空间乘以 $G$。`,
    math: tex`\pi^{-1}(U)\cong U\times G`,
    needs: ['transition', 'lie-group'],
  },
  {
    id: 'gauge-potential',
    name: '规范势',
    en: 'Gauge potential',
    ch: 11,
    part: 2,
    gist: '取值在李代数里的 1-形式，告诉协变导数要扣掉多少标架自身的变化。它依赖标架的选择，单看一点的数值没有意义。',
    math: tex`D=\mathrm d+\mathcal A`,
    needs: ['principal-bundle', 'connection', 'lie-algebra'],
  },
  {
    id: 'gauge-transformation',
    name: '规范变换',
    en: 'Gauge transformation',
    ch: 11,
    part: 2,
    gist: tex`逐点更换标架，同时改写规范势，使协变导数的结果只跟着乘上 $g$。描述改变了，它描述的联络没有变。`,
    math: tex`\mathcal A'=g\mathcal Ag^{-1}-\mathrm dg\,g^{-1}`,
    needs: ['gauge-potential', 'maurer-cartan'],
  },
  {
    id: 'field-strength',
    name: '场强',
    en: 'Field strength',
    ch: 11,
    part: 3,
    gist: tex`联络的曲率，一个李代数值 2-形式。它量出绕无限小方格走一圈后读数的偏差，换标架时只被 $g$ 共轭。`,
    math: tex`\mathcal F=\mathrm d\mathcal A+\mathcal A\wedge\mathcal A`,
    needs: ['gauge-transformation'],
  },
  {
    id: 'yang-mills',
    name: '杨–米尔斯方程',
    en: 'Yang–Mills equation',
    ch: 11,
    part: 4,
    gist: tex`让场强平方的积分取驻值，就得到这组方程。非交换时场会与自己作用。结构群取 $U(1)$ 时，它变成麦克斯韦方程的第二行。`,
    math: tex`D_{\mathcal A}\star\mathcal F=\star\mathcal J`,
    needs: ['field-strength', 'maxwell'],
  },
  {
    id: 'chern',
    name: '陈类与陈数',
    en: 'Chern class and Chern number',
    ch: 11,
    part: 5,
    gist: '由场强构造的闭形式，它的上同调类与联络的选择无关。第一陈类在闭有向曲面上的积分是整数，叫陈数，数出复线丛的扭转。',
    math: tex`c_1=\frac{i}{2\pi}\Tr\mathcal F,\quad C=\int_\Sigma c_1`,
    needs: ['field-strength', 'de-rham'],
  },
  {
    id: 'berry',
    name: '贝里相位',
    en: 'Berry phase',
    ch: 11,
    part: 5,
    gist: '哈密顿量缓慢绕一圈回到原处，不简并能级的态多出的几何相位。两能级系统里，它的大小是有向立体角的一半。',
    math: tex`\gamma=\oint i\langle u|\mathrm du\rangle`,
    needs: ['field-strength', 'holonomy'],
  },
]
