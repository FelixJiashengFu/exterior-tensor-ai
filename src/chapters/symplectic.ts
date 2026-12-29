import type { LabId } from '../course'
import type { CodeNote, Concept, Lesson } from './types'
const tex = String.raw

export const lesson: Lesson = {
  lead: '拉开单摆再松手，让电脑按固定的步长一步步推算。没有摩擦，也没有人推它，屏幕上的摆却越荡越高，最后翻过了最高点。运动方程没有写错，步长也不算大，多出来的能量是从哪里来的？',
  parts: [
    {
      title: '相空间自带一把面积尺',
      body: tex`单摆此刻的状态由角度 $q$ 和动量 $p$ 决定，全部状态组成相空间。动量接收一个速度、返回一个数，是第 1 章说的余切向量，所以相空间就是余切丛 $T^*Q$。它自带一个 1-形式 $\theta=p\,\mathrm dq$。求外微分再取负号，得到辛形式 $\omega$。它闭且非退化，也就是只有零向量与所有向量配对都得零。`,
      math: tex`\omega=-\mathrm d\theta=\sum_{i=1}^n\mathrm dq^i\wedge\mathrm dp_i,\qquad\mathrm d\omega=0`,
      example: tex`能量单位不变，把长度从米换成厘米，$q$ 的数值乘 100，与它配对的 $p$ 除以 100，$\mathrm dq\wedge\mathrm dp$ 不变。非退化还限制了维数。反对称矩阵满足 $\det A=\det(-A)=(-1)^m\det A$，所以 $m$ 为奇数时行列式是零。三维空间里的 $\mathrm dx\wedge\mathrm dy$ 是闭的，却测不到 $z$ 方向，不是辛形式。`,
    },
    {
      title: '能量怎样决定运动方向',
      body: tex`取一个能量函数 $H(q,p)$。$\omega$ 非退化，所以恰好有一个向量场 $X_H$ 满足下式，它叫哈密顿向量场。把 $X_H$ 放进 $\omega$ 的第一个位置，得到 $\dot q\,\mathrm dp-\dot p\,\mathrm dq$。再与 $\mathrm dH=\partial_qH\,\mathrm dq+\partial_pH\,\mathrm dp$ 逐项比较，就读出右边两条哈密顿方程。`,
      math: tex`\iota_{X_H}\omega=\mathrm dH\iff\dot q^i=\frac{\partial H}{\partial p_i},\quad\dot p_i=-\frac{\partial H}{\partial q^i}`,
      example: tex`单摆取无量纲单位，$H=p^2/2-\cos q$，于是 $\dot q=p$，$\dot p=-\sin q$。在 $(q,p)=(\pi/2,1)$，$\mathrm dH$ 的系数是 $(1,1)$，$X_H=(1,-1)$，配对得 $1-1=0$。只要 $H$ 不显含时间，总有 $\mathrm dH(X_H)=\omega(X_H,X_H)=0$，精确解就沿能量等高线走。`,
    },
    {
      title: '一小团状态流过以后',
      body: tex`取一小团相近的初始状态，让每一点都按哈密顿方程走时间 $t$，这个映射记作 $\Phi_t$。团的形状会变，面积不变。理由是第 3 章的嘉当公式。下式两项分别因为 $\mathrm d^2=0$ 和 $\mathrm d\omega=0$ 消失，所以 $\Phi_t^*\omega=\omega$。有 $n$ 个自由度时，$\omega^n$ 也不变，相空间体积因此守恒。这是刘维尔定理。`,
      math: tex`\mathcal L_{X_H}\omega=\mathrm d(\iota_{X_H}\omega)+\iota_{X_H}\mathrm d\omega=\mathrm d(\mathrm dH)+0=0`,
      example: tex`加上阻尼，$\dot p=-\sin q-\gamma p$，散度变成 $-\gamma$，面积按 $e^{-\gamma t}$ 收缩。取 $\gamma=0.1$、$t=10$，只剩约 36.8%。自由度不少于 2 时，保 $\omega$ 比保体积更严格。格罗莫夫不可压缩定理说，半径为 $r$ 的球不能用辛映射放进 $(q^1,p_1)$ 平面上半径小于 $r$ 的圆盘所撑起的无限长圆柱。`,
    },
    {
      title: '让每一步都守住面积',
      body: tex`设 $H=p^2/2m+V(q)$，步长为 $h$。显式欧拉用旧值同时更新 $q$ 和 $p$，一步的雅可比行列式是 $1+h^2V''(q)/m$。在势能谷底附近 $V''>0$，面积每步都放大。辛欧拉先更新 $p$，再用新的 $p$ 更新 $q$，行列式恰好是 1。蛙跳法把 $p$ 的更新拆成前后两半，行列式也是 1，精度升到二阶，把动量反号还能原路走回。`,
      math: tex`p_{1/2}=p-\tfrac h2V'(q),\quad q'=q+\tfrac hm\,p_{1/2},\quad p'=p_{1/2}-\tfrac h2V'(q')`,
      example: tex`取 $m=1$、$V=q^2/2$、$h=0.1$，显式欧拉每步都把能量乘以 $1+h^2$，100 步后约为 2.7 倍。能量就这样多了出来。蛙跳法近似守恒修正哈密顿量 $\tilde H=H+O(h^2)$。若 $H$ 解析、$h$ 足够小、轨迹留在有界区域，能量误差在指数长的时间里保持 $O(h^2)$，但 $H$ 并不精确守恒。单摆从 $60^\circ$ 松手，到 $t=60$ 误差不超过 0.0012。`,
      lab: 'symplectic',
    },
    {
      title: '对称性留下的守恒量',
      body: tex`泊松括号 $\{f,g\}=\omega(X_f,X_g)$ 是 $f$ 沿 $X_g$ 的变化率。按这个约定，$\{q,p\}=1$，不显含时间的量满足 $\dot f=\{f,H\}$。括号反对称，所以 $\{G,H\}=0$ 可以从两边读。沿 $G$ 生成的流移动，$H$ 不变。沿真实运动，$G$ 不变。对称性与守恒量由此对应，这是诺特定理的哈密顿形式。`,
      math: tex`\{f,g\}=\sum_i\left(\frac{\partial f}{\partial q^i}\frac{\partial g}{\partial p_i}-\frac{\partial f}{\partial p_i}\frac{\partial g}{\partial q^i}\right)`,
      example: tex`取 $G=p_x$，$X_G$ 让 $x$ 匀速增加，它生成平移。取 $G=xp_y-yp_x$，$X_G$ 的位置分量是 $(-y,x)$，它生成绕原点的旋转。粒子的势能若只依赖到原点的距离，角动量就守恒。反例是单摆，重力让角度平移不再是对称性，$\{p,H\}=-\sin q$，动量随时间变化。`,
    },
    {
      title: '从分子模拟到哈密顿神经网络',
      body: tex`分子动力学常用的速度 Verlet 法就是本章第 4 节的三步蛙跳。C–H 伸缩约为 3000 cm⁻¹，周期约 11 fs，简谐稳定条件 $h\omega_{\max}<2$ 给出 3.5 fs，不约束这类键时常取 0.5 到 1 fs。哈密顿蒙特卡洛也常用蛙跳。映射保体积又可逆，接受概率只需比较 $H$，不必补雅可比行列式。若能量函数未知，还可以从数据里学。`,
      math: tex`L(w)=\left\lVert\frac{\partial H_w}{\partial p}-\dot q\right\rVert^2+\left\lVert\frac{\partial H_w}{\partial q}+\dot p\right\rVert^2`,
      example: tex`哈密顿神经网络只学一个标量 $H_w$，用上式让它的偏导对上观测到的速度。所得的场散度自动为零，因为 $\partial_q\partial_pH_w=\partial_p\partial_qH_w$。第 4 章用类似的办法构造没有净流入的边流。精确积分时守恒的是 $H_w$，它与真实能量仍有差距。原论文用误差容限 $10^{-9}$ 的龙格–库塔法积分，步长放大或时间拉长时，仍要选合适的积分器。有摩擦的系统不符合这个假设。`,
    },
  ],
  references: [
    [
      'Cannas da Silva · Lectures on Symplectic Geometry',
      'https://people.math.ethz.ch/~acannas/Papers/lsg.pdf',
    ],
    ['David Tong · Classical Dynamics', 'https://davidtong.org/teaching/classical-dynamics/'],
    [
      'Bou-Rabee 与 Sanz-Serna · Geometric integrators and the Hamiltonian Monte Carlo method',
      'https://arxiv.org/abs/1711.05337',
    ],
    ['Greydanus 等 · Hamiltonian Neural Networks', 'https://arxiv.org/abs/1906.01563'],
    [
      'GROMACS · 参考手册，Molecular Dynamics',
      'https://manual.gromacs.org/current/reference-manual/algorithms/molecular-dynamics.html',
    ],
  ],
}

