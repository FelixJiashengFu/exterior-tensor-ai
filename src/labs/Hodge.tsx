import { useMemo } from 'react'
import { useCanvas } from '../lib/canvas'
import { buildSimplicialMesh, decompose } from '../lib/hodge'
import { arrow, dot, label, line, type Pt } from '../lib/plot'
import { Frame, Reading, SelectGroup, Stage, Toggle, colors as C, useSettings } from './tools'

const inks = { total: C.blue, exact: C.green, coexact: C.violet, harmonic: C.orange }
export default function Hodge() {
  const [s, set] = useSettings({
    hole: true,
    signal: ['mixed', 'gradient', 'curl', 'harmonic'],
    layer: ['total', 'exact', 'coexact', 'harmonic'],
    n: ['8', '4', '12'],
  })
  const mesh = useMemo(() => buildSimplicialMesh(s.hole, Number(s.n)), [s.hole, s.n])
  const d = useMemo(() => decompose(mesh, s.signal), [mesh, s.signal])
  const values = s.layer === 'total' ? d.omega : d[s.layer]
  const canvas = useCanvas((ctx, w, h) => {
    const unit = (Math.min(w, h) - 45) / 2.2
    const pos = (p: Pt) => ({ x: w / 2 + p.x * unit, y: h / 2 - p.y * unit })
    const coords = mesh.verts.map(pos)
    const max = Math.max(...values.map(Math.abs), 0.00001)
    const peak = Math.max(...d.psi.map(Math.abs), 0.00001)
    mesh.faces.forEach(([a, b, c], i) => {
      const color = d.psi[i] > 0 ? '83,40,191' : '50,146,151'
      const alpha = s.layer === 'coexact' ? Math.abs(d.psi[i] / peak) * 0.32 : 0.035
      line(ctx, [coords[a], coords[b], coords[c]], C.line, 0.8, 'rgba(' + color + ',' + alpha + ')', true)
    })
    mesh.edges.forEach(([i, j], k) => {
      const f = values[k],
        m = Math.abs(f) / max
      if (m < 0.025) return
      const a = coords[f > 0 ? i : j],
        b = coords[f > 0 ? j : i],
        color = inks[s.layer]
      ctx.globalAlpha = 0.35 + 0.65 * m
      const w = 0.7 + 2.8 * m
      line(ctx, [a, b], color, w)
      const dx = b.x - a.x,
        dy = b.y - a.y
      arrow(
        ctx,
        a,
        { x: a.x + 0.61 * dx, y: a.y + 0.61 * dy },
        color,
        w,
        Math.min(5 + 4 * m, Math.hypot(dx, dy) * 0.28),
      )
      ctx.globalAlpha = 1
    })
    for (const p of coords) dot(ctx, p, Number(s.n) > 8 ? 1.85 : 2.65, C.ink, 'white', 0.8)
    ctx.textAlign = 'center'
    if (s.hole) label(ctx, { x: w / 2, y: h / 2 + 6 }, '孔洞 · b₁ = ' + d.betti, C.ink, 14, 'white', false)
    else if (s.layer === 'harmonic')
      label(ctx, { x: w / 2, y: h / 2 + 6 }, '调和分量为零', C.ink, 15, 'white', false)
  })
  const percentages = [d.pctExact, d.pctCoexact, d.pctHarm].map((x) => x.toFixed(2) + '%')
  return (
    <Frame
      explain={
        '当前第一贝蒂数为 ' +
        d.betti +
        '，调和能量占比为 ' +
        percentages[2] +
        '。' +
        (!s.hole
          ? '网格没有孔洞，调和空间维数为零。'
          : d.pctHarm < 0.001
            ? '存在孔洞只说明调和空间非零，输入信号未必投影到这个空间。'
            : '输入信号在不可缩回路上留下了调和分量。')
      }
      table={() => ({
        columns: ['from', 'to', 'x0', 'y0', 'x1', 'y1', 'omega', 'gradient', 'coexact', 'harmonic'],
        rows: mesh.edges.map(([a, b], i) => [
          a,
          b,
          mesh.verts[a].x,
          mesh.verts[a].y,
          mesh.verts[b].x,
          mesh.verts[b].y,
          d.omega[i],
          d.exact[i],
          d.coexact[i],
          d.harmonic[i],
        ]),
      })}
      state={s}
      details={
        mesh.verts.length +
        ' 个顶点，' +
        mesh.edges.length +
        ' 条边，' +
        mesh.faces.length +
        ' 个面，梯度、旋度、调和能量 ' +
        percentages.join(' / ')
      }
      math="\omega=B_1^\mathsf T\phi+B_2\psi+h,\qquad B_1B_2=0"
      note={
        <>
          <strong>边信号的正交分解</strong>
          　用边中点采样近似线积分，按标准离散内积做投影。共轭梯度法分别求解点势与面势，剩余分量应同时满足 B₁h
          = 0 和 B₂ᵀh = 0。硬约束 B₁B₂ = 0 使旋度分量在节点的净流入为零。
        </>
      }
    >
      <Stage
        hint="箭头方向表示正负，粗细按当前视图的最大值缩放。不同视图请比较能量占比。"
        legend={[
          ['原始', C.blue],
          ['梯度', C.green],
          ['旋度', C.violet],
          ['调和', C.orange],
        ]}
      >
        <canvas ref={canvas} aria-label={'三角网格上的有向边流，第一贝蒂数为 ' + d.betti} />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="输入信号"
          value={s.signal}
          items={[
            ['mixed', '混合'],
            ['gradient', '势流'],
            ['curl', '漩涡'],
            ['harmonic', '绕行'],
          ]}
          change={(signal) => set({ signal })}
        />
        <SelectGroup
          label="观察分量"
          value={s.layer}
          items={[
            ['total', '原始'],
            ['exact', '梯度'],
            ['coexact', '旋度'],
            ['harmonic', '调和'],
          ]}
          change={(layer) => set({ layer })}
        />
        <SelectGroup
          label="方格剖分"
          value={s.n}
          items={[
            ['4', '4 × 4'],
            ['8', '8 × 8'],
            ['12', '12 × 12'],
          ]}
          change={(n) => set({ n })}
        />
        <Toggle label={'挖去中心区域 · b₁ = ' + d.betti} active={s.hole} change={(hole) => set({ hole })} />
        <div className="energy-bar" aria-hidden="true">
          {[C.green, C.violet, C.orange].map((color, i) => (
            <i key={color} style={{ width: percentages[i], background: color }} />
          ))}
        </div>
        <Reading
          items={[
            ['调和能量', percentages[2]],
            ['梯度能量', percentages[0]],
            ['旋度能量', percentages[1]],
            ['旋度分量净流入范数', d.divResidual.toExponential(2)],
            ['调和残差', d.harmonicResidual.toExponential(2)],
          ]}
        />
        <p className="small-note">
          {mesh.verts.length} 个顶点，{mesh.edges.length} 条边，{mesh.faces.length} 个三角形。能量相对误差为{' '}
          {d.energyResidual.toExponential(2)}。
        </p>
      </div>
    </Frame>
  )
}
