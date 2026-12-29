import test from 'node:test'
import assert from 'node:assert/strict'
import {
  angleCdf,
  around,
  clock,
  cutoff,
  exp,
  frames,
  heat,
  horizon,
  ksDistance,
  meanAngle,
  meanCos,
  nearFirst,
  scoreField,
  shortTime,
  simulate,
} from '../src/lib/diffusion.ts'

const pi = Math.PI
const one = [{ at: [0, 0, 1], weight: 1 }]
const count = 2000
const two = [
  { at: [0, 0, 1], weight: 2 / 3 },
  { at: [Math.sqrt(3) / 2, 0, -0.5], weight: 1 / 3 },
]
const near = (a, b, tol, text) => assert.ok(Math.abs(a - b) <= tol, `${text ?? ''} ${a} vs ${b}`)
const legendre = (l, u) => {
  let a = 1,
    b = u
  for (let k = 1; k < l; k++) [a, b] = [b, ((2 * k + 1) * u * b - k * a) / (k + 1)]
  return l ? b : 1
}
/** Integrate over the sphere in θ with Simpson's rule. */
const integrate = (f, n = 2000) => {
  let sum = 0
  for (let i = 0; i <= n; i++) {
    const angle = (pi * i) / n
    sum += (i % n ? (i % 2 ? 4 : 2) : 1) * f(Math.cos(angle)) * Math.sin(angle)
  }
  return (2 * pi * pi * sum) / (3 * n)
}
const run = (options) =>
  simulate({ sources: one, reverse: false, drive: 'sde', start: 'kernel', count, ...options })
const column = (cloud, axis = [0, 0, 1]) =>
  Array.from({ length: cloud.length / 3 }, (_, i) =>
    axis.reduce((s, a, j) => s + a * cloud[3 * i + j], 0),
  )
/** Sample mean and its standard error. */
const summary = (values) => {
  const n = values.length,
    mean = values.reduce((a, b) => a + b, 0) / n
  return [mean, Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) / n)]
}
const within = (values, target, text, sigmas = 4) => {
  const [mean, error] = summary(values)
  assert.ok(Math.abs(mean - target) < sigmas * error, `${text}: ${mean} ± ${error}, expected ${target}`)
}

test('The heat kernel has unit mass, the right moments and solves p_t = ½Δp', () => {
  for (const t of [0.02, 0.1, 0.299, 0.3, 0.8, 2]) {
    const p = heat(t)
    near(integrate((u) => p(u)[0]), 1, 1e-9, 'mass')
    for (const l of [1, 2, 5])
      near(integrate((u) => p(u)[0] * legendre(l, u)), Math.exp((-l * (l + 1) * t) / 2), 1e-9, 'moment ' + l)
    const dt = 1e-4 * t,
      du = 1e-4
    const later = heat(t + dt),
      earlier = heat(t - dt)
    if (t === 0.299 || t === 0.3) continue
    for (const u of [-0.6, 0, 0.5, 0.9]) {
      const rate = (later(u)[0] - earlier(u)[0]) / (2 * dt)
      const flux = (v) => (1 - v * v) * p(v)[1]
      near(rate, (flux(u + du) - flux(u - du)) / (4 * du), 1e-5 * Math.abs(rate) + 1e-7, 'residual')
    }
  }
})

test('The integral form agrees with the Legendre series and with the short-time expansion', () => {
  for (const t of [0.05, 0.15, 0.29]) {
    const p = heat(t),
      top = p(1)[0]
    for (let i = 0; i <= 40; i++) {
      const u = Math.cos((pi * i) / 40)
      let series = 0
      for (let l = 0; l < 70; l++)
        series += ((2 * l + 1) / (4 * pi)) * Math.exp((-l * (l + 1) * t) / 2) * legendre(l, u)
      near(p(u)[0], series, 1e-12 * top, 'series')
    }
  }
  const gaps = [0.08, 0.04, 0.02].map((t) => heat(t)(Math.cos(1))[0] / shortTime(1, t) - 1)
  for (let i = 0; i < 2; i++) near(gaps[i] / gaps[i + 1], 2, 0.02, 'the correction is linear in t')
})

