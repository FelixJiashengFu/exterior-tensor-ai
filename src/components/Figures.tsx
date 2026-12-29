import { useEffect, useState } from 'react'
import { useCanvas } from '../lib/canvas'
import riemann from './art/riemann'
import cohomology from './art/cohomology'
import liegroup from './art/liegroup'
import gauge from './art/gauge'
import symplectic from './art/symplectic'
import spectral from './art/spectral'
import information from './art/information'
import diffusion from './art/diffusion'
import { gaussBonnet, type GaussMesh } from '../lib/gauss'
import { vCross, vNormalize, vSub } from '../lib/math3d'
import { arrow, curve, dot, line, projection, surfaceMesh, type Pt } from '../lib/plot'

type Ctx = CanvasRenderingContext2D
function polar(ctx: Ctx) {
  const ink = '#036d82'
  const p = (r: number, t: number) => ({ x: 110 + r * Math.cos(t), y: 103 - r * Math.sin(t) })
  const angle = Math.PI / 6
  for (let r = 90; r >= 15; r -= 15) {
    line(
      ctx,
      curve(72, (t) => p(r, Math.PI * t)),
      r === 90 ? ink : '#74b6c6',
      0.9,
      r === 90 ? '#ebf8fa' : undefined,
    )
  }
  for (let i = 0; i <= 12; i++) line(ctx, [p(0, 0), p(90, (angle * i) / 2)], '#74b6c6', 0.9)
  const sector = (r: number) => curve(16, (t) => p(r, angle * (1 + t)))
  line(ctx, [...sector(45), ...sector(75).reverse()], ink, 1.2, '#62c8da88', true)
  const a = p(45, angle)
  const tangent = (r: number) => ({ x: a.x - r * Math.sin(angle), y: a.y - r * Math.cos(angle) })
  line(ctx, [p(0, 0), a], ink, 1.8)
  arrow(ctx, a, p(96, angle), ink, 2.4, 9)
  arrow(ctx, a, tangent(49), '#e65c28', 2.4, 9)
  dot(ctx, a, 3.6, ink, '#fff')
  dot(ctx, p(0, 0), 2.6, ink)
}

