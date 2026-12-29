import { useMemo } from 'react'
import { useCanvas } from '../lib/canvas'
import { fields, stokes } from '../lib/stokes'
import { arrow, label, line } from '../lib/plot'
import { Frame, Range, Reading, SelectGroup, Stage, Toggle, colors as C, format, useSettings } from './tools'

export default function Stokes() {
  const [s, set] = useSettings({
    field: ['vortex', 'wave', 'exact', 'hole'],
    n: [3, 1, 9, 1],
    cancel: [50, 0, 100, 1],
    half: [1.25, 0.5, 2, 0.05],
    arrows: true,
    reverse: false,
  })
  const hole = s.field === 'hole',
    n = hole ? Math.max(3, s.n | 1) : s.n
  const result = useMemo(() => stokes(s.field, n, s.half, s.reverse), [s.field, n, s.half, s.reverse])
  const field = fields[s.field]
  const ref = useCanvas((ctx, w, h) => {
    const size = Math.min(w, h) - 60,
      step = size / n
    const x0 = (w - size) / 2,
      y0 = (h - size) / 2
    const screen = (x: number, y: number) => ({ x: x0 + step * x, y: y0 + size - step * y })
    for (const { i, j, area, boundary } of result.cells) {
      const p = screen(i, j + 1),
        m = screen(i + 0.5, j + 0.5)
      const avg = area / result.step ** 2
      ctx.fillStyle =
        avg > 0
          ? 'rgba(9,172,137,' + Math.min(0.35, avg * 0.14) + ')'
          : avg < 0
            ? 'rgba(236,92,32,' + Math.min(0.35, -avg * 0.14) + ')'
            : '#eef2f9'
      ctx.fillRect(p.x, p.y, step, step)
      ctx.strokeStyle = '#c8d5e2'
      ctx.lineWidth = 0.85
      ctx.strokeRect(p.x, p.y, step, step)
      const inset = Math.min(9, step * 0.115) * (1 - s.cancel / 100)
      for (let k = 0; k < 4; k++) {
        if (!boundary[k] && s.cancel === 100) continue
        ctx.save()
        ctx.translate(m.x, m.y)
        ctx.rotate((-Math.PI / 2) * k)
        const y = step / 2 - (boundary[k] ? 0 : inset)
        const a = (step / 2 - inset) * (s.reverse ? -1 : 1)
        const color = boundary[k] ? C.blue : C.violet
        ctx.globalAlpha = boundary[k] ? 1 : 1 - s.cancel / 100
        line(
          ctx,
          [
            { x: -a, y },
            { x: a, y },
          ],
          color,
          boundary[k] ? 2.3 : 1.5,
        )
        arrow(
          ctx,
          { x: -a * 0.6, y },
          { x: Math.sign(a) * Math.min(4, Math.abs(a) / 3), y },
          color,
          1.6,
          Math.min(10, step * 0.23),
        )
        ctx.restore()
      }
      if (step > 52) {
        const text = format(area, 2)
        ctx.textAlign = 'center'
        label(
          ctx,
          { x: m.x, y: m.y + 5 },
          text,
          area > 0 ? C.green : area < 0 ? C.orange : C.muted,
          step > 75 ? 15 : 12,
          '#fafcff',
          false,
        )
      }
      if (s.arrows) {
        const q = step > 67 ? 2 : 1
        for (let a = 0; a < q; a++)
          for (let b = 0; b < q; b++) {
            const x = i + (a + 0.5) / q,
              y = j + (b + 0.5) / q,
              pt = screen(x, y)
            const [P, Q] = field.value(x * result.step - s.half, y * result.step - s.half)
            const norm = Math.hypot(P, Q)
            if (norm < 1e-6 || (q === 1 && step > 52)) continue
            const scale = Math.min(step * 0.24, 24) / (norm * 2)
            arrow(
              ctx,
              { x: pt.x - scale * P, y: pt.y + scale * Q },
              { x: pt.x + scale * P, y: pt.y - scale * Q },
              '#365373be',
              1.3,
              6,
            )
          }
      }
    }
    ctx.textAlign = 'center'
    if (hole)
      label(
        ctx,
        { x: w / 2, y: h / 2 + 4 },
        step > 49 ? (s.reverse ? '+2π' : '−2π') : '孔',
        C.ink,
        step > 49 ? 15 : 12,
        'white',
        false,
      )
    label(
      ctx,
      { x: w / 2, y: y0 - 11 },
      s.reverse ? '∂D · 外圈顺时针' : '∂D · 外圈逆时针',
      C.blue,
      13,
      'white',
      false,
    )
    label(
      ctx,
      { x: w / 2, y: y0 + size + 21 },
      'x, y ∈ [−' + s.half + ', ' + s.half + ']',
      C.muted,
      12,
      'white',
      false,
    )
  })
  return (
    <Frame
      explain={
        '外圈积分 ' +
        format(result.outer, 5) +
        ' 与内圈积分 ' +
        format(result.inner, 5) +
        ' 相加得到 ' +
        format(result.total, 5) +
        '，和内部通量 ' +
        format(result.flux, 5) +
        ' 相差 ' +
        result.error.toExponential(2) +
        '。' +
        (s.reverse ? '你已反转区域定向，所以相对于正定向，积分也要翻号。' : '')
      }
      table={() => ({
        columns: [
          'i',
          'j',
          'x_min',
          'x_max',
          'y_min',
          'y_max',
          'signed_flux',
          'avg_signed_curl',
          'boundary_edges',
        ],
        rows: result.cells.map((c) => [
          c.i,
          c.j,
          c.x,
          c.x + result.step,
          c.y,
          c.y + result.step,
          c.area,
          c.area / result.step ** 2,
          c.boundary.filter(Boolean).length,
        ]),
      })}
      state={s}
      details={
        field.formula +
        '，' +
        n +
        ' × ' +
        n +
        '，外圈 ' +
        format(result.outer, 4) +
        '，内圈 ' +
        format(result.inner, 4) +
        '，总通量 ' +
        format(result.flux, 4)
      }
      math="\int_{\partial D}\omega=\iint_D(\partial_x Q-\partial_y P)\,\mathrm dx\wedge\mathrm dy"
      note={
        <>
          <strong>{field.formula}</strong>
          <br />
          {field.derivative}。{field.note} 两端使用独立的数值积分。
        </>
      }
    >
      <Stage
        legend={[
          ['边界', C.blue],
          ['共享边', C.violet],
          ['正通量', C.green],
          ['负通量', C.orange],
        ]}
        hint="把共享边抵消调至 100%，只留下区域的定向边界。"
      >
        <canvas ref={ref} aria-label={n + ' 乘 ' + n + ' 有向网格，' + (hole ? '中心挖孔' : '无孔')} />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="1-形式场"
          items={[
            ['vortex', '均匀旋涡'],
            ['wave', '波动旋度'],
            ['exact', '恰当形式'],
            ['hole', '带孔区域'],
          ]}
          value={s.field}
          change={(field) => set({ field })}
        />
        <Range
          label="网格密度"
          min={hole ? 3 : 1}
          max={9}
          step={hole ? 2 : 1}
          value={n}
          display={n + ' × ' + n}
          change={(n) => set({ n })}
        />
        <Range
          label="区域半边长"
          min={0.5}
          max={2}
          step={0.05}
          value={s.half}
          change={(half) => set({ half })}
        />
        <Range
          label="共享边抵消"
          min={0}
          max={100}
          value={s.cancel}
          display={s.cancel + '%'}
          change={(cancel) => set({ cancel })}
        />
        <div className="checks">
          <Toggle label="场方向" active={s.arrows} change={(arrows) => set({ arrows })} />
          <Toggle label="反转定向" active={s.reverse} change={(reverse) => set({ reverse })} />
        </div>
        <Reading
          items={[
            ['内部通量', format(result.flux, 5)],
            ['外圈环流', format(result.outer, 5)],
            ['内圈环流', hole ? format(result.inner, 5) : '无内圈'],
            ['总边界环流', format(result.total, 5)],
            ['绝对误差', result.error.toExponential(2)],
          ]}
        />
      </div>
    </Frame>
  )
}
