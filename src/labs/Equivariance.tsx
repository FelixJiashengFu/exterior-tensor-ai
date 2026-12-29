import { useMemo } from 'react'
import { useCanvas } from '../lib/canvas'
import { vAdd, vNorm, vScale } from '../lib/math3d'
import { compareRotation } from '../lib/equivariant'
import { arrow, label, line, projection } from '../lib/plot'
import { Frame, Playback, Range, SelectGroup, Stage, colors as C, rad, useSettings } from './tools'

function err(n: number) {
  return n === 0 ? '0' : n < 1e-3 ? n.toExponential(1) : n.toFixed(4)
}

export default function Equivariance() {
  const [s, set] = useSettings({
    axis: ['z', 'y', 'x'],
    angle: [55, 0, 360, 1],
    translation: [0, -0.5, 0.5, 0.05],
    bond: [104.5, 80, 155, 0.5],
  })
  const state = useMemo(() => compareRotation(s.axis, rad(s.angle), s.translation, rad(s.bond)), [s])
  const { cartesian, radial, points } = state
  const canvas = useCanvas((ctx, w, h) => {
    const vertical = h > w * 1.35
    const width = vertical ? w : w / 2,
      height = vertical ? h / 2 : h
    const scale = Math.min(width / (3.48 + Math.abs(s.translation) * 1.4), (height - 36) / 3.48)

    if (vertical)
      line(
        ctx,
        [
          { x: 18, y: height },
          { x: w - 18, y: height },
        ],
        C.line,
      )
    else
      line(
        ctx,
        [
          { x: width, y: 12 },
          { x: width, y: h - 12 },
        ],
        C.line,
      )
    for (const [i, model] of [cartesian, radial].entries()) {
      const length = 0.78 / Math.max(...model.forces.map(vNorm), ...model.target.map(vNorm), 0.03)
      const ox = width * (0.5 + (vertical ? 0 : i)),
        oy = height * (0.5 + (vertical ? i : 0)) + 14
      const project = projection(ox, oy, scale, -0.23, 0.24)
      ctx.textAlign = 'center'
      label(
        ctx,
        { x: ox, y: oy - height * 0.5 + 14 },
        i ? '距离网络' : '坐标网络',
        C.ink,
        15,
        '#f9fbff',
        false,
      )
      const projected = points.map(project)
      for (const j of [1, 2]) {
        line(ctx, [projected[0], projected[j]], '#96a8c3', 8)
        line(ctx, [projected[0], projected[j]], '#d6e1f2', 4)
      }
      for (const j of [0, 1, 2].sort((a, b) => projected[a].z - projected[b].z)) {
        const p = projected[j],
          r = Math.max(j ? 8 : 10, scale * (j ? 0.14 : 0.2))
        ctx.setLineDash([4, 4])
        const correct = project(vAdd(points[j], vScale(model.target[j], length)))
        const prediction = project(vAdd(points[j], vScale(model.forces[j], length)))
        arrow(ctx, p, correct, C.muted, 2.2, 8)
        ctx.setLineDash([])
        arrow(ctx, p, prediction, i ? C.green : C.orange, 2.8, 9)
        const fill = ctx.createRadialGradient(p.x - 0.32 * r, p.y - 0.42 * r, 0, p.x, p.y, r)
        fill.addColorStop(0, j ? '#fff' : '#ffb2a1')
        fill.addColorStop(0.5, j ? '#edf4ff' : '#ec614c')
        fill.addColorStop(1, j ? '#c3d5eb' : '#be311f')
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
        ctx.lineWidth = 1.1
        ctx.strokeStyle = j ? '#849bb9' : '#bd3323'
        ctx.stroke()
        ctx.fillStyle = j ? C.ink : '#fff'
        ctx.font = 'bold ' + Math.round(r * 1.1) + 'px sans-serif'
        ctx.fillText(j ? 'H' : 'O', p.x, p.y + r * 0.39)
      }
    }
  })
  return (
    <Frame
      explain={
        '当前坐标网络的力误差为 ' +
        err(cartesian.vectorError) +
        '，距离网络为 ' +
        err(radial.vectorError) +
        '。' +
        (cartesian.vectorError < 1e-10
          ? '当前构型没有暴露误差。尝试绕 Z 轴转 55°，或只做一次平移。'
          : '给坐标网络改变输入方向会改变各个隐单元的响应，而距离特征没有变化。')
      }
      table={() => ({
        columns: [
          'atom_index',
          'x',
          'y',
          'z',
          'xyz_fx',
          'xyz_fy',
          'xyz_fz',
          'xyz_ref_fx',
          'xyz_ref_fy',
          'xyz_ref_fz',
          'dist_fx',
          'dist_fy',
          'dist_fz',
          'dist_ref_fx',
          'dist_ref_fy',
          'dist_ref_fz',
        ],
        rows: points.map((p, i) => [
          i,
          p.x,
          p.y,
          p.z,
          ...[cartesian, radial].flatMap((m) => [m.forces[i], m.target[i]].flatMap((f) => [f.x, f.y, f.z])),
        ]),
      })}
      state={s}
      details={
        '绕 ' +
        s.axis +
        ' 轴旋转 ' +
        s.angle +
        '°，平移 ' +
        s.translation +
        '。坐标网络与距离网络的力误差为 ' +
        err(cartesian.vectorError) +
        ' 与 ' +
        err(radial.vectorError)
      }
      math="F=-\nabla E,\quad Q=\sum_i(F_iF_i^\mathsf T-\tfrac13\|F_i\|^2 I)"
      note={
        <>
          <strong>两个固定权重的小网络</strong>　以水分子形状为例，分别把原子坐标或成对距离送入 4 个 tanh
          隐单元，求和得到能量并解析求导得到力。依次比较能量差、力的均方根误差和无迹二阶矩的 Frobenius
          误差。数值使用任意单位，仅用于检验变换律，不能预测真实分子能量。
        </>
      }
    >
      <Stage
        hint="两图各自缩放箭头。虚线为旋转后的参照，重合时只看到实线。误差按三维向量计算。"
        legend={[
          ['坐标网络', C.orange],
          ['距离网络', C.green],
          ['旋转参照', C.muted],
        ]}
      >
        <canvas ref={canvas} className="molecule" aria-label="水分子刚体变换后的力向量对照，结果列于误差表" />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="旋转轴"
          items={[
            ['x', 'X'],
            ['y', 'Y'],
            ['z', 'Z'],
          ]}
          value={s.axis}
          change={(axis) => set({ axis })}
        />
        <Playback
          label="旋转角"
          max={360}
          suffix="°"
          value={s.angle}
          set={(angle) => set({ angle })}
          duration={12}
        />
        <Range
          label="沿 x 轴平移"
          min={-0.5}
          max={0.5}
          step={0.05}
          value={s.translation}
          change={(translation) => set({ translation })}
        />
        <Range
          label="H–O–H 键角"
          min={80}
          max={155}
          step={0.5}
          value={s.bond}
          display={s.bond + '°'}
          change={(bond) => set({ bond })}
        />
        <table className="errors">
          <caption>与变换前预测的对照</caption>
          <thead>
            <tr>
              <th>误差</th>
              <th>坐标网络</th>
              <th>距离网络</th>
            </tr>
          </thead>
          <tbody>
            {(
              [
                ['能量 ℓ = 0', 'scalarError'],
                ['力 ℓ = 1', 'vectorError'],
                ['张量 ℓ = 2', 'tensorError'],
              ] as const
            ).map(([title, k]) => (
              <tr key={k}>
                <th scope="row">{title}</th>
                <td>{err(cartesian[k])}</td>
                <td>{err(radial[k])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="quick">
          <button onClick={() => set({ angle: 0, translation: 0 })}>原始构型</button>
          <button onClick={() => set({ angle: 0, translation: 0.4 })}>只做平移</button>
        </div>
      </div>
    </Frame>
  )
}
