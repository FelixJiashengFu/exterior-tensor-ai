import type { Question } from '../questions'

export const quiz: Question[] = [
  {
    ask: 'U(1) 情形取 D = d − iA。原来 A = 0，把 ψ 换成 exp(ix²)ψ 后，新的 A 是什么？',
    review: ['复习规范变换的推导', '#ch11?part=2'],
    choices: ['2x dx', '−2x dx', '仍为 0，因为只改了相位'],
    answer: 0,
    reason:
      'A 要加上 dχ，这里 χ = x²，得到 2x dx。这样 −iA 恰好抵消普通导数多出的 2ix dx。场强 dA 仍然为零。',
  },
  {
    ask: '矩阵群情形取 D = d + A。若 A = a dx + b dy，a 与 b 是不交换的常值矩阵，场强是什么？',
    review: ['回看常值势的例子', '#ch11?part=3'],
    choices: ['0，因为势是常值', '(ab + ba) dx ∧ dy', '(ab − ba) dx ∧ dy'],
    answer: 2,
    reason:
      'dA = 0，但 A ∧ A = ab dx ∧ dy + ba dy ∧ dx。交换 dx 与 dy 带来负号，所以留下交换子 ab − ba。',
  },
  {
    ask: '把参数面分成网格，算出每个格点的下能级态。相邻两态内积的相位叫链相位，绕小格一圈相加得到这一格的通量。现在给每个格点的态各乘一个随机相位，哪一项会明显改变？',
    review: ['打乱相位再比较', '#lab/chern?m=-1.5&n=24&view=link&phase=1'],
    choices: ['每个小格的通量', '相邻格点之间的链相位', '全部通量之和'],
    answer: 1,
    reason:
      '链相位含有两个端点的相位差，端点一改它就变。绕小格一圈时，每个格点的相位进出各一次并抵消，通量及其总和都不变。',
  },
  {
    ask: '晶格模型 H = sin kx σx + sin ky σy + (m + cos kx + cos ky) σz 在 m = 2 时，两条能带在 (π, π) 相碰。这时应怎样报告陈数？',
    review: ['查看能隙关闭的状态', '#lab/chern?m=2&n=24'],
    choices: ['没有定义', '取两侧的平均值 −1/2', '与 m 略小于 2 时相同，是 −1'],
    answer: 0,
    reason:
      '相碰处选不出唯一的下能带态，周围四个小格的通量没有定义。两侧的陈数分别是 −1 和 0，跳变只能发生在能隙关闭时。',
  },
  {
    ask: '两能级系统 H = d·σ，d 的方向沿极角 60° 的纬圈走一圈，从 +z 俯视为逆时针。下能级的贝里相位是多少？',
    review: ['复习立体角的一半', '#ch11?part=5'],
    choices: ['π', 'π/2', '−π/2'],
    answer: 1,
    reason:
      '球冠的立体角是 2π(1 − cos 60°) = π，取一半得到 π/2。按本章约定，下能级取正号，上能级才是 −π/2。',
  },
]