function sheet(ctx: Ctx) {
  surfaceMesh(ctx, projection(108, 58, 35.5, -0.42, -0.43, -0.04), 'saddle', 'blue', true)
  const a = { x: 106, y: 52 }
  line(
    ctx,
    [
      { x: 58, y: 55 },
      { x: 126, y: 30 },
      { x: 159, y: 49 },
      { x: 92, y: 74 },
    ],
    '#345de1',
    1,
    'rgba(177,213,255,.73)',
    true,
  )
  arrow(ctx, a, { x: 147, y: 37 }, '#1447c6', 2)
  arrow(ctx, a, { x: 89, y: 20 }, '#f05c2f', 2)
  dot(ctx, a, 3, '#163fbd', 'white')
}
function wedge(ctx: Ctx) {
  const pt = (a: number, b: number) => ({ x: 56 + a * 96 + b * 29, y: 101 - 17 * a - b * 61 })
  const ink = '#008674'
  for (let i = -1; i <= 5; i++) {
    line(ctx, [pt(i / 4, -0.16), pt(i / 4, 1.24)], '#84bdb6', 0.8)
    line(ctx, [pt(-0.13, i / 4), pt(1.15, i / 4)], '#84bdb6', 0.8)
  }
  line(ctx, [pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)], ink, 1, 'rgba(66,197,172,.26)', true)
  line(
    ctx,
    [pt(0.25, 0.25), pt(0.75, 0.25), pt(0.75, 0.75), pt(0.25, 0.75)],
    ink,
    1,
    'rgba(66,197,172,.4)',
    true,
  )
  arrow(ctx, pt(0, 0), pt(1.22, 0), ink, 2.35, 9)
  arrow(ctx, pt(0, 0), pt(0, 1.31), '#115d54', 2.35, 9)
  dot(ctx, pt(0, 0), 3, ink)
  const arc = curve(24, (t) => ({
    x: 56 + 27 * Math.cos(0.2 + t * 0.9),
    y: 101 - 27 * Math.sin(0.2 + t * 0.9),
  }))
  line(ctx, arc, ink, 1.4)
  arrow(ctx, arc[16], arc[24], ink, 1.3, 5)
}
function boundary(ctx: Ctx) {
  const point = (r: number, t: number) => {
    const x = r * Math.cos(t),
      y = r * Math.sin(t)
    return { x: 110 + 70 * x, y: 72 - 33 * y - 21 * (1 - r * r) - 13 * x * y - 13 * x * x }
  }
  const ink = '#cb531f'
  for (let r = 1; r >= 0; r -= 0.125) {
    line(
      ctx,
      curve(90, (t) => point(r, 2 * Math.PI * t)),
      r === 1 ? ink : '#f19255',
      r === 1 ? 2 : 0.85,
      r === 1 ? '#fff0dd' : undefined,
      true,
    )
  }
  for (let k = 0; k < 24; k++) {
    line(
      ctx,
      curve(16, (r) => point(r, (Math.PI * k) / 12)),
      '#f39a66',
      0.8,
    )
  }
  for (let k = 0; k < 6; k++)
    arrow(ctx, point(1, (k * Math.PI) / 3 - 0.23), point(1, (k * Math.PI) / 3), ink, 1.6, 7)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const p = point(Math.hypot(i * 0.42, j * 0.45), Math.atan2(j, i))
      arrow(ctx, p, { x: p.x + 5 - i * 4, y: p.y - 22 - i * 3 + j * 2 }, '#c55622', 1.35, 6)
    }
}
function network(ctx: Ctx) {
  const project = projection(110, 59, 44, 0.48, -0.48, -0.18)
  const phi = (1 + Math.sqrt(5)) / 2
  const points = [-1, 1]
    .flatMap((a) =>
      [-1, 1].flatMap((b) => [
        [0, a, b * phi],
        [a, b * phi, 0],
        [b * phi, 0, a],
      ]),
    )
    .map(([x, y, z]) => ({ x: x / 1.9, y: y / 1.9, z: z / 1.9 }))
  const nodes = points.map(project)
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++) {
      const a = points[i],
        b = points[j]
      if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 1.14) continue
      const dep = nodes[i].z + nodes[j].z
      line(ctx, [nodes[i], nodes[j]], dep > 0 ? '#7756ca' : '#b7a7ee', dep > 0 ? 1.5 : 1)
    }
  for (const p of nodes) {
    line(ctx, [{ x: 110, y: 59 }, p], '#b09deb', 0.8)
    dot(ctx, p, p.z > 0 ? 4 : 3, p.z > 0 ? '#6d45cb' : '#a38de6', '#fff', 1)
  }
  dot(ctx, { x: 110, y: 59 }, 5, '#633abf', '#fff')
  ctx.setLineDash([3, 4])
  ctx.beginPath()
  ctx.ellipse(110, 59, 80, 21, -0.32, 0, Math.PI * 2)
  ctx.strokeStyle = '#8c6adc'
  ctx.stroke()
  ctx.setLineDash([])
  dot(ctx, { x: 184, y: 29 }, 3, '#6d45cb')
}
function code(ctx: Ctx) {
  const left = '#2b659d',
    right = '#447fab'
  const plane = (i: number, j: number): Pt => ({ x: 63 + 14 * i + 6 * j, y: 89 - 14 * j })
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 5; i++) {
      line(
        ctx,
        [plane(i, j), plane(i + 1, j), plane(i + 1, j + 1), plane(i, j + 1)],
        '#fff',
        1.6,
        'rgba(25,102,176,' + (0.12 + 0.72 * Math.exp(-((i - j * 0.8) ** 2 / 4))) + ')',
        true,
      )
    }
  line(
    ctx,
    [
      { x: 62, y: 36 },
      { x: 33, y: 57 },
      { x: 49, y: 80 },
    ],
    left,
    3,
  )
  line(
    ctx,
    [
      { x: 173, y: 35 },
      { x: 189, y: 58 },
      { x: 159, y: 80 },
    ],
    right,
    3,
  )
  for (let j = 0; j < 3; j++)
    line(
      ctx,
      [
        { x: 76 + j * 6, y: 96 + j * 5 },
        { x: 108 + j * 13, y: 96 + j * 5 },
      ],
      right,
      1.5,
    )
}
function curvature(ctx: Ctx) {
  const ink = '#ae3f4f'
  const project = projection(110, 92, 76, 0.56, 0.41)
  const point = (r: number, t: number) => {
    const x = r * Math.cos(t),
      y = r * Math.sin(t)
    return project({ x, y: 0.42 * x * x + 0.72 * y * y, z: -y })
  }
  for (let i = 10; i >= 1; i--) {
    const ring = curve(80, (t) => point(i / 10, t * Math.PI * 2))
    line(ctx, ring, i === 10 ? ink : '#dc8796', i === 10 ? 1.4 : 0.85, i === 10 ? '#fff1f2' : undefined, true)
  }
  for (let i = 0; i < 24; i++) {
    line(
      ctx,
      curve(24, (r) => point(r, (i * Math.PI) / 12)),
      '#dc8796',
      0.8,
    )
  }
  for (const t of [0, Math.PI / 2]) {
    const section = curve(48, (u) => point(2 * u - 1, t))
    line(ctx, section, '#fff', 4.5)
    line(ctx, section, t ? '#e06622' : ink, 2.3)
    dot(ctx, section[0], 2.4, t ? '#e06622' : ink)
    dot(ctx, section[48], 2.4, t ? '#e06622' : ink)
  }
  arrow(ctx, point(0, 0), project({ x: 0, y: 1.17, z: 0 }), '#8e283d', 2.1, 8)
  dot(ctx, point(0, 0), 3.4, ink, '#fff')
}

