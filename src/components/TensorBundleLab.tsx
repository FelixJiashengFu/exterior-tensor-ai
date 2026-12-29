import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Play, Pause, RotateCcw } from 'lucide-react';
import {
  Camera3D,
  drawArrow3D,
  evalManifoldPoint,
  MANIFOLDS,
  ManifoldId,
  project3D,
  sampleManifold,
  vAdd,
  vCross,
  vDot,
  vNormalize,
  vScale,
  vSub,
  Vec3,
} from '../lib/math3d';

interface TensorBundleLabProps {
  onAskAI: (prompt: string) => void;
}

export const TensorBundleLab: React.FC<TensorBundleLabProps> = ({ onAskAI }) => {
  const [manifold, setManifold] = useState<ManifoldId>('sphere');
  const [uNorm, setUNorm] = useState(0.32); // 0..1
  const [vNormParam, setVNormParam] = useState(0.42); // 0..1
  const [vecAngle, setVecAngle] = useState(30); // deg
  const [covecAngle, setCovecAngle] = useState(55); // deg
  const [covecDensity, setCovecDensity] = useState(1.25);

  const [showPlane, setShowPlane] = useState(true);
  const [showTangent, setShowTangent] = useState(true);
  const [showCovector, setShowCovector] = useState(true);
  const [showMetric, setShowMetric] = useState(true);
  const [holonomyMode, setHolonomyMode] = useState(false);
  const [holonomyRunning, setHolonomyRunning] = useState(true);
  const [holonomyProgress, setHolonomyProgress] = useState(0.65);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camRef = useRef<Camera3D>({ yaw: 0.72, pitch: 0.36, distance: 4.8, fov: 1.48 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const progressRef = useRef(holonomyProgress);
  progressRef.current = holonomyProgress;

  const meta = MANIFOLDS[manifold];
  const uCoord = meta.uRange[0] + uNorm * (meta.uRange[1] - meta.uRange[0]);
  const vCoord = meta.vRange[0] + vNormParam * (meta.vRange[1] - meta.vRange[0]);

  const sample = useMemo(() => sampleManifold(manifold, uCoord, vCoord), [manifold, uCoord, vCoord]);

  // Compute covector pairing α(v) = |α| * |v| * cos(θ_v - θ_α)
  const pairingValue = useMemo(() => {
    const rad = ((vecAngle - covecAngle) * Math.PI) / 180;
    return covecDensity * 1.0 * Math.cos(rad) * 2.2;
  }, [vecAngle, covecAngle, covecDensity]);

  // Sphere geodesic triangle holonomy angle = solid angle Δφ = 90° (π/2)
  const holonomyDeg = manifold === 'sphere' ? 90 : manifold === 'torus' ? 38 : manifold === 'saddle' ? -42 : 26;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, rect.width);
      const h = Math.max(380, rect.height);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      if (holonomyMode && holonomyRunning) {
        const next = (progressRef.current + 0.0042) % 1;
        progressRef.current = next;
        setHolonomyProgress(next);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const cam = camRef.current;
      const lightDir = vNormalize({ x: 0.45, y: 0.85, z: 0.7 });

      // 1. Draw manifold surface mesh
      const { uSteps, vSteps, uRange, vRange } = meta;
      const quads: Array<{ pts: Array<{ x: number; y: number }>; depth: number; light: number; curv: number }> = [];

      for (let i = 0; i < uSteps; i++) {
        const u0 = uRange[0] + (i / uSteps) * (uRange[1] - uRange[0]);
        const u1 = uRange[0] + ((i + 1) / uSteps) * (uRange[1] - uRange[0]);
        for (let j = 0; j < vSteps; j++) {
          const v0 = vRange[0] + (j / vSteps) * (vRange[1] - vRange[0]);
          const v1 = vRange[0] + ((j + 1) / vSteps) * (vRange[1] - vRange[0]);

          const p00 = evalManifoldPoint(manifold, u0, v0);
          const p10 = evalManifoldPoint(manifold, u1, v0);
          const p11 = evalManifoldPoint(manifold, u1, v1);
          const p01 = evalManifoldPoint(manifold, u0, v1);

          const c00 = project3D(p00, cam, w, h);
          const c10 = project3D(p10, cam, w, h);
          const c11 = project3D(p11, cam, w, h);
          const c01 = project3D(p01, cam, w, h);

          const e1 = vSub(p10, p00);
          const e2 = vSub(p01, p00);
          const n = vNormalize(vCross(e2, e1));
          const light = Math.max(0.15, Math.abs(vDot(n, lightDir)) * 0.72 + 0.28);
          const depth = (c00.depth + c10.depth + c11.depth + c01.depth) * 0.25;
          quads.push({ pts: [c00, c10, c11, c01], depth, light, curv: (i + j) % 2 });
        }
      }

      quads.sort((a, b) => a.depth - b.depth);
      for (const q of quads) {
        ctx.beginPath();
        ctx.moveTo(q.pts[0].x, q.pts[0].y);
        ctx.lineTo(q.pts[1].x, q.pts[1].y);
        ctx.lineTo(q.pts[2].x, q.pts[2].y);
        ctx.lineTo(q.pts[3].x, q.pts[3].y);
        ctx.closePath();

        const alpha = 0.22 + q.light * 0.34;
        ctx.fillStyle =
          manifold === 'saddle'
            ? `rgba(72, 46, 114, ${alpha.toFixed(3)})`
            : manifold === 'landscape'
            ? `rgba(34, 72, 102, ${alpha.toFixed(3)})`
            : `rgba(36, 58, 104, ${alpha.toFixed(3)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(148, 163, 184, ${(0.08 + q.light * 0.13).toFixed(3)})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      if (holonomyMode) {
        // Draw closed geodesic loop on sphere (or parameter loop on other surfaces) and parallel-transported vector
        const loopPts: Vec3[] = [];
        const loopN = 90;
        const getLoopPoint = (s: number): { p: Vec3; vec: Vec3; startVec: Vec3 } => {
          if (manifold === 'sphere') {
            const R = 1.48;
            // Geodesic triangle: North Pole -> Equator(phi=0) -> Equator(phi=pi/2) -> North Pole
            const startVec: Vec3 = { x: 1, y: 0, z: 0 }; // tangent along phi=0 meridian at north pole
            if (s < 1 / 3) {
              const t = s * 3;
              const theta = 0.02 + t * (Math.PI / 2 - 0.02);
              const p: Vec3 = { x: R * Math.sin(theta), y: R * Math.cos(theta), z: 0 };
              // Parallel along meridian phi=0: stays tangent to meridian (cos theta, -sin theta, 0)
              const vec: Vec3 = { x: Math.cos(theta), y: -Math.sin(theta), z: 0 };
              return { p, vec, startVec };
            } else if (s < 2 / 3) {
              const t = (s - 1 / 3) * 3;
              const phi = t * (Math.PI / 2);
              const p: Vec3 = { x: R * Math.cos(phi), y: 0, z: R * Math.sin(phi) };
              // Parallel along equator: stays pointing straight south (0, -1, 0)
              const vec: Vec3 = { x: 0, y: -1, z: 0 };
              return { p, vec, startVec };
            } else {
              const t = (s - 2 / 3) * 3;
              const theta = Math.PI / 2 - t * (Math.PI / 2 - 0.02);
              const p: Vec3 = { x: 0, y: R * Math.cos(theta), z: R * Math.sin(theta) };
              // Going up meridian phi=pi/2: parallel vector stays tangent to meridian pointing south: (0, -sin theta, cos theta)
              // At theta -> 0 (North Pole), it arrives pointing along (0, 0, +1) — rotated 90° from (1, 0, 0)!
              const vec: Vec3 = { x: 0, y: -Math.sin(theta), z: Math.cos(theta) };
              return { p, vec, startVec };
            }
          } else {
            // Closed loop in (u, v) parameter space with accumulated Gauss-Bonnet holonomy angle
            const angle = s * Math.PI * 2;
            const cu = (meta.uRange[0] + meta.uRange[1]) * 0.5;
            const cv = (meta.vRange[0] + meta.vRange[1]) * 0.5;
            const ru = (meta.uRange[1] - meta.uRange[0]) * 0.22;
            const rv = (meta.vRange[1] - meta.vRange[0]) * 0.22;
            const u = cu + ru * Math.cos(angle);
            const v = cv + rv * Math.sin(angle);
            const sm = sampleManifold(manifold, u, v);
            const rotRad = s * ((holonomyDeg * Math.PI) / 180);
            const vec = vAdd(vScale(sm.t1, Math.cos(rotRad)), vScale(sm.t2, Math.sin(rotRad)));
            const sm0 = sampleManifold(manifold, cu + ru, cv);
            return { p: vAdd(sm.p, vScale(sm.normal, 0.04)), vec, startVec: sm0.t1 };
          }
        };

        for (let k = 0; k <= loopN; k++) {
          loopPts.push(getLoopPoint(k / loopN).p);
        }

        // Draw loop path
        ctx.beginPath();
        loopPts.forEach((pt, idx) => {
          const pr = project3D(pt, cam, w, h);
          if (idx === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        });
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Draw ghost trail of parallel-transported vectors
        const prog = progressRef.current;
        for (let step = 0; step <= 14; step++) {
          const s = (step / 14) * prog;
          const st = getLoopPoint(s);
          drawArrow3D(
            ctx,
            st.p,
            vAdd(st.p, vScale(st.vec, 0.45)),
            cam,
            w,
            h,
            'rgba(56, 189, 248, 0.32)',
            1.6,
            6
          );
        }

        // Draw start reference vector in Amber at origin of loop
        const startState = getLoopPoint(0);
        drawArrow3D(ctx, startState.p, vAdd(startState.p, vScale(startState.startVec, 0.72)), cam, w, h, '#fbbf24', 2.6, 9);
        const startTip = project3D(vAdd(startState.p, vScale(startState.startVec, 0.82)), cam, w, h);
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('初始向量 v₀', startTip.x + 5, startTip.y);

        // Draw active transported vector in bright Cyan
        const curState = getLoopPoint(prog);
        drawArrow3D(ctx, curState.p, vAdd(curState.p, vScale(curState.vec, 0.72)), cam, w, h, '#38bdf8', 3.2, 11);
        const curPt = project3D(curState.p, cam, w, h);
        ctx.beginPath();
        ctx.arc(curPt.x, curPt.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Highlight holonomy angle near end of loop
        if (prog > 0.86) {
          const tipEnd = project3D(vAdd(curState.p, vScale(curState.vec, 0.84)), cam, w, h);
          ctx.fillStyle = '#fb7185';
          ctx.font = '700 12px "JetBrains Mono", monospace';
          ctx.fillText(`和乐旋转 Δθ = ${holonomyDeg > 0 ? '+' : ''}${holonomyDeg}°`, tipEnd.x + 6, tipEnd.y - 6);
        }
      } else {
        // Fiber inspection mode at point p(u, v)
        const pLift = vAdd(sample.p, vScale(sample.normal, 0.035));

        // Tangent plane T_pM
        if (showPlane) {
          const half = 0.68;
          const corners: Vec3[] = [
            vAdd(pLift, vAdd(vScale(sample.t1, -half), vScale(sample.t2, -half))),
            vAdd(pLift, vAdd(vScale(sample.t1, half), vScale(sample.t2, -half))),
            vAdd(pLift, vAdd(vScale(sample.t1, half), vScale(sample.t2, half))),
            vAdd(pLift, vAdd(vScale(sample.t1, -half), vScale(sample.t2, half))),
          ];
          const pc = corners.map((c) => project3D(c, cam, w, h));
          ctx.beginPath();
          ctx.moveTo(pc[0].x, pc[0].y);
          ctx.lineTo(pc[1].x, pc[1].y);
          ctx.lineTo(pc[2].x, pc[2].y);
          ctx.lineTo(pc[3].x, pc[3].y);
          ctx.closePath();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.11)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 1.3;
          ctx.stroke();

          // Local coordinate basis e_u, e_v faint axes
          const pU = project3D(vAdd(pLift, vScale(sample.t1, 0.65)), cam, w, h);
          const pV = project3D(vAdd(pLift, vScale(sample.t2, 0.65)), cam, w, h);
          const p0 = project3D(pLift, cam, w, h);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(pU.x, pU.y);
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(pV.x, pV.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Metric tensor (0,2) Tissot unit ellipse g(v, v) = const
        if (showMetric) {
          const segs = 40;
          ctx.beginPath();
          const scaleU = 0.36 / Math.sqrt(Math.max(0.25, sample.g11));
          const scaleV = 0.36 / Math.sqrt(Math.max(0.25, sample.g22));
          for (let k = 0; k <= segs; k++) {
            const ang = (k / segs) * Math.PI * 2;
            const pt = vAdd(
              pLift,
              vAdd(vScale(sample.eu, Math.cos(ang) * scaleU), vScale(sample.ev, Math.sin(ang) * scaleV))
            );
            const pr = project3D(pt, cam, w, h);
            if (k === 0) ctx.moveTo(pr.x, pr.y);
            else ctx.lineTo(pr.x, pr.y);
          }
          ctx.closePath();
          ctx.fillStyle = 'rgba(167, 139, 250, 0.14)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(167, 139, 250, 0.82)';
          ctx.lineWidth = 1.7;
          ctx.stroke();
        }

        // Covector 1-form stack α ∈ T*_pM (Amber oriented parallel level hyperplanes)
        if (showCovector) {
          const rad = (covecAngle * Math.PI) / 180;
          const aDir = vAdd(vScale(sample.t1, Math.cos(rad)), vScale(sample.t2, Math.sin(rad)));
          const aPerp = vAdd(vScale(sample.t1, -Math.sin(rad)), vScale(sample.t2, Math.cos(rad)));
          const spacing = 0.24 / covecDensity;
          const count = Math.min(6, Math.floor(0.6 / spacing));

          for (let k = -count; k <= count; k++) {
            const offset = k * spacing;
            const lineA = vAdd(pLift, vAdd(vScale(aDir, offset), vScale(aPerp, -0.56)));
            const lineB = vAdd(pLift, vAdd(vScale(aDir, offset), vScale(aPerp, 0.56)));
            const pa = project3D(lineA, cam, w, h);
            const pb = project3D(lineB, cam, w, h);
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.strokeStyle = k === 0 ? 'rgba(251, 191, 36, 0.95)' : 'rgba(251, 191, 36, 0.54)';
            ctx.lineWidth = k === 0 ? 2 : 1.25;
            ctx.stroke();
          }
          // Orientation tick showing positive increasing direction of α
          drawArrow3D(ctx, pLift, vAdd(pLift, vScale(aDir, 0.34)), cam, w, h, '#fbbf24', 1.8, 6);
        }

        // Contravariant tangent vector v ∈ T_pM (Cyan)
        if (showTangent) {
          const rad = (vecAngle * Math.PI) / 180;
          const vDir = vAdd(vScale(sample.t1, Math.cos(rad)), vScale(sample.t2, Math.sin(rad)));
          const tip = vAdd(pLift, vScale(vDir, 0.72));
          drawArrow3D(ctx, pLift, tip, cam, w, h, '#38bdf8', 3.1, 11);
          const pTip = project3D(vAdd(pLift, vScale(vDir, 0.84)), cam, w, h);
          ctx.font = '600 12px "JetBrains Mono", monospace';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('v ∈ T_pM', pTip.x + 5, pTip.y + 4);
        }

        // Base point p
        const pp = project3D(pLift, cam, w, h);
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      ctx.restore();
      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [
    manifold,
    meta,
    sample,
    vecAngle,
    covecAngle,
    covecDensity,
    showPlane,
    showTangent,
    showCovector,
    showMetric,
    holonomyMode,
    holonomyRunning,
    holonomyDeg,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    camRef.current.yaw += dx * 0.008;
    camRef.current.pitch = Math.max(-1.2, Math.min(1.2, camRef.current.pitch + dy * 0.008));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="lab-frame">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-pill">LAB 01 · TENSOR BUNDLE</span>
          <h3 className="lab-title">3D 纤维丛、张量截面与平行移动和乐探索器</h3>
        </div>
        <button
          type="button"
          className="lab-ask-ai-btn"
          onClick={() =>
            onAskAI(
              `我正在「3D 张量丛探索器」查看${meta.name}（高斯曲率 K=${sample.curvature.toFixed(
                2
              )}），当前模式为「${
                holonomyMode ? `平行移动与和乐（Δθ=${holonomyDeg}°）` : `局域纤维配对 α(v)=${pairingValue.toFixed(2)}`
              }」。请结合 Gauge Equivariant CNN 或几何深度学习给我讲解这背后的直觉！`
            )
          }
        >
          <Sparkles size={14} /> 问 AI 导师解读当前状态
        </button>
      </div>

      <div className="lab-body">
        <div className="lab-canvas-wrap">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ cursor: 'grab' }}
          />
          <div className="canvas-hint">拖拽画面旋转 3D 流形 · 滑动右侧坐标移动底点 p ∈ M</div>
        </div>

        <div className="lab-controls">
          <div className="control-group">
            <div className="control-label">
              <span>底流形 M (Base Manifold)</span>
              <span className="control-value">K = {sample.curvature >= 0 ? '+' : ''}{sample.curvature.toFixed(2)}</span>
            </div>
            <div className="seg-group">
              {(Object.keys(MANIFOLDS) as ManifoldId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${manifold === id ? 'active' : ''}`}
                  onClick={() => setManifold(id)}
                >
                  {MANIFOLDS[id].name}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>观察模式</span>
            </div>
            <div className="seg-group">
              <button
                type="button"
                className={`seg-btn ${!holonomyMode ? 'active' : ''}`}
                onClick={() => setHolonomyMode(false)}
              >
                局域纤维 T_pM / T*_pM
              </button>
              <button
                type="button"
                className={`seg-btn ${holonomyMode ? 'active-rose' : ''}`}
                onClick={() => setHolonomyMode(true)}
              >
                平行移动与和乐 (曲率)
              </button>
            </div>
          </div>

          {!holonomyMode ? (
            <>
              <div className="control-group">
                <div className="control-label">
                  <span>底点坐标 u / v</span>
                  <span className="control-value">
                    ({uCoord.toFixed(2)}, {vCoord.toFixed(2)})
                  </span>
                </div>
                <input
                  type="range"
                  className="lab-slider"
                  min={0}
                  max={1}
                  step={0.01}
                  value={uNorm}
                  onChange={(e) => setUNorm(Number(e.target.value))}
                />
                <input
                  type="range"
                  className="lab-slider"
                  min={0}
                  max={1}
                  step={0.01}
                  value={vNormParam}
                  onChange={(e) => setVNormParam(Number(e.target.value))}
                />
              </div>

              <div className="control-group">
                <div className="control-label">
                  <span>切向量 v 方向 / 1-形式 α 方向</span>
                  <span className="control-value">
                    {vecAngle}° / {covecAngle}°
                  </span>
                </div>
                <input
                  type="range"
                  className="lab-slider"
                  min={0}
                  max={360}
                  value={vecAngle}
                  onChange={(e) => setVecAngle(Number(e.target.value))}
                />
                <input
                  type="range"
                  className="lab-slider"
                  min={0}
                  max={360}
                  value={covecAngle}
                  onChange={(e) => setCovecAngle(Number(e.target.value))}
                />
              </div>

              <div className="control-group">
                <div className="control-label">
                  <span>1-形式 α 密度（层片疏密 = 梯度大小）</span>
                  <span className="control-value">|α| = {covecDensity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  className="lab-slider"
                  min={0.5}
                  max={2.4}
                  step={0.05}
                  value={covecDensity}
                  onChange={(e) => setCovecDensity(Number(e.target.value))}
                />
              </div>

              <div className="toggle-chip-grid">
                <button
                  type="button"
                  className={`toggle-chip ${showPlane ? 'on' : ''}`}
                  onClick={() => setShowPlane((v) => !v)}
                >
                  <span className="legend-dot" style={{ background: '#38bdf8' }} /> 切平面 T_pM
                </button>
                <button
                  type="button"
                  className={`toggle-chip ${showTangent ? 'on' : ''}`}
                  onClick={() => setShowTangent((v) => !v)}
                >
                  <span className="legend-dot" style={{ background: '#0ea5e9' }} /> 切向量 v
                </button>
                <button
                  type="button"
                  className={`toggle-chip ${showCovector ? 'on' : ''}`}
                  onClick={() => setShowCovector((v) => !v)}
                >
                  <span className="legend-dot" style={{ background: '#fbbf24' }} /> 1-形式 α
                </button>
                <button
                  type="button"
                  className={`toggle-chip ${showMetric ? 'on' : ''}`}
                  onClick={() => setShowMetric((v) => !v)}
                >
                  <span className="legend-dot" style={{ background: '#a78bfa' }} /> 度量椭圆 g
                </button>
              </div>
            </>
          ) : (
            <div className="control-group">
              <div className="control-label">
                <span>闭合回路平行移动进度</span>
                <span className="control-value">{Math.round(holonomyProgress * 100)}%</span>
              </div>
              <input
                type="range"
                className="lab-slider"
                min={0}
                max={1}
                step={0.005}
                value={holonomyProgress}
                onChange={(e) => {
                  setHolonomyRunning(false);
                  setHolonomyProgress(Number(e.target.value));
                }}
              />
              <div className="seg-group" style={{ marginTop: '0.35rem' }}>
                <button
                  type="button"
                  className="seg-btn active-rose"
                  onClick={() => setHolonomyRunning((r) => !r)}
                >
                  {holonomyRunning ? <Pause size={13} style={{ verticalAlign: -2 }} /> : <Play size={13} style={{ verticalAlign: -2 }} />}{' '}
                  {holonomyRunning ? '暂停动画' : '继续移动'}
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  onClick={() => {
                    setHolonomyProgress(0);
                    setHolonomyRunning(true);
                  }}
                >
                  <RotateCcw size={13} style={{ verticalAlign: -2 }} /> 重放
                </button>
              </div>
            </div>
          )}

          <div className="lab-readout">
            <div className="lab-readout-row">
              <span>对偶配对 α(v)（穿过层数）</span>
              <strong style={{ color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                {pairingValue >= 0 ? '+' : ''}
                {pairingValue.toFixed(2)}
              </strong>
            </div>
            <div className="lab-readout-row">
              <span>诱导度量 (g₁₁, g₁₂, g₂₂)</span>
              <span style={{ color: '#a78bfa', fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}>
                ({sample.g11.toFixed(2)}, {sample.g12.toFixed(2)}, {sample.g22.toFixed(2)})
              </span>
            </div>
            {holonomyMode && (
              <div className="lab-readout-row">
                <span>闭环和乐角 Δθ = ∬ K dA</span>
                <strong style={{ color: '#fb7185', fontFamily: 'var(--font-mono)' }}>
                  {holonomyDeg > 0 ? '+' : ''}
                  {holonomyDeg}°
                </strong>
              </div>
            )}
            <div className="lab-readout-note">
              <strong style={{ color: '#c4b5fd' }}>AI 几何联系：</strong>
              {holonomyMode
                ? '在弯曲网格/球面上，特征向量沿不同路径传输会转过不同角度 Δθ！因此 Gauge Equivariant CNN 必须用平行移动算子对齐邻域切空间后才能做卷积。'
                : meta.aiNote}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