export const notes = {
  symplectic: [
    '辛积分与相面积',
    tex`p'=p-h\sin q,\quad q'=q+hp',\qquad\det\frac{\partial(q',p')}{\partial(q,p)}=1`,
    '先用旧角度更新动量，再用新动量更新角度。每次只沿一个坐标方向错动，这样的剪切不改变面积。',
    '把正弦换成分子间的力，就是分子动力学的主循环。换用新的势能时，先用差分检查一步行列式，再看能量误差会不会单向增长。',
    '从 60° 松手，周期为 6.743001。走到 t = 60，步长 0.1 时最大能量误差依次为 3.146034（显式欧拉）、0.024456（辛欧拉）、0.001146（蛙跳）。步长减半，蛙跳降到 0.000286。',
  ],
} satisfies Partial<Record<LabId, CodeNote>>

export const help = {
  symplectic: tex`四种方法从同一个角度静止松手，步长也相同。把走一步的映射记作 $\Psi_h$。显式欧拉每走一步，附近的相面积就乘以它的行列式。
$$\det D\Psi_h=1+h^2\cos q$$
摆动时它的能量一路上升，越过分界线 $H=1$ 以后，摆就翻过最高点转起圈来。辛欧拉和蛙跳的行列式恰好是 1，能量误差来回变化，却不持续增长。RK4 在小步长下更准，误差则朝一个方向累积。

松手角度保持 60°，选蛙跳法，把步长从 0.2 减到 0.1，最大能量误差会从约 0.0046 降到 0.0011。再看空心点与实心点的间隔。那是相位误差，能量守得好也不能消除它。`,
} satisfies Partial<Record<LabId, string>>