let torus: GaussMesh | undefined
function triangulation(ctx: Ctx) {
  const ink = '#047969'
  const n = 12
  const { vertices, faces } = (torus ??= gaussBonnet('torus', n))
  const points = vertices.map(projection(0, 0, 1, 0.34, 0.56, -0.17))
  const screen = points.map(({ x, y }) => ({ x: 110 + 43 * x, y: 60 + 43 * y }))
  const selected = 2 * n + 2 // A front-facing vertex on the second ring.
  const visible = faces
    .map((face) => {
      const [a, b, c] = face.map((i) => points[i])
      const normal = vNormalize(vCross(vSub(b, a), vSub(c, a)))
      return { face, normal, depth: a.z + b.z + c.z }
    })
    .filter(({ normal }) => normal.z < 0)
    .sort((a, b) => a.depth - b.depth)
  for (const { face, normal } of visible) {
    const focus = face.includes(selected)
    const light = 71 - 18 * normal.z - 9 * normal.y + 6 * normal.x
    const fill = focus ? '#ffdeb3' : 'hsl(168 60% ' + light + '%)'
    line(
      ctx,
      face.map((i) => screen[i]),
      focus ? '#be571d' : ink,
      focus ? 1.2 : 0.7,
      fill,
      true,
    )
  }
  dot(ctx, screen[selected], 3.6, '#d4551f', '#fff')
}

const illustrations = [
  polar,
  sheet,
  wedge,
  boundary,
  network,
  code,
  curvature,
  triangulation,
  riemann,
  cohomology,
  liegroup,
  gauge,
  symplectic,
  spectral,
  information,
  diffusion,
]
export function ChapterArt({ chapter }: { chapter: number }) {
  const [near, setNear] = useState(false)
  const ref = useCanvas((ctx, w, h) => {
    if (!near) return
    const s = Math.min(w / 210, h / 120)
    ctx.translate(w / 2 - s * 110, h / 2 - s * 60)
    ctx.scale(s, s)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    illustrations[chapter](ctx)
  })
  // Some pictures solve a small eigenvalue problem first. Leave that until they are about to show.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true)
      },
      { rootMargin: '200px' },
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return <canvas className="chapter-art" ref={ref} aria-hidden="true" />
}

export function Mark() {
  return (
    <svg
      className="brand-logo"
      width="40"
      height="40"
      viewBox="0 0 44 44"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {Array.from({ length: 14 }, (_, i) => (
        <ellipse
          key={i}
          cx="22"
          cy="22"
          rx="19.5"
          ry="8.5"
          transform={'rotate(' + (i * 180) / 14 + ' 22 22)'}
          strokeWidth="1.4"
        />
      ))}
    </svg>
  )
}
