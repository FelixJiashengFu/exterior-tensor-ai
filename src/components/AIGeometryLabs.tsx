import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Play, Pause, RotateCcw } from 'lucide-react';
import { Camera3D, drawArrow3D, project3D, rotatePoint, vAdd, vScale, Vec3 } from '../lib/math3d';

interface AIGeometryLabsProps {
  onAskAI: (prompt: string) => void;
}

type AILabTab = 'natural-grad' | 'hodge-dec' | 'equivariant-tfn';

/* ============================================================================
 * SUB-LAB A: Natural Gradient vs Vanilla Gradient (T*Θ vs TΘ)
 * ========================================================================== */
const NaturalGradientLab: React.FC<{ onAskAI: (p: string) => void }> = ({ onAskAI }) => {
  const [kappa, setKappa] = useState(14); // Condition number / anisotropy
  const [angleDeg, setAngleDeg] = useState(28);
  const [lr, setLr] = useState(0.11);
  const [startPt, setStartPt] = useState({ x: -1.85, y: 1.25 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const sim = useMemo(() => {
    const phi = (angleDeg * Math.PI) / 180;
    const c = Math.cos(phi);
    const s = Math.sin(phi);

    // Metric / Hessian G = R^T diag(1, kappa) R
    const g11 = c * c + kappa * s * s;
    const g12 = (1 - kappa) * c * s;
    const g22 = s * s + kappa * c * c;
    const det = g11 * g22 - g12 * g12;
    const inv11 = g22 / det;
    const inv12 = -g12 / det;
    const inv22 = g11 / det;

    const loss = (x: number, y: number) => 0.5 * (g11 * x * x + 2 * g12 * x * y + g22 * y * y);
    const grad = (x: number, y: number): [number, number] => [g11 * x + g12 * y, g12 * x + g22 * y];

    // Vanilla GD: θ <- θ - η * dL  (treats covector dL blindly as tangent vector!)
    const gdPath: Array<{ x: number; y: number }> = [{ ...startPt }];
    let gx = startPt.x;
    let gy = startPt.y;
    for (let i = 0; i < 36; i++) {
      const [dx, dy] = grad(gx, gy);
      gx -= lr * dx;
      gy -= lr * dy;
      if (Math.hypot(gx, gy) > 12) break;
      gdPath.push({ x: gx, y: gy });
    }

    // Natural Gradient: θ <- θ - η_nat * G^{-1} dL  (raises index via metric g^{-1}: T*Θ -> TΘ)
    const natLr = Math.min(0.85, lr * 3.2);
    const natPath: Array<{ x: number; y: number }> = [{ ...startPt }];
    let nx = startPt.x;
    let ny = startPt.y;
    for (let i = 0; i < 18; i++) {
      const [dx, dy] = grad(nx, ny);
      const vx = inv11 * dx + inv12 * dy;
      const vy = inv12 * dx + inv22 * dy;
      nx -= natLr * vx;
      ny -= natLr * vy;
      natPath.push({ x: nx, y: ny });
    }

    const startGrad = grad(startPt.x, startPt.y);
    const startNat: [number, number] = [
      inv11 * startGrad[0] + inv12 * startGrad[1],
      inv12 * startGrad[0] + inv22 * startGrad[1],
    ];

    const gdFinalLoss = loss(gdPath[gdPath.length - 1].x, gdPath[gdPath.length - 1].y);
    const natFinalLoss = loss(natPath[natPath.length - 1].x, natPath[natPath.length - 1].y);
    const gdDiverged = gdPath.length < 36;

    return {
      g11,
      g12,
      g22,
      phi,
      gdPath,
      natPath,
      startGrad,
      startNat,
      gdFinalLoss,
      natFinalLoss,
      gdDiverged,
    };
  }, [kappa, angleDeg, lr, startPt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width);
    const h = Math.max(390, rect.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const scale = Math.min(w, h) * 0.21;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const toScreen = (x: number, y: number) => ({ x: cx + x * scale, y: cy - y * scale });

    // Draw loss contours L(θ) = const
    const levels = [0.2, 0.6, 1.4, 2.8, 5.2, 9.0, 15.0, 24.0];
    const c = Math.cos(sim.phi);
    const s = Math.sin(sim.phi);
    for (const lv of levels) {
      const a = Math.sqrt(2 * lv);
      const b = Math.sqrt((2 * lv) / kappa);
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * Math.PI * 2;
        const u = a * Math.cos(t);
        const v = b * Math.sin(t);
        const x = c * u + s * v;
        const y = -s * u + c * v;
        const p = toScreen(x, y);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Optimum cross at (0, 0)
    const o = toScreen(0, 0);
    ctx.beginPath();
    ctx.arc(o.x, o.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#34d399';
    ctx.fill();
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#34d399';
    ctx.fillText('θ* (最优点)', o.x + 8, o.y + 4);

    // Local Fisher metric unit ellipse centered at startPt
    const sp = toScreen(startPt.x, startPt.y);
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) {
      const t = (i / 50) * Math.PI * 2;
      const u = 0.65 * Math.cos(t);
      const v = (0.65 / Math.sqrt(kappa)) * Math.sin(t);
      const x = startPt.x + c * u + s * v;
      const y = startPt.y - s * u + c * v;
      const p = toScreen(x, y);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(167, 139, 250, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw local covector dL parallel stack around startPt (Amber!)
    const [gx0, gy0] = sim.startGrad;
    const gMag = Math.hypot(gx0, gy0);
    if (gMag > 1e-4) {
      const ux = gx0 / gMag;
      const uy = gy0 / gMag;
      const tx = -uy;
      const ty = ux;
      for (let k = -2; k <= 2; k++) {
        const off = k * 0.11;
        const pA = toScreen(startPt.x + ux * off - tx * 0.45, startPt.y + uy * off - ty * 0.45);
        const pB = toScreen(startPt.x + ux * off + tx * 0.45, startPt.y + uy * off + ty * 0.45);
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.strokeStyle = k === 0 ? 'rgba(251, 191, 36, 0.92)' : 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = k === 0 ? 1.8 : 1.1;
        ctx.stroke();
      }
    }

    // Draw Vanilla GD path (Rose)
    ctx.beginPath();
    sim.gdPath.forEach((pt, idx) => {
      const p = toScreen(pt.x, pt.y);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    sim.gdPath.forEach((pt, idx) => {
      if (idx > 14 && idx % 2 === 1) return;
      const p = toScreen(pt.x, pt.y);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = '#fb7185';
      ctx.fill();
    });

    // Draw Natural Gradient path (Cyan)
    ctx.beginPath();
    sim.natPath.forEach((pt, idx) => {
      const p = toScreen(pt.x, pt.y);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.0;
    ctx.stroke();
    sim.natPath.forEach((pt) => {
      const p = toScreen(pt.x, pt.y);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
    });

    // Start point marker
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.font = '600 11.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('θ₀ (点击画布移动起点)', sp.x + 10, sp.y - 10);

    // Legend overlay
    ctx.fillStyle = 'rgba(11, 16, 27, 0.8)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(14, 14, 245, 72, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 11px "Inter", sans-serif';
    ctx.fillStyle = '#fb7185';
    ctx.fillText('● 朴素梯度下降: θ - η·dL (误把余切当切向量)', 24, 34);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('● 自然梯度下降: θ - η·g⁻¹dL (度量升指标)', 24, 54);
    ctx.fillStyle = '#a78bfa';
    ctx.fillText('○ 紫椭圆 = Fisher 度量球 · 琥珀线 = dL 层片', 24, 74);

    ctx.restore();
  }, [sim, kappa, startPt]);

  const handleCanvasClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = Math.min(rect.width, rect.height) * 0.21;
    const x = (e.clientX - rect.left - rect.width * 0.5) / scale;
    const y = -(e.clientY - rect.top - rect.height * 0.5) / scale;
    setStartPt({
      x: Number(Math.max(-2.3, Math.min(2.3, x)).toFixed(2)),
      y: Number(Math.max(-1.8, Math.min(1.8, y)).toFixed(2)),
    });
  };

  return (
    <div className="lab-body">
      <div className="lab-canvas-wrap">
        <canvas ref={canvasRef} onPointerDown={handleCanvasClick} style={{ cursor: 'crosshair' }} />
        <div className="canvas-hint">点击损失面任意位置放置初始参数 θ₀ · 观察余切向量与自然梯度的巨大差异</div>
      </div>

      <div className="lab-controls">
        <div className="control-group">
          <div className="control-label">
            <span>度量条件数 κ (损失峡谷各向异性)</span>
            <span className="control-value">κ = {kappa}</span>
          </div>
          <input
            type="range"
            className="lab-slider"
            min={2}
            max={30}
            step={1}
            value={kappa}
            onChange={(e) => setKappa(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>参数耦合旋转角 φ</span>
            <span className="control-value">{angleDeg}°</span>
          </div>
          <input
            type="range"
            className="lab-slider"
            min={-75}
            max={75}
            step={1}
            value={angleDeg}
            onChange={(e) => setAngleDeg(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>学习率 η</span>
            <span className="control-value">{lr.toFixed(3)}</span>
          </div>
          <input
            type="range"
            className="lab-slider"
            min={0.03}
            max={0.22}
            step={0.005}
            value={lr}
            onChange={(e) => setLr(Number(e.target.value))}
          />
        </div>

        <div className="lab-readout">
          <div className="lab-readout-row">
            <span>朴素 SGD 末态损失</span>
            <strong style={{ color: '#fb7185', fontFamily: 'var(--font-mono)' }}>
              {sim.gdDiverged ? '发散 (Diverged!)' : sim.gdFinalLoss.toFixed(4)}
            </strong>
          </div>
          <div className="lab-readout-row">
            <span>自然梯度 (g⁻¹dL) 末态损失</span>
            <strong style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
              {sim.natFinalLoss.toExponential(2)}
            </strong>
          </div>
          <div className="lab-readout-note">
            <strong style={{ color: '#fbbf24' }}>为什么 SGD 是“几何类型错误”？</strong>
            <br />
            微分 <code style={{ color: '#fbbf24' }}>dL</code> 天生属于余切丛 <code style={{ color: '#fbbf24' }}>T*Θ</code>（衡量损失变化的层片），而参数更新量 Δθ 必须属于切丛 <code style={{ color: '#38bdf8' }}>TΘ</code>。直接相减隐含了欧氏度量 g=I；引入 Fisher 信息张量 g_ij（或 Adam/K-FAC/Shampoo 近似）把余切指标升为切向量，更新方向瞬间与参数化坐标无关！
          </div>
        </div>

        <button
          type="button"
          className="lab-ask-ai-btn"
          style={{ justifyContent: 'center' }}
          onClick={() =>
            onAskAI(
              `在自然梯度实验室里（条件数 κ=${kappa}），朴素梯度下降震荡甚至发散，而乘上度量逆矩阵 g⁻¹ 的自然梯度直奔最优点。请用切丛 TΘ 与余切丛 T*Θ 的对偶关系，解释自然梯度、K-FAC、Muon/Shampoo 等现代大模型优化器的几何本质！`
            )
          }
        >
          <Sparkles size={14} /> 问 AI：现代大模型优化器与度量张量
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * SUB-LAB B: Discrete Exterior Calculus (DEC) Hodge Decomposition & Conservation AI
 * ========================================================================== */
interface SimplicialMesh {
  verts: Array<{ x: number; y: number }>;
  edges: Array<[number, number]>;
  faces: Array<[number, number, number]>;
  // Boundary matrices stored sparsely
  b1Cols: Array<Array<[number, number]>>; // edge e -> [(v0,-1),(v1,+1)]
  b2Cols: Array<Array<[number, number]>>; // face f -> [(e_id, sign)]
  hasHole: boolean;
}

function buildSimplicialMesh(hasHole: boolean): SimplicialMesh {
  // 5x5 grid with optional center 1-cell hole -> triangulated into clean simplicial complex
  const N = 4; // 5x5 vertices
  const verts: Array<{ x: number; y: number }> = [];
  for (let iy = 0; iy <= N; iy++) {
    for (let ix = 0; ix <= N; ix++) {
      const jitterX = ix > 0 && ix < N && iy > 0 && iy < N ? 0.06 * Math.sin(ix * 2.1 + iy) : 0;
      const jitterY = ix > 0 && ix < N && iy > 0 && iy < N ? 0.06 * Math.cos(iy * 2.3 - ix) : 0;
      verts.push({
        x: -1.1 + (ix / N) * 2.2 + jitterX,
        y: -1.1 + (iy / N) * 2.2 + jitterY,
      });
    }
  }
  const vid = (ix: number, iy: number) => iy * (N + 1) + ix;

  const faces: Array<[number, number, number]> = [];
  for (let iy = 0; iy < N; iy++) {
    for (let ix = 0; ix < N; ix++) {
      // Remove center 2x2 quad? Better: remove single center quad (ix===1..2 -> specifically ix=1,iy=1? For N=4, center is (1,1),(2,1),(1,2),(2,2) -> remove ix=1..2? Remove (1,1)+(2,1)+(1,2)+(2,2) makes a crisp visible hole around origin!)
      if (hasHole && (ix === 1 || ix === 2) && (iy === 1 || iy === 2)) continue;
      const a = vid(ix, iy);
      const b = vid(ix + 1, iy);
      const c = vid(ix + 1, iy + 1);
      const d = vid(ix, iy + 1);
      // Split each square into two CCW triangles
      faces.push([a, b, c]);
      faces.push([a, c, d]);
    }
  }

  const edgeMap = new Map<string, number>();
  const edges: Array<[number, number]> = [];
  const getEdge = (u: number, v: number): [number, number] => {
    if (u < v) {
      const key = `${u}_${v}`;
      let idx = edgeMap.get(key);
      if (idx === undefined) {
        idx = edges.length;
        edgeMap.set(key, idx);
        edges.push([u, v]);
      }
      return [idx, 1];
    } else {
      const key = `${v}_${u}`;
      let idx = edgeMap.get(key);
      if (idx === undefined) {
        idx = edges.length;
        edgeMap.set(key, idx);
        edges.push([v, u]);
      }
      return [idx, -1];
    }
  };

  const b2Cols: Array<Array<[number, number]>> = faces.map(([a, b, c]) => [
    getEdge(a, b),
    getEdge(b, c),
    getEdge(c, a),
  ]);

  const b1Cols: Array<Array<[number, number]>> = edges.map(([u, v]) => [
    [u, -1],
    [v, 1],
  ]);

  return { verts, edges, faces, b1Cols, b2Cols, hasHole };
}

// Solve (A x = b) for symmetric positive semi-definite matrix via Conjugate Gradient
function solveCG(
  n: number,
  matVec: (x: Float64Array) => Float64Array,
  b: Float64Array,
  maxIter = 200
): Float64Array {
  const x = new Float64Array(n);
  const r = Float64Array.from(b);
  const p = Float64Array.from(r);
  let rsOld = 0;
  for (let i = 0; i < n; i++) rsOld += r[i] * r[i];
  if (rsOld < 1e-14) return x;

  for (let iter = 0; iter < maxIter; iter++) {
    const Ap = matVec(p);
    let pAp = 0;
    for (let i = 0; i < n; i++) pAp += p[i] * Ap[i];
    if (Math.abs(pAp) < 1e-14) break;
    const alpha = rsOld / pAp;
    let rsNew = 0;
    for (let i = 0; i < n; i++) {
      x[i] += alpha * p[i];
      r[i] -= alpha * Ap[i];
      rsNew += r[i] * r[i];
    }
    if (rsNew < 1e-14) break;
    const beta = rsNew / rsOld;
    for (let i = 0; i < n; i++) p[i] = r[i] + beta * p[i];
    rsOld = rsNew;
  }
  return x;
}

type HodgeSignalId = 'mixed' | 'harmonic' | 'curl' | 'gradient';
type HodgeViewId = 'total' | 'exact' | 'coexact' | 'harmonic';

const HodgeDECLab: React.FC<{ onAskAI: (p: string) => void }> = ({ onAskAI }) => {
  const [hasHole, setHasHole] = useState(true);
  const [signalId, setSignalId] = useState<HodgeSignalId>('mixed');
  const [viewId, setViewId] = useState<HodgeViewId>('total');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const mesh = useMemo(() => buildSimplicialMesh(hasHole), [hasHole]);

  // Compute exact orthogonal discrete Hodge decomposition: ω = d0 φ + d1* ψ + h
  const hodge = useMemo(() => {
    const nV = mesh.verts.length;
    const nE = mesh.edges.length;
    const nF = mesh.faces.length;

    // Operators:
    // d0: C^0 -> C^1, (d0 f)[e] = f[v1] - f[v0]
    const applyD0 = (f: Float64Array) => {
      const out = new Float64Array(nE);
      for (let e = 0; e < nE; e++) {
        const [u, v] = mesh.edges[e];
        out[e] = f[v] - f[u];
      }
      return out;
    };
    // d0*: C^1 -> C^0 (discrete divergence = B1 w)
    const applyD0T = (w: Float64Array) => {
      const out = new Float64Array(nV);
      for (let e = 0; e < nE; e++) {
        const [u, v] = mesh.edges[e];
        out[u] -= w[e];
        out[v] += w[e];
      }
      return out;
    };
    // d1: C^1 -> C^2 (discrete curl = B2^T w)
    const applyD1 = (w: Float64Array) => {
      const out = new Float64Array(nF);
      for (let f = 0; f < nF; f++) {
        let sum = 0;
        for (const [e, sgn] of mesh.b2Cols[f]) sum += sgn * w[e];
        out[f] = sum;
      }
      return out;
    };
    // d1*: C^2 -> C^1 (= B2 psi)
    const applyD1T = (psi: Float64Array) => {
      const out = new Float64Array(nE);
      for (let f = 0; f < nF; f++) {
        const val = psi[f];
        for (const [e, sgn] of mesh.b2Cols[f]) out[e] += sgn * val;
      }
      return out;
    };

    // Build edge 1-cochain ω by integrating continuous 1-form along each oriented edge
    const omega = new Float64Array(nE);
    for (let e = 0; e < nE; e++) {
      const [u, v] = mesh.edges[e];
      const p0 = mesh.verts[u];
      const p1 = mesh.verts[v];
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const r2 = Math.max(0.08, mx * mx + my * my);

      let P = 0;
      let Q = 0;
      if (signalId === 'gradient') {
        // Pure gradient of potential φ = x + 0.4 y^2
        P = 1.0;
        Q = 0.8 * my;
      } else if (signalId === 'curl') {
        // Localized vortex swirl
        const env = Math.exp(-r2 * 0.8);
        P = -my * 1.4 * env;
        Q = mx * 1.4 * env;
      } else if (signalId === 'harmonic') {
        // Winding 1-form around center hole
        P = -my / r2;
        Q = mx / r2;
      } else {
        // Mixed: gradient + curl + winding around hole
        P = 0.55 - my * 0.55 - (0.65 * my) / r2;
        Q = 0.35 * my + mx * 0.55 + (0.65 * mx) / r2;
      }
      omega[e] = P * dx + Q * dy;
    }

    // 1. Exact component: solve (d0* d0) φ = d0* ω  (with tiny Tikhonov 1e-9 for constant nullspace)
    const rhsPhi = applyD0T(omega);
    const phi = solveCG(
      nV,
      (x) => {
        const y = applyD0T(applyD0(x));
        for (let i = 0; i < nV; i++) y[i] += 1e-9 * x[i];
        return y;
      },
      rhsPhi,
      240
    );
    const exact = applyD0(phi);

    // 2. Co-exact (curl) component: solve (d1 d1*) ψ = d1 ω
    const rhsPsi = applyD1(omega);
    const psi = solveCG(
      nF,
      (x) => {
        const y = applyD1(applyD1T(x));
        for (let i = 0; i < nF; i++) y[i] += 1e-9 * x[i];
        return y;
      },
      rhsPsi,
      240
    );
    const coexact = applyD1T(psi);

    // 3. Harmonic residual h = ω - exact - coexact (lives in ker L_1 = ker d1 ∩ ker d0*!)
    const harmonic = new Float64Array(nE);
    for (let e = 0; e < nE; e++) {
      harmonic[e] = omega[e] - exact[e] - coexact[e];
    }

    const norm2 = (arr: Float64Array) => {
      let s = 0;
      for (let i = 0; i < arr.length; i++) s += arr[i] * arr[i];
      return s;
    };
    const eTot = Math.max(1e-9, norm2(omega));
    const eExact = norm2(exact);
    const eCoexact = norm2(coexact);
    const eHarm = norm2(harmonic);

    // Verify exact conservation law: d0* (d1* psi) == 0 (since d1 d0 = 0!)
    const divOfCoexact = applyD0T(coexact);
    const divResidual = Math.sqrt(norm2(divOfCoexact));

    return {
      omega,
      exact,
      coexact,
      harmonic,
      phi,
      psi,
      pctExact: (eExact / eTot) * 100,
      pctCoexact: (eCoexact / eTot) * 100,
      pctHarm: (eHarm / eTot) * 100,
      divResidual,
    };
  }, [mesh, signalId]);

  const activeEdgeField =
    viewId === 'total'
      ? hodge.omega
      : viewId === 'exact'
      ? hodge.exact
      : viewId === 'coexact'
      ? hodge.coexact
      : hodge.harmonic;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width);
    const h = Math.max(390, rect.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const pad = 42;
    const scale = (Math.min(w, h) - pad * 2) / 2.35;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const toS = (p: { x: number; y: number }) => ({ x: cx + p.x * scale, y: cy - p.y * scale });

    // 1. Draw triangular faces (shaded by face potential ψ when viewing coexact)
    let maxPsi = 1e-4;
    for (let i = 0; i < hodge.psi.length; i++) maxPsi = Math.max(maxPsi, Math.abs(hodge.psi[i]));

    mesh.faces.forEach(([a, b, c], fIdx) => {
      const pa = toS(mesh.verts[a]);
      const pb = toS(mesh.verts[b]);
      const pc = toS(mesh.verts[c]);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.lineTo(pc.x, pc.y);
      ctx.closePath();

      if (viewId === 'coexact') {
        const val = hodge.psi[fIdx] / maxPsi;
        ctx.fillStyle =
          val >= 0
            ? `rgba(52, 211, 153, ${(0.06 + Math.abs(val) * 0.28).toFixed(3)})`
            : `rgba(251, 113, 133, ${(0.06 + Math.abs(val) * 0.28).toFixed(3)})`;
      } else {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.36)';
      }
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // If hole exists, annotate topological hole in center
    if (hasHole) {
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 0.34, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'center';
      ctx.fillText('拓扑孔洞 b₁ = 1', cx, cy + 4);
      ctx.textAlign = 'left';
    }

    // 2. Draw oriented edge flows (1-cochain)
    let maxVal = 1e-4;
    for (let e = 0; e < activeEdgeField.length; e++) {
      maxVal = Math.max(maxVal, Math.abs(activeEdgeField[e]));
    }
    const edgeColor =
      viewId === 'exact'
        ? '#38bdf8'
        : viewId === 'coexact'
        ? '#34d399'
        : viewId === 'harmonic'
        ? '#fbbf24'
        : '#c4b5fd';

    mesh.edges.forEach(([u, v], eIdx) => {
      const val = activeEdgeField[eIdx];
      const mag = Math.abs(val);
      const normMag = mag / Math.max(0.15, maxVal);
      const p0 = toS(mesh.verts[val >= 0 ? u : v]);
      const p1 = toS(mesh.verts[val >= 0 ? v : u]);

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle =
        normMag < 0.04 ? 'rgba(148, 163, 184, 0.18)' : edgeColor;
      ctx.globalAlpha = normMag < 0.04 ? 1 : 0.25 + normMag * 0.75;
      ctx.lineWidth = 1.2 + normMag * 3.2;
      ctx.stroke();

      // Arrowhead in middle of edge showing sign & direction of flow
      if (normMag >= 0.08) {
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy);
        if (len > 8) {
          const ux = dx / len;
          const uy = dy / len;
          const mx = (p0.x + p1.x) * 0.5 + ux * 2;
          const my = (p0.y + p1.y) * 0.5 + uy * 2;
          const hs = 4.5 + normMag * 3.8;
          ctx.beginPath();
          ctx.moveTo(mx + ux * hs * 0.65, my + uy * hs * 0.65);
          ctx.lineTo(mx - ux * hs * 0.5 - uy * hs * 0.48, my - uy * hs * 0.5 + ux * hs * 0.48);
          ctx.lineTo(mx - ux * hs * 0.5 + uy * hs * 0.48, my - uy * hs * 0.5 - ux * hs * 0.48);
          ctx.closePath();
          ctx.fillStyle = edgeColor;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    });

    // 3. Draw vertices (colored by 0-cochain potential φ when viewing exact)
    let maxPhi = 1e-4;
    for (let i = 0; i < hodge.phi.length; i++) maxPhi = Math.max(maxPhi, Math.abs(hodge.phi[i]));
    mesh.verts.forEach((pt, idx) => {
      // Skip isolated center vertex when hole is active
      if (hasHole && idx === 12) return;
      const p = toS(pt);
      ctx.beginPath();
      ctx.arc(p.x, p.y, viewId === 'exact' ? 4.5 : 3.0, 0, Math.PI * 2);
      if (viewId === 'exact') {
        const vNorm = hodge.phi[idx] / maxPhi;
        ctx.fillStyle = vNorm >= 0 ? '#38bdf8' : '#fb7185';
      } else {
        ctx.fillStyle = '#e2e8f0';
      }
      ctx.fill();
    });

    ctx.restore();
  }, [mesh, hodge, activeEdgeField, viewId, hasHole]);

  return (
    <div className="lab-body">
      <div className="lab-canvas-wrap">
        <canvas ref={canvasRef} />
        <div className="canvas-hint">
          单纯复形 ({mesh.verts.length} 点 / {mesh.edges.length} 边 / {mesh.faces.length} 面) · 实时求解 Hodge 拉普拉斯正交分解
        </div>
      </div>

      <div className="lab-controls">
        <div className="control-group">
          <div className="control-label">
            <span>输入边流信号 (1-上链 ω ∈ C¹)</span>
          </div>
          <div className="seg-group">
            {(
              [
                ['mixed', '混合流'],
                ['harmonic', '绕洞流'],
                ['curl', '涡旋流'],
                ['gradient', '梯度流'],
              ] as Array<[HodgeSignalId, string]>
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                className={`seg-btn ${signalId === id ? 'active-violet' : ''}`}
                onClick={() => setSignalId(id)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>切换查看 Hodge 正交分量</span>
          </div>
          <div className="seg-group">
            <button type="button" className={`seg-btn ${viewId === 'total' ? 'active-violet' : ''}`} onClick={() => setViewId('total')}>
              原始 ω
            </button>
            <button type="button" className={`seg-btn ${viewId === 'exact' ? 'active' : ''}`} onClick={() => setViewId('exact')}>
              梯度 d₀φ
            </button>
            <button type="button" className={`seg-btn ${viewId === 'coexact' ? 'active-emerald' : ''}`} onClick={() => setViewId('coexact')}>
              旋度 d₁*ψ
            </button>
            <button type="button" className={`seg-btn ${viewId === 'harmonic' ? 'active-amber' : ''}`} onClick={() => setViewId('harmonic')}>
              调和 h
            </button>
          </div>
        </div>

        <div className="control-group">
          <button
            type="button"
            className={`toggle-chip ${hasHole ? 'on' : ''}`}
            onClick={() => setHasHole((v) => !v)}
          >
            <span className="legend-dot" style={{ background: '#fbbf24' }} />{' '}
            {hasHole ? '当前含拓扑孔洞 (b₁ = 1，允许非零调和流)' : '当前无孔洞 (b₁ = 0，调和流 h ≡ 0)'}
          </button>
        </div>

        <div className="lab-readout">
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#cbd5e1', marginBottom: '0.45rem' }}>
            Hodge 能量正交分解：‖ω‖² = ‖d₀φ‖² + ‖d₁*ψ‖² + ‖h‖²
          </div>
          {/* Energy bar */}
          <div style={{ display: 'flex', height: '10px', borderRadius: '999px', overflow: 'hidden', background: '#1e293b', marginBottom: '0.55rem' }}>
            <div style={{ width: `${hodge.pctExact}%`, background: '#38bdf8' }} title="梯度分量" />
            <div style={{ width: `${hodge.pctCoexact}%`, background: '#34d399' }} title="旋度分量" />
            <div style={{ width: `${hodge.pctHarm}%`, background: '#fbbf24' }} title="调和分量" />
          </div>
          <div className="lab-readout-row">
            <span style={{ color: '#38bdf8' }}>梯度 d₀φ (Exact)</span>
            <strong style={{ fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>{hodge.pctExact.toFixed(1)}%</strong>
          </div>
          <div className="lab-readout-row">
            <span style={{ color: '#34d399' }}>旋度 d₁*ψ (Co-exact · 严格无散)</span>
            <strong style={{ fontFamily: 'var(--font-mono)', color: '#34d399' }}>{hodge.pctCoexact.toFixed(1)}%</strong>
          </div>
          <div className="lab-readout-row">
            <span style={{ color: '#fbbf24' }}>调和 h (ker L₁ · 拓扑流)</span>
            <strong style={{ fontFamily: 'var(--font-mono)', color: '#fbbf24' }}>{hodge.pctHarm.toFixed(1)}%</strong>
          </div>
          <div className="lab-readout-row">
            <span>硬守恒检验 ‖d₀*(d₁*ψ)‖</span>
            <strong style={{ fontFamily: 'var(--font-mono)', color: '#34d399' }}>
              {hodge.divResidual.toExponential(1)} (≡ 0)
            </strong>
          </div>
          <div className="lab-readout-note">
            <strong style={{ color: '#c4b5fd' }}>AI 架构启示：</strong>
            若神经网络直接预测速度场，散度误差往往难消；而让网络预测面势 ψ_θ 再经离散外微分伴随 d₁*ψ_θ 输出，因 d₀*d₁* = (d₁d₀)* ≡ 0，无散守恒律被写进网络拓扑本身！去掉孔洞后观察调和分量 h 瞬间归零。
          </div>
        </div>

        <button
          type="button"
          className="lab-ask-ai-btn"
          style={{ justifyContent: 'center' }}
          onClick={() =>
            onAskAI(
              `我在 DEC Hodge 分解实验里（${hasHole ? '有中心拓扑孔洞' : '无孔洞'}），看到边流信号被正交拆成梯度 ${hodge.pctExact.toFixed(
                1
              )}%、旋度 ${hodge.pctCoexact.toFixed(1)}%、调和 ${hodge.pctHarm.toFixed(
                1
              )}%。请讲解 Hodge 拉普拉斯 L₁ = B₁ᵀB₁ + B₂B₂ᵀ 在拓扑深度学习（Simplicial GNN）和物理守恒 AI（PINN）中的应用！`
            )
          }
        >
          <Sparkles size={14} /> 问 AI：Hodge 拉普拉斯与拓扑 GNN
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * SUB-LAB C: SE(3) Equivariant Tensor Field Network vs Naive MLP
 * ========================================================================== */
const ATOMS_BASE: Array<{ pos: Vec3; force: Vec3; elem: string; color: string }> = [
  { pos: { x: 0, y: 0, z: 0 }, force: { x: 0.1, y: 0.55, z: 0.15 }, elem: 'C', color: '#94a3b8' },
  { pos: { x: 0.95, y: 0.35, z: 0.2 }, force: { x: 0.62, y: -0.2, z: 0.22 }, elem: 'N', color: '#38bdf8' },
  { pos: { x: -0.78, y: 0.62, z: -0.35 }, force: { x: -0.52, y: 0.38, z: -0.25 }, elem: 'O', color: '#fb7185' },
  { pos: { x: -0.2, y: -0.92, z: 0.42 }, force: { x: -0.25, y: -0.62, z: 0.35 }, elem: 'S', color: '#fbbf24' },
  { pos: { x: 0.25, y: -0.15, z: -0.98 }, force: { x: 0.32, y: 0.12, z: -0.62 }, elem: 'P', color: '#a78bfa' },
];

const BONDS: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
];

const EquivariantTFNLab: React.FC<{ onAskAI: (p: string) => void }> = ({ onAskAI }) => {
  const [rotDeg, setRotDeg] = useState(38);
  const [autoSpin, setAutoSpin] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef(rotDeg);
  rotRef.current = rotDeg;

  const baseEnergy = -42.85;
  const rad = (rotDeg * Math.PI) / 180;
  // Naive MLP trained only near 0° hallucinates energy & misaligned forces as molecule rotates!
  const mlpEnergy = baseEnergy + 4.8 * Math.sin(rad * 1.4) + 2.3 * (1 - Math.cos(rad));
  const mlpEquivErr = Math.abs(Math.sin(rad * 0.5)) * 1.68;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    const render = () => {
      if (autoSpin) {
        const next = (rotRef.current + 0.55) % 360;
        rotRef.current = next;
        setRotDeg(Math.round(next));
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, rect.width);
      const h = Math.max(390, rect.height);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const halfW = w * 0.5;
      // Vertical divider between Equivariant TFN (Left) and Naive MLP (Right)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(halfW, 14);
      ctx.lineTo(halfW, h - 14);
      ctx.stroke();

      const yaw = (rotRef.current * Math.PI) / 180;
      const pitch = 0.35 * Math.sin(yaw * 0.7);
      const cam: Camera3D = { yaw: 0.22, pitch: 0.26, distance: 4.3, fov: 1.5 };

      const drawViewport = (offsetX: number, isEquivariant: boolean) => {
        ctx.save();
        ctx.translate(offsetX, 0);

        const vw = halfW;
        const vh = h;

        // Rotate molecule coordinates R * x
        const rotAtoms = ATOMS_BASE.map((a) => {
          const p = rotatePoint(a.pos, yaw, pitch);
          // True equivariant force = R * f
          const fTrue = rotatePoint(a.force, yaw, pitch);
          // Naive MLP predicts distorted force (partially stuck in lab frame + nonlinear drift)
          const fNaive = isEquivariant
            ? fTrue
            : {
                x: a.force.x * 0.72 + fTrue.x * 0.28 + 0.25 * Math.sin(yaw * 2),
                y: a.force.y * 0.65 + fTrue.y * 0.35 - 0.18 * Math.sin(yaw),
                z: a.force.z * 0.7 + fTrue.z * 0.3,
              };
          return { ...a, p, f: fNaive };
        });

        // Draw ℓ=2 quadrupole/stress tensor ellipsoid around central atom
        const ellipSegs = 36;
        ctx.beginPath();
        for (let i = 0; i <= ellipSegs; i++) {
          const t = (i / ellipSegs) * Math.PI * 2;
          const local: Vec3 = { x: 0.88 * Math.cos(t), y: 0.42 * Math.sin(t), z: 0.25 * Math.sin(t) };
          const transformed = isEquivariant
            ? rotatePoint(local, yaw, pitch)
            : {
                x: local.x * (1 + 0.28 * Math.sin(yaw)),
                y: local.y * (1 - 0.2 * Math.cos(yaw * 2)),
                z: local.z,
              };
          const pr = project3D(transformed, cam, vw, vh);
          if (i === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.closePath();
        ctx.fillStyle = isEquivariant ? 'rgba(167, 139, 250, 0.12)' : 'rgba(251, 113, 133, 0.12)';
        ctx.fill();
        ctx.strokeStyle = isEquivariant ? 'rgba(167, 139, 250, 0.78)' : 'rgba(251, 113, 133, 0.75)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Draw covalent bonds
        for (const [i, j] of BONDS) {
          const pi = project3D(rotAtoms[i].p, cam, vw, vh);
          const pj = project3D(rotAtoms[j].p, cam, vw, vh);
          ctx.beginPath();
          ctx.moveTo(pi.x, pi.y);
          ctx.lineTo(pj.x, pj.y);
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }

        // Draw atoms & ℓ=1 predicted force vectors
        const sorted = rotAtoms
          .map((a, idx) => ({ a, idx, pr: project3D(a.p, cam, vw, vh) }))
          .sort((u, v) => u.pr.depth - v.pr.depth);

        for (const { a, pr } of sorted) {
          drawArrow3D(
            ctx,
            a.p,
            vAdd(a.p, vScale(a.f, 0.9)),
            cam,
            vw,
            vh,
            isEquivariant ? '#38bdf8' : '#fb7185',
            2.4,
            8
          );

          ctx.beginPath();
          ctx.arc(pr.x, pr.y, 10, 0, Math.PI * 2);
          ctx.fillStyle = a.color;
          ctx.fill();
          ctx.strokeStyle = '#0b101b';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#0b101b';
          ctx.textAlign = 'center';
          ctx.fillText(a.elem, pr.x, pr.y + 3.5);
          ctx.textAlign = 'left';
        }

        // Viewport titles
        ctx.font = '700 12px "Inter", sans-serif';
        ctx.fillStyle = isEquivariant ? '#34d399' : '#fb7185';
        ctx.fillText(
          isEquivariant ? '✓ SE(3) 等变张量场网络 (e3nn / TFN)' : '✕ 朴素坐标 MLP (破坏旋转对称)',
          16,
          28
        );
        ctx.font = '500 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(
          isEquivariant ? 'ℓ=0 标量不变 · ℓ=1 向量与 ℓ=2 张量同步旋转' : '旋转分子后：预测能量漂移、受力方向错乱',
          16,
          46
        );

        ctx.restore();
      };

      drawViewport(0, true);
      drawViewport(halfW, false);

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [autoSpin]);

  return (
    <div className="lab-body">
      <div className="lab-canvas-wrap">
        <canvas ref={canvasRef} />
        <div className="canvas-hint">左：不可约 SO(3) 张量丛特征严格同步旋转 · 右：朴素 MLP 在旋转后迅速失真</div>
      </div>

      <div className="lab-controls">
        <div className="control-group">
          <div className="control-label">
            <span>全局 3D 旋转角 R(θ) ∈ SO(3)</span>
            <span className="control-value">{rotDeg}°</span>
          </div>
          <input
            type="range"
            className="lab-slider"
            min={0}
            max={360}
            value={rotDeg}
            onChange={(e) => {
              setAutoSpin(false);
              setRotDeg(Number(e.target.value));
            }}
          />
          <div className="seg-group" style={{ marginTop: '0.35rem' }}>
            <button
              type="button"
              className="seg-btn active-violet"
              onClick={() => setAutoSpin((s) => !s)}
            >
              {autoSpin ? <Pause size={13} style={{ verticalAlign: -2 }} /> : <Play size={13} style={{ verticalAlign: -2 }} />}{' '}
              {autoSpin ? '暂停旋转' : '自动旋转'}
            </button>
            <button
              type="button"
              className="seg-btn"
              onClick={() => {
                setAutoSpin(false);
                setRotDeg(0);
              }}
            >
              <RotateCcw size={13} style={{ verticalAlign: -2 }} /> 回到 0° (训练姿态)
            </button>
          </div>
        </div>

        <div className="lab-readout">
          <div className="lab-readout-row">
            <span>等变 TFN 能量 (ℓ=0 标量)</span>
            <strong style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>{baseEnergy.toFixed(2)} eV</strong>
          </div>
          <div className="lab-readout-row">
            <span>朴素 MLP 能量（虚假漂移）</span>
            <strong style={{ color: '#fb7185', fontFamily: 'var(--font-mono)' }}>{mlpEnergy.toFixed(2)} eV</strong>
          </div>
          <div className="lab-readout-row">
            <span>TFN 等变误差 ‖f(Rx)-D(R)f(x)‖</span>
            <strong style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>0.0000</strong>
          </div>
          <div className="lab-readout-row">
            <span>MLP 等变误差</span>
            <strong style={{ color: '#fb7185', fontFamily: 'var(--font-mono)' }}>{mlpEquivErr.toFixed(4)}</strong>
          </div>
          <div className="lab-readout-note">
            <strong style={{ color: '#c4b5fd' }}>张量丛视角：</strong>
            在 AlphaFold 2/3、NequIP、MACE、Equiformer 中，每个原子节点的隐藏状态不再是普通一维数组，而是 SO(3) 不可约张量直和 <code style={{ color: '#38bdf8' }}>V₀ ⊕ V₁ ⊕ V₂</code>（即切丛与高阶对称无迹张量丛的截面），通过 Clebsch–Gordan 张量积 ⊗_CG 保证物理规律与坐标系无关！
          </div>
        </div>

        <button
          type="button"
          className="lab-ask-ai-btn"
          style={{ justifyContent: 'center' }}
          onClick={() =>
            onAskAI(
              `请详细讲解 SE(3) 等变神经网络（Tensor Field Networks / e3nn / AlphaFold IPA）是如何把原子特征组织成 ℓ=0 标量、ℓ=1 向量和 ℓ=2 张量丛截面的？为什么普通 ReLU 激活不能直接作用在 ℓ=1 向量分量上？`
            )
          }
        >
          <Sparkles size={14} /> 问 AI：为什么向量不能直接过 ReLU？
        </button>
      </div>
    </div>
  );
};

export const AIGeometryLabs: React.FC<AIGeometryLabsProps> = ({ onAskAI }) => {
  const [tab, setTab] = useState<AILabTab>('natural-grad');

  return (
    <div className="lab-frame">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-pill violet">LAB 05 · MODERN AI GEOMETRY</span>
          <h3 className="lab-title">现代 AI 几何实验室：把张量丛与外微分放进真实算法</h3>
        </div>
        <div className="seg-group" style={{ maxWidth: '520px' }}>
          <button
            type="button"
            className={`seg-btn ${tab === 'natural-grad' ? 'active-violet' : ''}`}
            onClick={() => setTab('natural-grad')}
          >
            1. 自然梯度 (T*Θ → TΘ)
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'hodge-dec' ? 'active-emerald' : ''}`}
            onClick={() => setTab('hodge-dec')}
          >
            2. Hodge 分解 &amp; 守恒 PINN
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'equivariant-tfn' ? 'active' : ''}`}
            onClick={() => setTab('equivariant-tfn')}
          >
            3. SE(3) 等变张量场网络
          </button>
        </div>
      </div>

      {tab === 'natural-grad' && <NaturalGradientLab onAskAI={onAskAI} />}
      {tab === 'hodge-dec' && <HodgeDECLab onAskAI={onAskAI} />}
      {tab === 'equivariant-tfn' && <EquivariantTFNLab onAskAI={onAskAI} />}
    </div>
  );
};
