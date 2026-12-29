import type { LabId } from '../course'
import type { CodeNote, Concept, Lesson } from './types'
const tex = String.raw

export const lesson: Lesson = {
  lead: '在球面的北极滴一滴墨水。墨粒不停地小步乱走，过一段时间就几乎铺满整个球面。每一步都是随机的，没有哪颗墨粒记得来路。如果知道每一时刻墨水的浓度分布，能不能让这团墨水倒着走，重新聚回北极？',
  parts: [
    {
      title: '在切平面里迈出随机的一步',
      body: tex`站在单位球面的点 $x$，先在切平面里抽一支高斯向量，每个方向的方差取 $h$。再沿大圆走出同样的长度，也就是用指数映射 $\exp_x$ 把这一步收回球面。重复 $t/h$ 步并让 $h\to0$，在紧致黎曼流形上，路径的分布趋于布朗运动 $X_t$。平面上它就是 $\mathrm dX=\mathrm dW$，每个坐标的方差是 $t$。下式右边的 $\tfrac12\Delta$ 叫它的生成元，给出函数平均值的变化率。全章都用这个时间约定。`,
      math: tex`X_{k+1}=\exp_{X_k}(\sqrt h\,\xi_k),\qquad\frac{\mathrm d}{\mathrm dt}\mathbb E f(X_t)=\tfrac12\,\mathbb E\,\Delta f(X_t)`,
      example: tex`设 $\theta$ 是离北极的角距。球面上 $\Delta\cos\theta=-2\cos\theta$，所以 $\mathbb E\cos\theta_t=e^{-t}$。走一步 $h=0.01$，平均值约为 $1-h+h^2/3=0.99003$，而 $e^{-0.01}=0.99005$。改用坐标写会多出一阶项。平面极坐标的半径满足 $\mathrm dr=\frac{\mathrm dt}{2r}+\mathrm dB$，$B$ 是一维布朗运动。$(\mathrm dB)^2$ 与 $\mathrm dt$ 同阶，泰勒展开的二次项留了下来，这叫伊藤修正。平面没有弯曲，这一项来自坐标。`,
    },
    {
      title: '浓度怎样被抹平',
      body: tex`再看整团墨水。用 $p_t$ 记单位面积上的密度，给每颗墨粒加上切向漂移 $b$，密度就满足福克–普朗克方程。右边是一个散度，所以总质量守恒。没有漂移时它是热方程。若流形紧致、连通、无边界，$p_t$ 趋于均匀分布，均方根偏差至少按 $e^{-\lambda_1t/2}$ 缩小，$\lambda_1$ 是 $-\Delta$ 的第一个非零特征值。`,
      math: tex`\partial_tp_t=\tfrac12\Delta p_t-\operatorname{div}(p_tb)=\operatorname{div}\left(\tfrac12\nabla p_t-p_tb\right)`,
      example: tex`单位球面上 $-\Delta$ 的特征值是 $\ell(\ell+1)$，$\lambda_1=2$，偏差按 $e^{-t}$ 缩小。从北极出发、没有漂移时，密度就是热核 $p_t(\theta)=\sum_\ell\frac{2\ell+1}{4\pi}e^{-\ell(\ell+1)t/2}P_\ell(\cos\theta)$，$P_\ell$ 是勒让德多项式。$t=2$ 时北极的密度是 $0.113$，南极是 $0.048$，均匀密度是 $1/4\pi\approx0.080$。看上去已经散开，其实还没有抹平。`,
    },
    {
      title: '得分指向更浓的地方',
      body: tex`得分是对数密度的梯度 $\nabla\log p_t$，这里对位置求导。第 14 章的得分 $\partial_i\ln p$ 对参数求导，是另一个量。这里的得分是切向量场，指向密度相对增长最快的方向。密度写成 $q/Z$ 时，常数 $Z$ 求梯度后消失，不必算出来。平面上 $X_t=X_0+\sqrt t\,\varepsilon$，得分等于 $(\mathbb E[X_0\mid X_t=x]-x)/t$，也就是从当前位置指向平均起点。流形上要用热核 $p_t(x\mid x_0)$，先求单个起点的得分，再按后验概率平均。`,
      math: tex`\nabla\log p_t(x)=\mathbb E\left[\nabla_x\log p_t(x\mid X_0)\,\middle|\,X_t=x\right],\qquad\nabla_x\log p_t(x\mid x_0)\approx\frac{\log_xx_0}{t}`,
      example: tex`第二式常称 Varadhan 近似，$\log_x$ 是指数映射的逆。它要求 $t$ 很小，$x_0$ 还要避开 $x$ 的割迹，也就是最短路开始失效的位置，球面上只有对跖点。在离北极 $60^\circ$ 处，$t=0.1$ 时精确得分沿 $\theta$ 方向的分量是 $-10.28$，近似给出 $-\theta/t=-10.47$。到 $t=2$，精确值是 $-0.306$，近似却是 $-0.524$。`,
    },
    {
      title: '带着得分倒着走',
      body: tex`令 $Y_s=X_{T-s}$，时间倒过来，热方程右边变成 $-\tfrac12\Delta p$。恒等式 $-\tfrac12\Delta p=\tfrac12\Delta p-\operatorname{div}(p\nabla\log p)$ 把它改写成带漂移的扩散，漂移正是得分。这就是逆时扩散。若不加噪声、得分只取一半，就得到概率流。从 $p_T$ 出发时，两者在每个时刻的分布都与前向过程相同。回来的是整团分布，单颗墨粒并不沿原路返回。`,
      math: tex`\mathrm dY=\left[-b+\nabla\log p_{T-s}(Y)\right]\mathrm ds+\mathrm dW,\qquad\frac{\mathrm dx}{\mathrm dt}=b-\tfrac12\nabla\log p_t(x)`,
      example: tex`实验取 $T=2$、$b=0$，得分由热核直接算出。从 $p_2$ 抽样往回走，到 $t=0.02$ 时，离北极的平均角距应为 $10.1^\circ$。关掉得分，粒子只会继续散开。得分的典型长度约为 $1/\sqrt t$，$t\to0$ 时发散，所以要停在某个 $t>0$，步长也随 $t$ 缩小。把源点换成两处，比例取 2 比 1，约三分之二的粒子会回到第一处。`,
      lab: 'diffusion',
    },
    {
      title: '从地震位置到蛋白质骨架',
      body: tex`真实数据只有样本，$p_t$ 是未知的。去噪得分匹配先给数据点加噪，再让网络 $s_w$ 拟合单个起点的得分。这个均方损失的最小值点是第 3 节的条件期望，恰好等于 $\nabla\log p_t$。黎曼得分生成模型在球面上拟合过火山、地震、洪水和野火的位置。扭转扩散在环面上生成小分子的扭转角。FrameDiff 给蛋白质每个残基的位置和朝向加噪再去噪。`,
      math: tex`L(w)=\mathbb E\left\lVert s_w(X_t,t)-\nabla\log p_t(X_t\mid X_0)\right\rVert^2`,
      example: tex`换一个流形，只需换热核。圆上 $\mathbb E\cos\varphi_t=e^{-t/2}$，衰减率是球面的一半。三维旋转群按转角量距离时，展开式的衰减因子仍是 $e^{-\ell(\ell+1)t/2}$。本章实验用精确得分，真实模型还有三处近似：得分由网络拟合，终点停在 $t>0$，起点用简单分布代替 $p_T$。几何结构保证样本留在流形上，不保证原子互不相撞，也不保证蛋白质能折叠。`,
    },
    {
      title: '同一团墨水的三种读法',
      body: tex`没有漂移时，概率流的速度是 $v=-\tfrac12\nabla\log p$，它满足第 4 章流匹配用到的连续性方程。流匹配直接拟合速度，条件路径可以自己选，扩散模型的路径由热核决定。第 13 章按特征值拆开热核，高频成分先消失。那里取 $\partial_tu=\Delta u$，时间乘 2 才对上本章。第 14 章把热方程看成负熵 $\int p\log p$ 的 Wasserstein 梯度流，密度沿它下降最快的方向变化。`,
      math: tex`\partial_tp+\operatorname{div}(pv)=0,\qquad\frac{\mathrm d}{\mathrm dt}\int p\log p\,\mathrm dA=-\tfrac12\int p\,\lVert\nabla\log p\rVert^2\,\mathrm dA`,
      example: tex`在直线上核对。中心在原点、方差为 $t$ 的高斯满足 $\nabla\log p=-x/t$，所以 $v=x/(2t)$，每个点按 $\sqrt t$ 的比例外移。从 $t=1$ 到 $t=4$，位置变成 2 倍，方差变成 4 倍，与布朗运动一致。再看负熵，$\int p\log p\,\mathrm dx=-\tfrac12\log(2\pi et)$，导数是 $-1/(2t)$，右边是 $-\tfrac12\cdot\tfrac1t$，两者相等。布朗粒子的路径处处抖动，概率流的路径光滑，每个时刻的分布却相同。`,
    },
  ],
  references: [
    [
      'Lee 与 Chirikjian · Geometric Interpretation of Brownian Motion on Riemannian Manifolds',
      'https://arxiv.org/abs/2510.19991',
    ],
    [
      'Song 等 · Score-Based Generative Modeling through Stochastic Differential Equations',
      'https://arxiv.org/abs/2011.13456',
    ],
    ['De Bortoli 等 · Riemannian Score-Based Generative Modelling', 'https://arxiv.org/abs/2202.02763'],
    [
      'Jing 等 · Torsional Diffusion for Molecular Conformer Generation',
      'https://arxiv.org/abs/2206.01729',
    ],
    [
      'Yim 等 · SE(3) diffusion model with application to protein backbone generation',
      'https://arxiv.org/abs/2302.02277',
    ],
  ],
}

