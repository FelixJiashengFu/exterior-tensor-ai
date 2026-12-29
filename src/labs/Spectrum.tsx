import { type MouseEvent, useMemo } from 'react'
import { useCanvas } from '../lib/canvas'
import { label, line, type Pt } from '../lib/plot'
import {
  domains,
  nodal,
  outlines,
  perimeter,
  published,
  spectrum,
  squareModes,
  tiles,
  transplant,
  weyl,
  weylEdge,
  type Mesh,
  type Point,
  type Shape,
} from '../lib/spectrum'
import {
  clamp,
  colors as C,
  format,
  Frame,
  Playback,
  Range,
  Reading,
  SelectGroup,
  Stage,
  useSettings,
} from './tools'

type Ctx = CanvasRenderingContext2D
const paper = '#f9fbff'
const names: Record<Shape, string> = { a: '鼓 A', b: '鼓 B', square: '正方形' }
const shapes = ['a', 'b', 'square'] as const
const ratioOf = (value: number, first: number) => Math.sqrt(value / first)

/** Both drums and the square fit a 6 × 6 box. For each pixel store its triangle and linear weights. */
const pixels = 300
type Raster = { nodes: Int32Array; weights: Float32Array }
const rasters = new WeakMap<Mesh, Raster>()
function raster(mesh: Mesh) {
  const known = rasters.get(mesh)
  if (known) return known
  const nodes = new Int32Array(3 * pixels * pixels).fill(-1),
    weights = new Float32Array(3 * pixels * pixels)
  const at = ([x, y]: Point) => [((x + 3) * pixels) / 6 - 0.5, ((3 - y) * pixels) / 6 - 0.5]
  for (const t of mesh.triangles) {
    const [a, b, c] = t.map((i) => at(mesh.points[i]))
    const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    for (let y = Math.ceil(Math.min(a[1], b[1], c[1])); y <= Math.max(a[1], b[1], c[1]); y++)
      for (let x = Math.ceil(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++) {
        const v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det
        const w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det
        const k = 3 * (y * pixels + x)
        if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6 || k < 0 || k >= nodes.length) continue
        nodes.set(t, k)
        weights.set([1 - v - w, v, w], k)
      }
  }
  const out = { nodes, weights }
  rasters.set(mesh, out)
  return out
}
/** White at rest, blue upwards, orange downwards. */
const shades = Uint8ClampedArray.from({ length: 3 * 513 }, (_, i) => {
  const s = (Math.floor(i / 3) - 256) / 256,
    end = s > 0 ? [33, 85, 215] : [222, 84, 30]
  return 255 + (end[i % 3] - 255) * Math.abs(s) ** 0.85
})
let buffer: { canvas: HTMLCanvasElement; image: ImageData } | undefined
function heat(mesh: Mesh, u: Float64Array, gain: number) {
  if (!buffer) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = pixels
    buffer = { canvas, image: canvas.getContext('2d')!.createImageData(pixels, pixels) }
  }
  const { nodes, weights } = raster(mesh)
  const { data } = buffer.image
  for (let p = 0; p < pixels * pixels; p++) {
    const k = 3 * p
    const v =
      nodes[k] < 0
        ? 0
        : u[nodes[k]] * weights[k] + u[nodes[k + 1]] * weights[k + 1] + u[nodes[k + 2]] * weights[k + 2]
    const s = 3 * Math.round(256 * (1 + clamp(v * gain, -1, 1)))
    data[4 * p] = shades[s]
    data[4 * p + 1] = shades[s + 1]
    data[4 * p + 2] = shades[s + 2]
    data[4 * p + 3] = 255
  }
  buffer.canvas.getContext('2d')!.putImageData(buffer.image, 0, 0)
  return buffer.canvas
}

/** Two drums side by side, the frequency strip below. */
function layout(w: number, h: number) {
  const small = w < 420
  const strip = clamp(h * 0.27, 84, 132),
    head = small ? 22 : 30
  const unit = Math.min((w / 2 - (small ? 8 : 26)) / 6, (h - strip - head - 6) / 6)
  const y = head + (h - strip - head) / 2
  const shift = small ? 1 : 6
  return { small, strip, unit, centers: [w / 4 + shift, (3 * w) / 4 - shift].map((x) => ({ x, y })) }
}

