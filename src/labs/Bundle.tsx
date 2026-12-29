import { useMemo } from 'react'
import { useCanvas, useOrbit } from '../lib/canvas'
import { MANIFOLDS, sampleManifold, vAdd, vScale } from '../lib/math3d'
import { arrow, axes, curve, dot, label, line, projection, surfaceMesh } from '../lib/plot'
import {
  Frame,
  Range,
  Reading,
  SelectGroup,
  Stage,
  Toggle,
  colors as C,
  format,
  rad,
  useSettings,
} from './tools'

export const surfaces = [
  ['sphere', '球面'],
  ['torus', '环面'],
  ['saddle', '马鞍面'],
  ['landscape', '起伏面'],
] as const
export default function Bundle() {
  const [s, set] = useSettings({
    surface: ['sphere', 'torus', 'saddle', 'landscape'],
    u: [17, 0, 100, 1],
    v: [32, 0, 100, 1],
    angle: [30, 0, 360, 1],
    alpha: [65, 0, 360, 1],
    density: [3, 1, 6, 0.1],
    plane: true,
    vector: true,
    lines: true,
    metric: true,
  })
  const meta = MANIFOLDS[s.surface]
  const coord = ([lo, hi]: number[], t: number) => lo + ((hi - lo) * t) / 100
  const u = coord(meta.uRange, s.u),
    v = coord(meta.vRange, s.v)
  const sample = useMemo(() => sampleManifold(s.surface, u, v), [s.surface, u, v])
  const { view, controls } = useOrbit(0.18, 0.51)
  const value = s.density * Math.cos(rad(s.angle - s.alpha))
  const canvas = useCanvas((ctx, w, h) => {
    const project = projection(w / 2, h * 0.51, Math.min(w, h) / 4.65, view.yaw, view.pitch)
    axes(ctx, project, false, w, h)
    surfaceMesh(ctx, project, s.surface)
    const at = (x: number, y: number) =>
      project(vAdd(sample.p, vAdd(vScale(sample.t1, x), vScale(sample.t2, y))))
    const p = at(0, 0)
    const vector = (t: number, r: number) => at(r * Math.cos(t), r * Math.sin(t))
    if (s.plane)
      line(
        ctx,
        [at(-0.92, -0.92), at(0.92, -0.92), at(0.92, 0.92), at(-0.92, 0.92)],
        C.blue,
        1.4,
        'rgba(248,251,255,.78)',
        true,
      )
    if (s.metric)
      line(
        ctx,
        curve(96, (x) => vector(x * Math.PI * 2, 0.86)),
        C.violet,
        2,
        'rgba(137,94,219,.08)',
      )
    if (s.lines) {
      const c = Math.cos(rad(s.alpha)),
        d = Math.sin(rad(s.alpha))
      for (let i = -Math.floor(s.density); i <= Math.floor(s.density); i++) {
        const offset = (i * 0.86) / s.density
        const span = Math.sqrt(1.04 - offset * offset)
        line(
          ctx,
          [
            at(c * offset - d * span, d * offset + c * span),
            at(c * offset + d * span, d * offset - c * span),
          ],
          C.orange,
          i === 0 ? 2.3 : 1.25,
        )
      }
      arrow(ctx, p, vector(rad(s.alpha), 0.52), C.orange, 2.4, 8)
    }
    if (s.vector) {
      const tip = vector(rad(s.angle), 0.86)
      arrow(ctx, p, tip, C.ink, 3.4, 12)
      label(ctx, { x: tip.x + 6, y: tip.y }, 'v', C.ink)
    }
    dot(ctx, p, 4.5, C.orange, 'white')
    label(ctx, { x: p.x + 8, y: p.y - 10 }, 'p', C.ink)
  })
  return (
    <Frame
      explain={
        '当前单位切向量与余切正方向的夹角为 ' +
        Math.min(Math.abs(s.angle - s.alpha), 360 - Math.abs(s.angle - s.alpha)) +
        '°。将夹角余弦乘以密度 ' +
        s.density +
        '，就得到 ' +
        format(value) +
        '。' +
        (Math.abs(value) < 1e-10
          ? '你已经找到了等值线方向。'
          : value < 0
            ? '负号说明正在朝读数减小的方向移动。'
            : '正号说明正在朝读数增大的方向移动。')
      }
      table={() => ({
        columns: [
          'u',
          'v',
          'x',
          'y',
          'z',
          'g11',
          'g12',
          'g22',
          'K',
          'theta_v_deg',
          'theta_alpha_deg',
          'density',
          'pairing',
        ],
        rows: [
          [
            u,
            v,
            sample.p.x,
            sample.p.y,
            sample.p.z,
            sample.g11,
            sample.g12,
            sample.g22,
            sample.curvature,
            s.angle,
            s.alpha,
            s.density,
            value,
          ],
        ],
      })}
      state={{ ...s, ...view }}
      details={
        meta.name +
        '，K = ' +
        format(sample.curvature) +
        '，夹角 ' +
        Math.min(Math.abs(s.angle - s.alpha), 360 - Math.abs(s.angle - s.alpha)) +
        '°，α(v) = ' +
        format(value)
      }
      math="\alpha(v)=\|\alpha\|\,\|v\|\cos(\theta_v-\theta_\alpha)"
      note={
        <>
          <strong>{meta.name}上的单位切向量</strong>　{meta.description}{' '}
          这里用正交标架测量角度。紫色圆表示单位长度，投影后会变成椭圆。坐标基下的度量由曲面的偏导内积给出。
          {meta.aiNote}
        </>
      }
    >
      <Stage
        hint="拖动或按方向键旋转曲面。移动底点时，切平面会跟着变化。"
        legend={[
          ['切向量 v', C.ink],
          ['等值线 α', C.orange],
          ['单位圆', C.violet],
        ]}
      >
        <canvas
          ref={canvas}
          {...controls}
          aria-label={'可旋转的' + meta.name + '，标出切平面、单位切向量与余切等值线'}
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="选择曲面"
          value={s.surface}
          items={surfaces}
          change={(surface) => set({ surface })}
        />
        <Range
          label="底点坐标 u"
          value={s.u}
          min={0}
          max={100}
          display={format(u, 2)}
          change={(u) => set({ u })}
        />
        <Range
          label="底点坐标 v"
          value={s.v}
          min={0}
          max={100}
          display={format(v, 2)}
          change={(v) => set({ v })}
        />
        <Range
          label="向量方向 θᵥ"
          value={s.angle}
          min={0}
          max={360}
          display={s.angle + '°'}
          change={(angle) => set({ angle })}
        />
        <Range
          label="余切方向 θα"
          value={s.alpha}
          min={0}
          max={360}
          display={s.alpha + '°'}
          change={(alpha) => set({ alpha })}
        />
        <Range
          label="等值线密度 ‖α‖"
          min={1}
          max={6}
          step={0.1}
          value={s.density}
          change={(density) => set({ density })}
        />
        <div className="checks">
          {(
            [
              ['plane', '切平面'],
              ['vector', '切向量'],
              ['lines', '1-形式'],
              ['metric', '单位圆'],
            ] as const
          ).map(([k, label]) => (
            <Toggle label={label} active={s[k]} change={(v) => set({ [k]: v })} key={k} />
          ))}
        </div>
        <div className="quick">
          <button onClick={() => set({ angle: (s.alpha + 90) % 360 })}>沿等值线</button>
          <button onClick={() => set({ angle: s.alpha })}>垂直等值线</button>
        </div>
        <Reading
          items={[
            ['对偶配对 α(v)', format(value)],
            ['高斯曲率 K', format(sample.curvature)],
            ['g₁₁, g₁₂, g₂₂', [sample.g11, sample.g12, sample.g22].map((x) => format(x, 2)).join(', ')],
          ]}
        />
      </div>
    </Frame>
  )
}
