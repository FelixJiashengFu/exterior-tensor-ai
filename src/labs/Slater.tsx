import { useMemo, type PointerEvent } from 'react'
import { useCanvas } from '../lib/canvas'
import { dot, label, line } from '../lib/plot'
import { orbital, slater } from '../lib/planar'
import { Frame, Range, Reading, SelectGroup, Stage, colors as C, clamp, format, useSettings } from './tools'
import { MathTex } from '../components/MathTex'

function mapImage(prob: boolean) {
  const n = 360,
    surface = document.createElement('canvas')
  surface.width = surface.height = n
  const ctx = surface.getContext('2d')!
  const image = ctx.createImageData(n, n)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const psi = slater((6 * (i + 0.5)) / n - 3, 3 - (6 * (j + 0.5)) / n)
      const color = prob ? [16, 139, 109] : psi >= 0 ? [27, 75, 206] : [222, 74, 26]
      const fraction = Math.min(1, Math.abs(psi) / Math.sqrt(2 / (Math.PI * Math.E))) ** (prob ? 2 : 1)
      const start = 4 * (j * n + i)
      for (let k = 0; k < 3; k++) image.data[start + k] = Math.round(250 - fraction * (250 - color[k]))
      image.data[start + 3] = 255
    }
  ctx.putImageData(image, 0, 0)
  return surface
}
const length = (w: number, h: number) => Math.min(w, h) - 76
export default function Slater() {
  const [s, set] = useSettings({
    x1: [-0.7, -3, 3, 0.05],
    x2: [0.7, -3, 3, 0.05],
    mode: ['wave', 'probability'],
  })
  const prob = s.mode === 'probability'
  const image = useMemo(() => mapImage(prob), [prob])
  const wave = slater(s.x1, s.x2),
    density = wave * wave
  const [a, b] = orbital(s.x1),
    [c, d] = orbital(s.x2)
  const ref = useCanvas((ctx, w, h) => {
    const size = length(w, h)
    const at = (x: number, y: number) => ({ x: w / 2 + (x * size) / 6, y: h / 2 - (y * size) / 6 })
    const top = at(-3, 3)
    ctx.drawImage(image, top.x, top.y, size, size)
    ctx.strokeStyle = C.line
    ctx.strokeRect(top.x, top.y, size, size)
    for (let i = -3; i <= 3; i++) {
      line(ctx, [at(i, -3), at(i, 3)], '#92a6c044', 0.75)
      line(ctx, [at(-3, i), at(3, i)], '#92a6c044', 0.75)
      label(ctx, { x: at(i, 0).x - 4, y: at(0, -3).y + 18 }, String(i), C.muted, 12, 'white', false)
      label(ctx, { x: top.x - 20, y: at(0, i).y + 4 }, String(i), C.muted, 12, 'white', false)
    }
    label(ctx, { x: w / 2 + size / 2 + 14, y: at(0, -3).y + 17 }, 'x₁', C.ink)
    label(ctx, { x: top.x - 15, y: top.y - 12 }, 'x₂', C.ink)
    ctx.setLineDash([4, 4])
    line(ctx, [at(-3, -3), at(3, 3)], C.ink, 1.2)
    const p = at(s.x1, s.x2)
    line(ctx, [at(-3, s.x2), p, at(s.x1, -3)], C.ink, 1)
    ctx.setLineDash([])
    dot(ctx, at(s.x2, s.x1), 6, '#ffffff88', C.ink, 1.6)
    dot(ctx, p, 6, C.ink, 'white', 2.4)
  })
  function point(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const pos = (d: number) => clamp(Math.round((d * 120) / length(rect.width, rect.height)) / 20, -3, 3)
    set({ x1: pos(e.clientX - rect.left - rect.width / 2), x2: pos(rect.top + rect.height / 2 - e.clientY) })
  }
  return (
    <Frame
      explain={
        s.x1 === s.x2
          ? '两个坐标相同，黑点落在对角节点上。此时振幅和概率密度都为零。'
          : '当前振幅为 ' +
            format(wave, 5) +
            '，交换后变为 ' +
            format(-wave, 5) +
            '，两者的平方同为 ' +
            format(density, 5) +
            '。观察对角线两侧的颜色变化。'
      }
      table={() => ({
        columns: ['x1', 'x2', 'phi0_x1', 'phi1_x1', 'phi0_x2', 'phi1_x2', 'psi', 'density', 'selected'],
        rows: Array.from({ length: 121 }, (_, i) => {
          const x = (i - 60) / 20,
            p = slater(s.x1, x)
          return [s.x1, x, a, b, ...orbital(x), p, p * p, Number(x === s.x2)]
        }),
      })}
      state={s}
      details={
        '同自旋电子 x₁ = ' +
        s.x1 +
        '，x₂ = ' +
        s.x2 +
        '，Ψ = ' +
        format(wave, 5) +
        '，|Ψ|² = ' +
        format(density, 5)
      }
      math="\Psi=\frac{x_2-x_1}{\sqrt\pi}\exp\left(-\frac{x_1^2+x_2^2}{2}\right)"
      note={
        <>
          <strong>一维谐振子模型</strong>
          　两电子同自旋，分别占据最低的两个轨道。坐标以振子长度为单位。图中每个点表示两个电子的一组位置，虚线为节点
          x₁ = x₂。交换坐标后，波函数翻号，密度不变。
        </>
      }
    >
      <Stage
        hint="点击或拖动实心点改变坐标。空心点对应交换后的构型。"
        legend={
          prob
            ? [
                ['概率密度 |Ψ|²', C.green],
                ['节点', C.ink],
              ]
            : [
                ['正振幅', C.blue],
                ['负振幅', C.orange],
                ['节点', C.ink],
              ]
        }
      >
        <canvas
          ref={ref}
          className="move-plot"
          aria-label="双电子构型空间的波函数热图，也可用 x₁ 和 x₂ 滑杆移动"
          onPointerDown={(e) => {
            if (e.isPrimary) {
              e.currentTarget.setPointerCapture(e.pointerId)
              point(e)
            }
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e)
          }}
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="显示物理量"
          value={s.mode}
          items={[
            ['wave', '波函数 Ψ'],
            ['probability', '概率密度 |Ψ|²'],
          ]}
          change={(mode) => set({ mode })}
        />
        <Range label="电子 1 · x₁" min={-3} max={3} step={0.05} value={s.x1} change={(x1) => set({ x1 })} />
        <Range label="电子 2 · x₂" min={-3} max={3} step={0.05} value={s.x2} change={(x2) => set({ x2 })} />
        <div className="quick">
          <button onClick={() => set({ x1: s.x2, x2: s.x1 })}>交换电子</button>
          <button onClick={() => set({ x2: s.x1 })}>令 x₁ = x₂</button>
        </div>
        <div className="control">
          <span>Slater 行列式</span>
          <MathTex
            display
            math={String.raw`\frac{1}{\sqrt 2}\begin{vmatrix}${format(a)}&${format(c)}\\${format(b)}&${format(d)}\end{vmatrix}`}
          />
        </div>
        <Reading
          items={[
            ['波函数 Ψ', format(wave, 5)],
            ['交换后 Ψ', format(slater(s.x2, s.x1), 5)],
            ['概率密度 |Ψ|²', format(density, 5)],
          ]}
        />
      </div>
    </Frame>
  )
}
