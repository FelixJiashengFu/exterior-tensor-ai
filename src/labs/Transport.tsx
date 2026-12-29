import { useMemo } from 'react'
import { useCanvas, useOrbit } from '../lib/canvas'
import { MANIFOLDS, vAdd, vScale } from '../lib/math3d'
import { arrow, dot, line, projection, surfaceMesh } from '../lib/plot'
import { transportLoop } from '../lib/transport'
import {
  Frame,
  Playback,
  Range,
  Reading,
  SelectGroup,
  Stage,
  Toggle,
  colors as C,
  format,
  useSettings,
} from './tools'
import { surfaces } from './Bundle'

export default function Transport() {
  const [s, set] = useSettings({
    surface: ['sphere', 'torus', 'saddle', 'landscape'],
    size: [90, 20, 130, 1],
    t: [100, 0, 100, 1],
    inside: false,
    trail: true,
  })
  const sphere = s.surface === 'sphere'
  const result = useMemo(() => transportLoop(s.surface, s.size, s.inside), [s.surface, s.size, s.inside])
  const { view, controls } = useOrbit(0.63, 0.5)
  const canvas = useCanvas((ctx, w, h) => {
    const project = projection(w / 2, h * 0.53, Math.min(w, h) / 4.38, view.yaw, view.pitch)
    surfaceMesh(ctx, project, s.surface)
    const { points } = result
    const path = points.map((pt) => project(pt.p)),
      end = Math.round(((points.length - 1) * s.t) / 100)
    ctx.setLineDash([5, 4])
    line(ctx, path, '#657087', 2)
    ctx.setLineDash([])
    const segment = path.slice(0, end + 1)
    line(ctx, segment, '#fff', 5)
    line(ctx, segment, C.orange, 2.8)
    const draw = (i: number, color: string, scale: number, lw: number) => {
      const pt = points[i]
      arrow(ctx, path[i], project(vAdd(pt.p, vScale(pt.vec, scale))), color, lw, lw * 3 + 2)
    }
    if (s.trail) for (let i = 40; i < end - 9; i += 40) draw(i, '#0c5b81a0', 0.43, 1.65)
    draw(0, C.violet, 0.83, 3.4)
    dot(ctx, path[0], 5, C.violet, 'white')
    draw(end, C.green, 0.85, 3.4)
    dot(ctx, path[end], 5, C.orange, 'white')
  })
  return (
    <Frame
      explain={
        '你选择了' +
        MANIFOLDS[s.surface].name +
        '。沿路径逐段移动得到 ' +
        format(result.angle, 2) +
        '°，曲率积分给出 ' +
        format(result.integral, 2) +
        '°。' +
        (Math.abs(result.angle - result.integral) > 180
          ? '两者相差近乎一整圈，换算到同一角度区间即可比较。'
          : '取模后相差 ' + format(result.error, 4) + '°，这反映了离散逼近的精度。')
      }
      table={() => ({
        columns: ['progress', 'x', 'y', 'z', 'nx', 'ny', 'nz', 'vx', 'vy', 'vz'],
        rows: result.points.map(({ p, n, vec }, i) => [
          i / (result.points.length - 1),
          p.x,
          p.y,
          p.z,
          n.x,
          n.y,
          n.z,
          vec.x,
          vec.y,
          vec.z,
        ]),
      })}
      state={{ ...s, ...view }}
      details={
        MANIFOLDS[s.surface].name +
        '，闭路转角 ' +
        format(result.angle, 2) +
        '°，曲率积分 ' +
        format(result.integral, 2) +
        '°'
      }
      math="\Delta\theta\equiv \iint_D K\,\mathrm dA\pmod{2\pi}"
      note={
        <>
          <strong>{sphere ? '球面的三条大圆弧' : '参数域中的圆形回路'}</strong>　
          {sphere
            ? '两条经线和赤道围出球面三角形。面积等于半径平方乘以经度差（弧度），所以和乐角正好等于经度差。'
            : '沿参数圆逐步对齐相邻法向。再用极坐标中点求积，独立估算曲率在区域上的积分。'}{' '}
          转角取主值，差值按 360° 取模。这里展示整圈结果，进度只改变向量当前的位置。
        </>
      }
    >
      <Stage
        hint="拖动或按方向键旋转。播放一圈后，比较起点处的两支箭头。"
        legend={[
          ['初始向量', C.violet],
          ['移动向量', C.green],
          ['已走路径', C.orange],
        ]}
      >
        <canvas ref={canvas} {...controls} aria-label="闭路平行移动，紫色为初始向量，绿色为当前向量" />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="选择曲面"
          value={s.surface}
          items={surfaces}
          change={(surface) => set({ surface })}
        />
        <Range
          label={sphere ? '两条经线的夹角' : '参数圆半径'}
          min={20}
          max={130}
          value={s.size}
          display={sphere ? s.size + '°' : format(s.size / 100, 2)}
          change={(size) => set({ size })}
        />
        <Playback value={s.t} set={(t) => set({ t })} label="沿回路移动" />
        <Toggle label="显示向量轨迹" active={s.trail} change={(trail) => set({ trail })} />
        {s.surface === 'torus' && (
          <Toggle label="将回路移至环面内圈" active={s.inside} change={(inside) => set({ inside })} />
        )}
        <Reading
          items={[
            ['一圈转角 Δθ', format(result.angle, 2) + '°'],
            ['曲率积分', format(result.integral, 2) + '°'],
            ['角度差（取模）', format(result.error, 4) + '°'],
          ]}
        />
        <p className="small-note">
          {sphere
            ? '选择 90°，再把夹角减半，观察转角如何变化。'
            : '对齐 720 段相邻法向。积分使用 48 × 80 个采样点，结果含离散误差。'}
        </p>
      </div>
    </Frame>
  )
}