type Side = {
  shape: Shape
  mesh: Mesh
  mode: Float64Array
  value: number
  lines: [Point, Point][]
  gain: number
}
function drawDrum(ctx: Ctx, side: Side, center: Pt, unit: number, small: boolean, title: string) {
  const at = ([x, y]: Point) => ({ x: center.x + unit * x, y: center.y - unit * y })
  const rim = outlines[side.shape].map(at)
  const box = [center.x - 3 * unit, center.y - 3 * unit, 6 * unit, 6 * unit] as const
  ctx.save()
  line(ctx, rim, '', 0, 'white', true)
  ctx.clip()
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(heat(side.mesh, side.mode, side.gain), ...box)
  ctx.restore()
  ctx.lineCap = ctx.lineJoin = 'round'
  if (side.shape !== 'square')
    for (const tile of tiles[side.shape]) line(ctx, tile.map(at), '#1428503d', 0.8, undefined, true)
  ctx.beginPath()
  for (const [a, b] of side.lines) {
    const [p, q] = [at(a), at(b)]
    ctx.moveTo(p.x, p.y)
    ctx.lineTo(q.x, q.y)
  }
  ctx.strokeStyle = C.ink
  ctx.lineWidth = small ? 1.6 : 2
  ctx.stroke()
  line(ctx, rim, C.ink, small ? 1.4 : 1.8, undefined, true)
  ctx.textAlign = 'center'
  const y = Math.max(small ? 15 : 21, center.y - 3 * unit - 14)
  label(ctx, { x: center.x, y }, title, C.ink, small ? 12 : 15, paper, false)
}
function markTile(ctx: Ctx, shape: Shape, tile: number, center: Pt, unit: number, text: string) {
  const pts = tiles[shape][tile].map(([x, y]) => ({ x: center.x + unit * x, y: center.y - unit * y }))
  line(ctx, pts, 'white', 5.5, undefined, true)
  line(ctx, pts, C.green, 3, undefined, true)
  const middle = { x: (pts[0].x + pts[1].x + pts[2].x) / 3, y: (pts[0].y + pts[1].y + pts[2].y) / 3 }
  ctx.textAlign = 'center'
  label(ctx, { x: middle.x, y: middle.y + 6 }, text, C.green, unit < 30 ? 16 : 21, 'white', false)
}

function drawStrip(ctx: Ctx, w: number, h: number, strip: number, k: number, all: Record<Shape, number[]>) {
  const small = w < 420,
    size = small ? 11 : 13
  const left = small ? 44 : 74,
    right = w - (small ? 12 : 28)
  const base = all.a[0],
    end = Math.max(...shapes.map((s) => ratioOf(all[s][11], base))) + 0.08
  const start = Math.floor(5 * ratioOf(all.square[0], base)) / 5
  const x = (f: number) => left + ((right - left) * (f - start)) / (end - start)
  const top = h - strip + 16,
    bottom = h - 22,
    gap = (bottom - top) / 3
  const text = (px: number, py: number, s: string, ink: string = C.muted) =>
    label(ctx, { x: px, y: py }, s, ink, size, paper, false)
  const rule = (x0: number, y0: number, x1: number, y1: number, ink: string, width: number) =>
    line(ctx, [{ x: x0, y: y0 }, { x: x1, y: y1 }], ink, width)
  ctx.lineCap = 'butt'
  for (let f = 1; f <= end; f += small ? 0.5 : 0.25) {
    rule(x(f), top - 2, x(f), bottom + 3, C.line, 0.8)
    ctx.textAlign = 'center'
    if (Number.isInteger(f * 2)) text(x(f), bottom + 17, f.toFixed(1))
  }
  const same = x(ratioOf(all.a[k - 1], base))
  ctx.setLineDash([3, 3])
  rule(same, top - 4, same, bottom, C.blue, 1.4)
  ctx.setLineDash([])
  shapes.forEach((shape, row) => {
    const y0 = top + row * gap + 2,
      y1 = top + (row + 1) * gap - 3
    ctx.textAlign = 'right'
    text(left - (small ? 6 : 12), (y0 + y1) / 2 + 4, small ? ['A', 'B', '方'][row] : names[shape])
    rule(left, y1, right, y1, C.line, 1)
    all[shape].forEach((value, i) => {
      const px = x(ratioOf(value, base)),
        on = i === k - 1
      const ink = shape === 'square' ? C.green : C.blue
      rule(px, y0, px, y1, on ? ink : ink + '70', on ? 4.5 : 2)
    })
  })
}

const signed = (n: number) => (n > 0 ? '+' : '−')

