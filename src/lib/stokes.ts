export interface Field {
  formula: string
  derivative: string
  value: (x: number, y: number) => [number, number]
  curl: (x: number, y: number) => number
  note: string
}
export const fields = {
  vortex: {
    formula: 'ω = (−y + 0.15x²) dx + (x + 0.15y²) dy',
    derivative: 'dω = 2 dx ∧ dy',
    value: (x, y) => [-y + 0.15 * x * x, x + 0.15 * y * y],
    curl: () => 2,
    note: '每个小格子的环流等于面积的两倍。细分越密，单个格子的环流越小，但它们的和保持不变。',
  },
  wave: {
    formula: 'ω = sin(1.3y) dx + cos(1.3x) dy',
    derivative: 'dω = −1.3 [sin(1.3x) + cos(1.3y)] dx ∧ dy',
    value: (x, y) => [Math.sin(1.3 * y), Math.cos(1.3 * x)],
    curl: (x, y) => -1.3 * (Math.sin(1.3 * x) + Math.cos(1.3 * y)),
    note: '网格内既有正环流也有负环流，颜色的深浅表示每个格子的平均旋度大小。反转区域定向时，所有带符号的积分一起变号。',
  },
  exact: {
    formula: 'ω = d(0.45x²y)',
    derivative: 'dω = 0',
    value: (x, y) => [0.9 * x * y, 0.45 * x * x],
    curl: () => 0,
    note: '这是一个函数的全微分。沿任何闭合边界走一圈都会回到相同的函数值，环流为零。',
  },
  hole: {
    formula: 'ω = (−y dx + x dy) / (x² + y²)',
    derivative: 'dω = 0（原点除外）',
    value: (x, y) => [-y / (x * x + y * y), x / (x * x + y * y)],
    curl: () => 0,
    note: '中心格被挖去，奇点不在积分区域里。按正定向走，外圈给出 +2π，内圈给出 −2π，二者相加为零。只沿外圈走得到的非零积分说明该闭形式不恰当。',
  },
} satisfies Record<string, Field>

// Composite 4-point Gauss–Legendre quadrature. Segment and area computations are independent.
const nodes = [-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526]
const weights = [0.3478548451374539, 0.6521451548625461, 0.6521451548625461, 0.3478548451374539]
function integrate(f: (a: number) => number, start: number, end: number, n: number) {
  const step = (end - start) / (2 * n)
  let result = 0
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      result += weights[j] * step * f(start + (i * 2 + 1 + nodes[j]) * step)
    }
  return result
}

export function stokes(field: keyof typeof fields, n: number, half: number, reverse = false) {
  const spec = fields[field],
    sign = reverse ? -1 : 1,
    hole = field === 'hole'
  if (n < 1 || !Number.isInteger(n) || half <= 0 || (hole && (n < 3 || n % 2 === 0)))
    throw new Error('请为带孔区域选择至少 3 × 3 的奇数网格')
  const edge = (r: number) =>
    sign *
    integrate(
      (t) => {
        const [a] = spec.value(t, -r),
          [, b] = spec.value(r, t),
          [c] = spec.value(t, r),
          [, d] = spec.value(-r, t)
        return a + b - c - d
      },
      -r,
      r,
      24,
    )
  const outer = edge(half),
    inner = hole ? -edge(half / n) : 0
  const step = (2 * half) / n,
    mid = (n - 1) / 2
  const missing = (i: number, j: number) =>
    i < 0 || j < 0 || i >= n || j >= n || (hole && i === mid && j === mid)
  const cells = []
  let flux = 0
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      if (missing(i, j)) continue
      const x = -half + i * step,
        y = -half + j * step
      const area = sign * integrate((a) => integrate((b) => spec.curl(a, b), y, y + step, 4), x, x + step, 4)
      const boundary = [missing(i, j - 1), missing(i + 1, j), missing(i, j + 1), missing(i - 1, j)]
      cells.push({ i, j, x, y, area, boundary })
      flux += area
    }
  return { cells, flux, outer, inner, total: outer + inner, step, error: Math.abs(flux - outer - inner) }
}
