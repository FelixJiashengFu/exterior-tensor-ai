import { useCanvas, useOrbit } from '../lib/canvas'
import { spherePath } from '../lib/models'
import { vScale, vAdd, vDot } from '../lib/math3d'
import { arrow, curve, dot, label, line, projection, surfaceMesh } from '../lib/plot'
import {
  Frame,
  Playback,
  Range,
  Reading,
  Stage,
  Toggle,
  colors as C,
  format,
  rad,
  useSettings,
} from './tools'

export default function Flow() {
  const [s, set] = useSettings({ t: [50, 0, 100, 1], angle: [120, 10, 175, 1], showV: true })
  const theta = rad(s.angle),
    state = spherePath(theta, s.t / 100)
  const { view, controls } = useOrbit(0.18, -0.08)
  const canvas = useCanvas((ctx, w, h) => {
    const unit = Math.min(w, h) * 0.365
    const at = projection(w / 2, h * 0.52, unit, view.yaw, view.pitch)
    ctx.globalAlpha = 0.65
    surfaceMesh(ctx, projection(w / 2, h * 0.52, unit / 1.45, view.yaw, view.pitch), 'sphere')
    ctx.globalAlpha = 1
    const a = at(state.start),
      b = at(state.end),
      x = at(state.p),
      y = at(state.chord)
    const path = curve(120, (t) => at(spherePath(theta, t).p))
    line(ctx, path, 'white', 6)
    line(ctx, path, C.green, 3.5)
    ctx.setLineDash([6, 4])
    line(ctx, [a, b], C.orange, 2.7)
    line(ctx, [x, y], C.muted, 1.2)
    ctx.setLineDash([])
    if (s.showV) arrow(ctx, x, at(vAdd(state.p, vScale(state.v, 0.15))), C.violet, 3.5, 11)
    for (const [name, p] of [
      ['A', a],
      ['B', b],
    ] as const) {
      dot(ctx, p, 4.5, C.ink, 'white', 1.5)
      label(ctx, { x: p.x - 7, y: p.y + 24 }, name, C.ink)
    }
    dot(ctx, y, 6, C.orange, 'white', 2)
    dot(ctx, x, 6.5, C.green, 'white', 2)
  })
  return (
    <Frame
      explain={
        '进度 ' +
        s.t +
        '% 时，直线插值点到球面的距离是 ' +
        format(1 - state.chordNorm, 4) +
        '。在当前夹角下，半程直线点的范数应为 cos(' +
        s.angle / 2 +
        '°) = ' +
        format(Math.cos(theta / 2), 4) +
        '。'
      }
      table={() => ({
        columns: [
          't',
          'angle_deg',
          'arc_x',
          'arc_y',
          'arc_z',
          'v_x',
          'v_y',
          'v_z',
          'linear_x',
          'linear_y',
          'linear_z',
          'arc_norm',
          'linear_norm',
        ],
        rows: Array.from({ length: 101 }, (_, i) => {
          const { p, v, chord, norm, chordNorm } = spherePath(theta, i / 100)
          return [i / 100, s.angle, p.x, p.y, p.z, v.x, v.y, v.z, chord.x, chord.y, chord.z, norm, chordNorm]
        }),
      })}
      state={{ ...s, ...view }}
      details={
        '端点夹角 ' +
        s.angle +
        '°，t = ' +
        format(s.t / 100, 2) +
        '，球面范数 ' +
        format(state.norm, 5) +
        '，直线范数 ' +
        format(state.chordNorm, 5)
      }
      math="x_t=\frac{\sin((1-t)\theta)}{\sin\theta}A+\frac{\sin(t\theta)}{\sin\theta}B"
      note={
        <>
          <strong>沿大圆匀速移动</strong>　球面路径的速度与位置正交，范数始终为
          1。夹角越大，直线路径的中点离球面越远。实验只取 10° 到
          175°，避开重合点与对跖点。流匹配可用这样的条件路径构造速度监督信号。
        </>
      }
    >
      <Stage
        hint="拖动球面或用方向键改变视角。将进度设为一半，比较两个点。"
        legend={[
          ['球面短弧', C.green],
          ['直线插值', C.orange],
          ['切向速度', C.violet],
        ]}
      >
        <canvas ref={canvas} {...controls} aria-label="球面上 A 到 B 的两条路径，绿色短弧与橙色弦" />
      </Stage>
      <div className="panel">
        <Range
          label="端点夹角 θ"
          value={s.angle}
          display={s.angle + '°'}
          min={10}
          max={175}
          change={(angle) => set({ angle })}
        />
        <Playback label="插值进度" value={s.t} set={(t) => set({ t })} duration={6} />
        <Toggle label="显示切向速度（缩放为 0.15 倍）" active={s.showV} change={(showV) => set({ showV })} />
        <Reading
          items={[
            ['球面路径 ‖xₜ‖', format(state.norm, 5)],
            ['直线路径范数', format(state.chordNorm, 5)],
            ['直线离面距离', format(1 - state.chordNorm, 5)],
            ['切向速度大小', format(theta, 5)],
            ['正交误差 |xₜ · vₜ|', Math.abs(vDot(state.p, state.v)).toExponential(2)],
          ]}
        />
        <p className="small-note">
          夹角为 120° 时，直线中点的范数是 cos 60° = 0.5。拖动进度条检查两端是否重新重合。
        </p>
      </div>
    </Frame>
  )
}