export default function Spectrum() {
  const [s, set] = useSettings({
    drum: shapes,
    k: [4, 1, 12, 1],
    t: [0, 0, 300, 1],
    n: ['16', '12', '8'],
    tile: [0, 0, 7, 1],
  })
  const { drum, k } = s,
    density = Number(s.n)
  const square = drum === 'square',
    other: Shape = drum === 'a' ? 'b' : 'a',
    picked = square ? 0 : s.tile
  const { all, sides, regions, gap } = useMemo(() => {
    const found = shapes.map((shape) => spectrum(shape, density))
    const pick = (shape: Shape) => {
      const { mesh, modes, values } = found[shapes.indexOf(shape)],
        mode = modes[k - 1]
      return { shape, mesh, mode, value: values[k - 1], lines: nodal(mesh, mode, modes[0]) }
    }
    const pair = [pick(drum), pick(other)]
    const peak = Math.max(...pair.flatMap(({ mode }) => [...mode].map(Math.abs)))
    return {
      all: { a: found[0].values, b: found[1].values, square: found[2].values },
      sides: pair.map((side) => ({ ...side, gain: 1 / peak })),
      regions: pair.map(({ mesh, mode }) => domains(mesh, mode)),
      gap: Math.max(...found[0].values.map((v, i) => Math.abs(v - found[1].values[i]))),
    }
  }, [drum, other, k, density])
  const [now, facing] = sides
  // Each drum swings at its own rate. One period belongs to the drum on the left.
  const turns = (2 * Math.PI * s.t) / 100
  const swing = [Math.cos(turns), Math.cos(turns * ratioOf(facing.value, now.value))]
  const parts = !picked
    ? []
    : drum === 'a'
      ? transplant[picked - 1]
      : transplant.map((row) => row[picked - 1])
  const canvas = useCanvas((ctx, w, h) => {
    const { small, strip, unit, centers } = layout(w, h)
    sides.forEach((side, i) =>
      drawDrum(
        ctx,
        { ...side, gain: side.gain * swing[i] },
        centers[i],
        unit,
        small,
        `${names[side.shape]}，第 ${k} 阶`,
      ),
    )
    parts.forEach((sign, j) => sign && markTile(ctx, drum, j, centers[0], unit, signed(sign)))
    if (picked) markTile(ctx, other, picked - 1, centers[1], unit, String(picked))
    drawStrip(ctx, w, h, strip, k, all)
  })
  const choose = (e: MouseEvent<HTMLCanvasElement>) => {
    if (square) return
    const box = e.currentTarget.getBoundingClientRect()
    const { unit, centers } = layout(box.width, box.height)
    const x = (e.clientX - box.left - centers[1].x) / unit,
      y = (centers[1].y - e.clientY + box.top) / unit
    const hit = tiles[other].findIndex(([r, p, q]) => {
      const a = ((x - r[0]) * (p[0] - r[0]) + (y - r[1]) * (p[1] - r[1])) / 4,
        b = ((x - r[0]) * (q[0] - r[0]) + (y - r[1]) * (q[1] - r[1])) / 4
      return a > 0 && b > 0 && a + b < 1
    })
    if (hit >= 0) set({ tile: hit + 1 === picked ? 0 : hit + 1 })
  }

  const exact = squareModes[k - 1]
  const partners = squareModes.flatMap((m, i) => (Math.abs(m.value - exact.value) < 1e-9 ? [i + 1] : []))
  const target = square ? exact.value : published[k - 1]
  const excess = 100 * (now.value / target - 1)
  const ratio = ratioOf(now.value, all[drum][0])
  const count = [weyl(now.value), weylEdge(now.value, perimeter(drum))].map((n) => n.toFixed(1))
  const describe = () => {
    if (picked) {
      const signs = parts.flatMap((sign, j) => (sign ? [signed(sign) + ' 第 ' + (j + 1) + ' 块'] : []))
      return k === 9
        ? `右边第 ${picked} 块由左边三块拼成，即 ${signs.join('、')}。这一阶在每块三角形上都是同一个振动，三块折叠后完全相同，相加再除以 3。`
        : `右边第 ${picked} 块由左边三块拼成，即 ${signs.join('、')}。把三块沿接缝折到同一个三角形上，带符号相加，再除以 √2。`
    }
    if (square && partners.length > 1)
      return `正方形的第 ${partners.join('、')} 阶在理论上频率相同，对应 (m, n) = (${exact.m}, ${exact.n}) 与 (${exact.n}, ${exact.m})。两者的任意非零线性组合都是特征函数，图中只是网格挑出的一种，节线形状不唯一。`
    if (square)
      return `面积同为 14，频率却和两面鼓对不上。这一阶是 (m, n) = (${exact.m}, ${exact.n})，精确解是两个正弦相乘，${k === 1 ? '内部没有节线' : `节线是直线，分成 ${exact.m * exact.n} 块。网格的斜边都朝同一个方向，图中的节线在交叉处错开，看起来是弯的`}。`
    if (k === 1)
      return '基频只有一个节域，整面鼓同时向上或向下。两面鼓的振幅都集中在宽的地方，细窄的角几乎不动。'
    if (k === 9)
      return '第 9 阶的节线正好是 7 块三角形的接缝，相邻两块方向相反。λ₉ 恰为 5π²/4，也就是单块三角形的最低特征值。'
    if (k === 11 && density === 8)
      return '两面鼓的频率仍然相同，但 8 段的网格太粗，节线的细节还不可靠。这一阶鼓 A 在这里数出 6 块，加密到 12 段以后是 5 块。'
    return regions[0] === regions[1]
      ? `频率相同，节线的走法不同，这一次两面鼓都分成 ${regions[0]} 块。科朗定理规定第 ${k} 阶不超过 ${k} 块。`
      : `频率相同，${names[drum]} 被节线分成 ${regions[0]} 块，${names[other]} 是 ${regions[1]} 块。只记录频率，就丢掉了这项区别。`
  }
  const message = describe()
  const details = square
    ? `正方形，第 ${k} 阶，λ = ${format(now.value, 4)}，精确值 ${format(target, 4)}，频率比 ${format(ratio)}`
    : `${names[drum]}，第 ${k} 阶，λ(A) = ${format(all.a[k - 1], 4)}，λ(B) = ${format(all.b[k - 1], 4)}，文献值 ${format(target, 4)}，频率比 ${format(ratio)}`
  return (
    <Frame
      state={s}
      details={details}
      explain={details + '。' + message}
      math="-\Delta u=\lambda u,\qquad u|_{\partial\Omega}=0"
      table={() => ({
        columns: [
          'k',
          'lambda_A',
          'lambda_B',
          'published_drums',
          'lambda_square',
          'exact_square',
          'frequency_ratio_A',
          'weyl_A',
          'weyl_with_edge_A',
        ],
        rows: all.a.map((v, i) => [
          i + 1,
          v,
          all.b[i],
          published[i],
          all.square[i],
          squareModes[i].value,
          ratioOf(v, all.a[0]),
          weyl(v),
          weylEdge(v, perimeter('a')),
        ]),
      })}
      note={
        <>
          <strong>怎样读这两面鼓</strong>
          {'　'}
          蓝色向上，橙色向下，粗线是不动的节线，细线是 7
          块全等三角形的接缝。直角边长为 2，三种形状的面积都是 14。下方每条竖线是一个特征值的频率，以鼓 A
          的基频为 1，虚线标出当前这一阶。数值方法是线性有限元，刚度矩阵用余切权重，质量矩阵用一致质量，再用
          Lanczos 迭代求前 12 阶。算出的值总比真值高，内凹角处收敛较慢。每块三角形的网格互为镜像，所以两面鼓的离散特征值也相同，只差舍入误差。文献值取自
          Driscoll 1997 年的表。
        </>
      }
    >
      <Stage
        hint={square ? '按播放，正方形与鼓 A 同时出发，频率不同，很快就错开。' : '点击右边任意一块三角形，看它由左边哪三块拼成。'}
        legend={[
          ['向上', C.blue],
          ['向下', '#de541e'],
          ['节线', C.ink],
        ]}
      >
        <canvas
          ref={canvas}
          role="img"
          aria-label={'鼓面振动与频率对照。' + details + '。' + message}
          onClick={choose}
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="左边的鼓"
          value={drum}
          items={shapes.map((shape) => [shape, names[shape]] as const)}
          change={(drum) => set({ drum, tile: 0 })}
        />
        <Range label="阶数 k" value={k} min={1} max={12} change={(k) => set({ k })} />
        <Playback
          value={s.t}
          label="振动进度，100% 为一个周期"
          max={300}
          duration={9}
          set={(t) => set({ t })}
        />
        <SelectGroup
          label="网格密度，直角边分成几段"
          value={s.n}
          items={(['8', '12', '16'] as const).map((n) => [n, n + ' 段'] as const)}
          change={(n) => set({ n })}
        />
        {!square && (
          <SelectGroup
            label="移植，看右边第几块"
            value={String(picked)}
            items={['0', '1', '2', '3', '4', '5', '6', '7'].map((i) => [i, i === '0' ? '关' : i] as const)}
            change={(i) => set({ tile: Number(i) })}
          />
        )}
        <Reading
          items={[
            square
              ? ['λₖ，有限元', format(now.value, 4)]
              : ['λₖ，A / B', format(all.a[k - 1], 4) + ' / ' + format(all.b[k - 1], 4)],
            [square ? '精确值 π²(m² + n²)/14' : '文献值', format(target, 4) + '（偏高 ' + excess.toFixed(1) + '%）'],
            ['A 与 B 前 12 阶的最大差', gap.toExponential(1)],
            ['频率比 √(λₖ/λ₁)', format(ratio)],
            ['外尔首项 / 再减周长项', count.join(' / ')],
            [
              '节域数，左 / 右',
              // The one-way diagonals of the mesh join two of the cells that meet at an exact crossing.
              (square && partners.length === 1 ? [exact.m * exact.n, regions[1]] : regions).join(' / '),
            ],
          ]}
        />
        <p className="small-note">{message}</p>
      </div>
    </Frame>
  )
}