test('The score is tangent and equals the numerical gradient of log p, for one source and a mixture', () => {
  for (const sources of [one, two])
    for (const t of [0.05, 0.2, 0.5, 2]) {
      const score = scoreField(t, sources),
        kernel = heat(t)
      const along = (at, x) => at[0] * x[0] + at[1] * x[1] + at[2] * x[2]
      const logp = (x) =>
        Math.log(sources.reduce((s, { at, weight }) => s + weight * kernel(along(at, x))[0], 0))
      for (const [u, phi] of [
        [0.9, 0.3],
        [0.2, 2],
        [-0.7, 4],
      ]) {
        const x = around([0, 0, 1], u, phi),
          s = score(x)
        const size = Math.hypot(...s)
        near(s[0] * x[0] + s[1] * x[1] + s[2] * x[2], 0, 1e-12 * (1 + size), 'tangent')
        for (const turn of [0, 1.1]) {
          const e = around(x, 0, turn),
            h = 1e-5
          const slope = (logp(exp(x, e.map((v) => v * h))) - logp(exp(x, e.map((v) => -v * h)))) / (2 * h)
          near(s[0] * e[0] + s[1] * e[1] + s[2] * e[2], slope, 1e-5 * (1 + size), 'gradient')
        }
      }
    }
  // Varadhan: t ∇ log p tends to the logarithm map, here an arrow of length θ towards the source.
  const x = around([0, 0, 1], Math.cos(1), 0)
  const errors = [0.08, 0.04, 0.02].map((t) => Math.abs(t * Math.hypot(...scoreField(t, one)(x)) - 1))
  assert.ok(errors[0] < 0.02 && errors[1] < 0.55 * errors[0] && errors[2] < 0.55 * errors[1])
})

test('A tangent Gaussian step lowers the mean cosine by 1 − h + h²/3, to first order like e^{−h}', () => {
  for (const h of [0.01, 0.1]) {
    let mean = 0
    const n = 2e5,
      top = 40
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) * top) / n
      mean += (Math.cos(Math.sqrt(2 * h * s)) * Math.exp(-s) * top) / n
    }
    near(mean, 1 - h + h ** 2 / 3, 0.1 * h ** 3, 'step')
  }
  near(1 - 0.01 + 0.0001 / 3, Math.exp(-0.01), 2e-5)
})

test('The geodesic random walk stays on the sphere and follows the heat kernel', () => {
  for (const sources of [one, two]) {
    const path = run({ sources })
    for (const k of [10, 30, 50, 100]) {
      const t = clock(false, k),
        u = column(path[k])
      for (let i = 0; i < path[k].length; i += 3)
        near(Math.hypot(...path[k].slice(i, i + 3)), 1, 1e-12, 'norm')
      within(u, meanCos(t, sources), 'mean cos at ' + t)
      const second = sources.reduce((s, { at, weight }) => s + weight * legendre(2, at[2]), 0)
      within(
        u.map((v) => legendre(2, v)),
        second * Math.exp(-3 * t),
        'second harmonic at ' + t,
      )
      assert.ok(ksDistance(u, angleCdf(t, sources)) < 1.95 / Math.sqrt(count))
      if (sources === one) within(u.map((v) => Math.acos(Math.min(1, v))), meanAngle(t), 'angle')
    }
  }
})

test('With the exact score, the reverse SDE and the probability flow both return to p_t', () => {
  near(clock(true, 0), horizon, 1e-12)
  near(clock(true, frames), cutoff, 1e-12)
  for (const sources of [one, two])
    for (const drive of ['sde', 'ode']) {
      const path = run({ sources, reverse: true, drive })
      for (const k of [0, 50, 100]) {
        const t = clock(true, k),
          u = column(path[k])
        within(u, meanCos(t, sources), drive + ' mean cos at ' + t)
        assert.ok(ksDistance(u, angleCdf(t, sources)) < 1.95 / Math.sqrt(count), drive + ' ' + t)
        if (sources === two) {
          const first = column(path[k]),
            other = column(path[k], two[1].at)
          within(
            first.map((v, i) => (v > other[i] ? 1 : 0)),
            nearFirst(t, two),
            'share near A',
          )
        }
        for (let i = 0; i < path[k].length; i += 3)
          near(Math.hypot(...path[k].slice(i, i + 3)), 1, 1e-12, 'norm')
      }
    }
  near(nearFirst(cutoff, two), 2 / 3, 1e-6)
})

test('The probability flow of one source keeps every particle at the same quantile', () => {
  const path = run({ reverse: true, drive: 'ode', count: 400 })
  const [before, after] = [0, 100].map((k) => {
    const cdf = angleCdf(clock(true, k), one)
    return column(path[k]).map(cdf)
  })
  before.forEach((q, i) => near(after[i], q, 0.01, 'quantile'))
})

test('Removing the score lets the particles keep spreading, and only noise forgets a wrong start', () => {
  const lost = column(run({ reverse: true, drive: 'off' })[100])
  within(lost, Math.exp(cutoff - 2 * horizon), 'noise only')
  const gap = (drive, k) =>
    ksDistance(column(run({ reverse: true, drive, start: 'uniform' })[k]), angleCdf(clock(true, k), one))
  assert.ok(gap('sde', 0) > 0.08 && gap('sde', 100) < 1.95 / Math.sqrt(count))
  assert.ok(gap('ode', 100) > 0.08)
})