export const terms: [LabId, RegExp][] = [
  [
    'symplectic',
    /辛(几何|形式|结构|积分|欧拉|映射|梯度)|相空间|相面积|哈密顿|单摆|蛙跳|泊松括号|刘维尔|诺特|symplectic|hamiltonian|leapfrog|verlet|liouville|noether|poisson bracket/i,
  ],
]

export const concepts: Concept[] = [
  {
    id: 'symplectic-form',
    name: '辛形式',
    en: 'Symplectic form',
    ch: 12,
    part: 1,
    gist: '闭且非退化的 2-形式，在相空间里量有向面积。非退化要求维数是偶数。余切丛上有一个天生的辛形式。',
    math: tex`\omega=\sum_i\mathrm dq^i\wedge\mathrm dp_i`,
    needs: ['cotangent', 'closed-exact'],
  },
  {
    id: 'hamiltonian-field',
    name: '哈密顿向量场',
    en: 'Hamiltonian vector field',
    ch: 12,
    part: 2,
    gist: '辛形式把能量的微分 $\\mathrm dH$ 变成唯一的向量场，它的流就是哈密顿方程的解。$H$ 不显含时间时，沿流守恒。',
    math: tex`\iota_{X_H}\omega=\mathrm dH`,
    needs: ['symplectic-form', 'vector-field', 'interior-product'],
  },
  {
    id: 'liouville',
    name: '刘维尔定理',
    en: 'Liouville’s theorem',
    ch: 12,
    part: 3,
    gist: '哈密顿流保持辛形式，因此保持相空间体积。一团初始状态可以被拉长、弯折，占据的体积不变。',
    math: tex`\mathcal L_{X_H}\omega=0`,
    needs: ['hamiltonian-field', 'lie-derivative'],
  },
  {
    id: 'symplectic-integrator',
    name: '辛积分器',
    en: 'Symplectic integrator',
    ch: 12,
    part: 4,
    gist: '每一步的映射 $\\Psi_h$ 都精确保持辛形式的数值方法，例如辛欧拉和蛙跳法。它近似守恒一个修正哈密顿量，步长足够小时能量误差长期有界。',
    math: tex`\Psi_h^*\,\omega=\omega`,
    needs: ['liouville'],
  },
  {
    id: 'poisson-bracket',
    name: '泊松括号',
    en: 'Poisson bracket',
    ch: 12,
    part: 5,
    gist: '两个相空间函数的反对称运算，给出前一个函数沿后一个函数的哈密顿流的变化率。它还满足 $\\{f,\\{g,h\\}\\}+\\{g,\\{h,f\\}\\}+\\{h,\\{f,g\\}\\}=0$，叫作雅可比恒等式。',
    math: tex`\{f,g\}=\omega(X_f,X_g)`,
    needs: ['hamiltonian-field', 'lie-bracket'],
  },
  {
    id: 'noether',
    name: '诺特定理',
    en: 'Noether’s theorem',
    ch: 12,
    part: 5,
    gist: '若 $G$ 生成的流保持能量函数 $H$ 不变，$G$ 就沿真实运动守恒。平移对应动量，旋转对应角动量。',
    math: tex`\{G,H\}=0\iff\dot G=0`,
    needs: ['poisson-bracket'],
  },
  {
    id: 'hamiltonian-learning',
    name: '哈密顿神经网络',
    en: 'Hamiltonian neural network',
    ch: 12,
    part: 6,
    gist: '用网络拟合标量 $H_w$，再由它的偏导给出速度场。精确积分时 $H_w$ 守恒，它不一定等于真实能量。',
    math: tex`(\dot q,\dot p)=(\partial_pH_w,-\partial_qH_w)`,
    needs: ['symplectic-integrator'],
  },
]