export const notes = {
  diffusion: [
    '热方程与逆时扩散',
    tex`\partial_sq=\tfrac12\Delta q-\operatorname{div}\left(q\,\nabla\log p_{T-s}\right)`,
    '前向的热方程把浓度抹平。倒着走时加上得分这支漂移，被抹平的分布就能一步步恢复。',
    '把球面切成 400 条等面积的纬度带，隐式求解前向方程并存下每个时刻的密度。相邻两带的密度比给出得分，再反向求解。这里不用随机数，可以独立核对实验里的粒子。',
    't = 2 时平均 cos θ 为 0.135，两极密度为 0.113 与 0.048。逆向改从均匀分布出发，总变差误差由 0.101 降到 0.0005。去掉得分则为 0.935。',
  ],
} satisfies Partial<Record<LabId, CodeNote>>

export const help = {
  diffusion: tex`前向时，每个粒子在切平面里抽一支高斯向量，再沿大圆走过去。整团粒子的密度满足热方程，从北极出发时，平均 $\cos\theta$ 等于 $e^{-t}$。直方图与绿线的差距来自有限的粒子数，粒子数变成 4 倍，差距大约减半。

逆向时，每一步先沿得分移动，再加噪声。
$$\mathrm dY=\nabla\log p_{T-s}(Y)\,\mathrm ds+\mathrm dW$$
得分由前向过程的密度算出，里面已经含有源点的位置，粒子因此能聚回去。关掉得分，它们只会继续散开。

接下来把逆向的起点换成均匀分布，分别用逆时 SDE 和概率流走到终点，比较 KS 距离。前者不断混入新噪声，起点的偏差被冲淡。后者是确定的映射，偏差一直带到终点。`,
} satisfies Partial<Record<LabId, string>>

export const terms: [LabId, RegExp][] = [
  [
    'diffusion',
    /布朗|随机游走|随机微分|福克|扩散|得分|去噪|逆时|概率流|墨水|brownian|fokker|score[- ](function|based|matching)|denois|diffusion/i,
  ],
]

export const concepts: Concept[] = [
  {
    id: 'brownian',
    name: '流形上的布朗运动',
    en: 'Brownian motion on a manifold',
    ch: 15,
    part: 1,
    gist: tex`在切平面里取高斯小步，用指数映射收回流形，步长趋于零得到的随机过程。它的生成元是 $\tfrac12\Delta$，短时间内每个切方向的方差约为 $t$。`,
    math: tex`\frac{\mathrm d}{\mathrm dt}\mathbb E f(X_t)=\tfrac12\,\mathbb E\,\Delta f(X_t)`,
    needs: ['geodesic', 'laplace-beltrami'],
  },
  {
    id: 'fokker-planck',
    name: '福克–普朗克方程',
    en: 'Fokker–Planck equation',
    ch: 15,
    part: 2,
    gist: '描述一团随机粒子的密度怎样演化。漂移搬运密度，扩散抹平密度，总质量守恒。没有漂移时它就是热方程，解由热核给出。',
    math: tex`\partial_tp=\tfrac12\Delta p-\operatorname{div}(pb)`,
    needs: ['brownian', 'heat-kernel'],
  },
  {
    id: 'score',
    name: '得分函数',
    en: 'Score function',
    ch: 15,
    part: 3,
    gist: '对数密度的梯度，是流形上的切向量场，指向密度相对增长最快的方向。算它不需要归一化常数，可以用加噪的样本来拟合。',
    math: tex`\nabla\log p_t`,
    needs: ['fokker-planck', 'musical'],
  },
  {
    id: 'reverse-sde',
    name: '逆时扩散',
    en: 'Reverse-time diffusion',
    ch: 15,
    part: 4,
    gist: '给反向的随机过程加上得分作漂移，每个时刻的分布就与前向过程一致。复原的是分布，单个粒子不沿原路返回。',
    math: tex`\mathrm dY=[-b+\nabla\log p_{T-s}]\,\mathrm ds+\mathrm dW`,
    needs: ['score'],
  },
  {
    id: 'riemannian-diffusion',
    name: '黎曼扩散模型',
    en: 'Riemannian diffusion model',
    ch: 15,
    part: 5,
    gist: '在数据所在的流形上加噪，用网络拟合得分，再沿逆时扩散生成样本。球面、环面和旋转群上都有实际应用。',
    math: tex`s_w(x,t)\approx\nabla\log p_t(x)`,
    needs: ['reverse-sde', 'lie-group'],
  },
]
