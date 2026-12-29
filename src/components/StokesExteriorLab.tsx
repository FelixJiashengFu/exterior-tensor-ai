import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface StokesExteriorLabProps {
  onAskAI: (prompt: string) => void;
}

type FieldId = 'vortex' | 'wave' | 'exact' | 'cohomology';

interface FieldSpec {
  id: FieldId;
  name: string;
  formula: string;
  dFormula: string;
  evalPQ: (x: number, y: number) => [number, number];
  evalCurl: (x: number, y: number) => number;
  hasHole?: boolean;
  insight: string;
}

const FIELDS: Record<FieldId, FieldSpec> = {
  vortex: {
    id: 'vortex',
    name: '均匀旋涡场',
    formula: 'ω = (-y + 0.15x²)dx + (x + 0.15y²)dy',
    dFormula: 'dω = 2 dx ∧ dy',
    evalPQ: (x, y) => [-y + 0.15 * x * x, x + 0.15 * y * y],
    evalCurl: () => 2.0,
    insight: '每个小格胞内的微环流 dω = 2·ΔA 全部叠加，相邻格胞的共享边方向相反精确抵消，只剩最外圈边界积分 ∮ω！',
  },
  wave: {
    id: 'wave',
    name: '正负波动旋度场',
    formula: 'ω = sin(1.3y)dx + cos(1.3x)dy',
    dFormula: 'dω = (-1.3 sin(1.3x) - 1.3 cos(1.3y)) dx ∧ dy',
    evalPQ: (x, y) => [Math.sin(1.3 * y), Math.cos(1.3 * x)],
    evalCurl: (x, y) => -1.3 * Math.sin(1.3 * x) - 1.3 * Math.cos(1.3 * y),
    insight: '翠绿格胞为正旋度 (+)，玫红格胞为负旋度 (-)。斯托克斯定理自动把所有正负微旋度求和，精确等于外边界环流。',
  },
  exact: {
    id: 'exact',
    name: '恰当梯度场 (dω=0)',
    formula: 'ω = d(0.45 x²y) = 0.9xy dx + 0.45x² dy',
    dFormula: 'dω = d²f ≡ 0',
    evalPQ: (x, y) => [0.9 * x * y, 0.45 * x * x],
    evalCurl: () => 0.0,
    insight: '因为 ω = df 且 d² = 0，每个格胞内部的环流严格为 0，整块区域的外边界环路积分也必然精确为 0（保守场）。',
  },
  cohomology: {
    id: 'cohomology',
    name: '带洞上同调场 (H¹≠0)',
    formula: 'ω = (-y dx + x dy) / (x² + y²)',
    dFormula: 'dω = 0 (除原点孔洞外)',
    evalPQ: (x, y) => {
      const r2 = Math.max(0.05, x * x + y * y);
      return [-y / r2, x / r2];
    },
    evalCurl: () => 0.0,
    hasHole: true,
    insight: '核心拓扑洞见！在挖掉中心孔洞的区域 Ω 上处处有 dω = 0（闭形式），但外边界环流 ∮ω = +2π ≠ 0！正是孔洞内边界（-2π）补齐了斯托克斯定理，这正是 Hodge 分解中的「调和分量」来源。',
  },
};

function integrateSegment(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  evalPQ: (x: number, y: number) => [number, number],
  steps = 20
): number {
  let sum = 0;
  const dx = (x1 - x0) / steps;
  const dy = (y1 - y0) / steps;
  for (let i = 0; i < steps; i++) {
    const mx = x0 + (i + 0.5) * dx;
    const my = y0 + (i + 0.5) * dy;
    const [P, Q] = evalPQ(mx, my);
    sum += P * dx + Q * dy;
  }
  return sum;
}

export const StokesExteriorLab: React.FC<StokesExteriorLabProps> = ({ onAskAI }) => {
  const [fieldId, setFieldId] = useState<FieldId>('vortex');
  const [gridN, setGridN] = useState(3);
  const [cancelBlend, setCancelBlend] = useState(0.55); // 0 = show micro-loops clearly, 1 = interior edges cancelled
  const [showVectors, setShowVectors] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const spec = FIELDS[fieldId];
  const effectiveN = spec.hasHole ? Math.max(3, gridN % 2 === 1 ? gridN : gridN + 1) : gridN;

  // Compute exact cell fluxes & boundary circulation numerically
  const metrics = useMemo(() => {
    const half = 1.25;
    const step = (2 * half) / effectiveN;
    const midIdx = Math.floor(effectiveN / 2);

    let sumCellFlux = 0;
    let outerCirc = 0;
    let holeCirc = 0;

    // Outer boundary (CCW)
    outerCirc += integrateSegment(-half, -half, half, -half, spec.evalPQ, 48);
    outerCirc += integrateSegment(half, -half, half, half, spec.evalPQ, 48);
    outerCirc += integrateSegment(half, half, -half, half, spec.evalPQ, 48);
    outerCirc += integrateSegment(-half, half, -half, -half, spec.evalPQ, 48);

    const cells: Array<{
      ix: number;
      iy: number;
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      isHole: boolean;
      flux: number;
    }> = [];

    for (let ix = 0; ix < effectiveN; ix++) {
      for (let iy = 0; iy < effectiveN; iy++) {
        const x0 = -half + ix * step;
        const x1 = x0 + step;
        const y0 = -half + iy * step;
        const y1 = y0 + step;
        const isHole = Boolean(spec.hasHole && ix === midIdx && iy === midIdx);

        if (isHole) {
          // Inner boundary oriented CW (induced orientation of ∂Ω around a hole)
          holeCirc += integrateSegment(x0, y0, x0, y1, spec.evalPQ, 24);
          holeCirc += integrateSegment(x0, y1, x1, y1, spec.evalPQ, 24);
          holeCirc += integrateSegment(x1, y1, x1, y0, spec.evalPQ, 24);
          holeCirc += integrateSegment(x1, y0, x0, y0, spec.evalPQ, 24);
          cells.push({ ix, iy, x0, y0, x1, y1, isHole: true, flux: 0 });
        } else {
          // 4x4 Gauss-midpoint quadrature of dω over the cell
          let flux = 0;
          const qn = 4;
          const dA = (step / qn) * (step / qn);
          for (let a = 0; a < qn; a++) {
            for (let b = 0; b < qn; b++) {
              const mx = x0 + ((a + 0.5) / qn) * step;
              const my = y0 + ((b + 0.5) / qn) * step;
              flux += spec.evalCurl(mx, my) * dA;
            }
          }
          sumCellFlux += flux;
          cells.push({ ix, iy, x0, y0, x1, y1, isHole: false, flux });
        }
      }
    }

    const totalBoundary = outerCirc + holeCirc;
    return { cells, sumCellFlux, outerCirc, holeCirc, totalBoundary, half, step };
  }, [spec, effectiveN]);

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

    const pad = 44;
    const boxSize = Math.min(w, h) - pad * 2;
    const ox = (w - boxSize) * 0.5;
    const oy = (h - boxSize) * 0.5;

    const toScreen = (x: number, y: number) => ({
      x: ox + ((x + metrics.half) / (2 * metrics.half)) * boxSize,
      y: oy + ((metrics.half - y) / (2 * metrics.half)) * boxSize,
    });

    const drawMiniArrow = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      width = 2.0,
      head = 7
    ) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 4) return;
      const ux = dx / len;
      const uy = dy / len;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();

      const mx = (x1 + x2) * 0.5 + ux * 2;
      const my = (y1 + y2) * 0.5 + uy * 2;
      ctx.beginPath();
      ctx.moveTo(mx + ux * head * 0.6, my + uy * head * 0.6);
      ctx.lineTo(mx - ux * head * 0.6 - uy * head * 0.5, my - uy * head * 0.6 + ux * head * 0.5);
      ctx.lineTo(mx - ux * head * 0.6 + uy * head * 0.5, my - uy * head * 0.6 - ux * head * 0.5);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    // 1. Draw cell interiors colored by dω density
    for (const c of metrics.cells) {
      const p00 = toScreen(c.x0, c.y0);
      const p11 = toScreen(c.x1, c.y1);
      const cw = p11.x - p00.x;
      const ch = p00.y - p11.y;

      if (c.isHole) {
        // Topological hole visual
        ctx.fillStyle = '#050810';
        ctx.fillRect(p00.x, p11.y, cw, ch);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(p00.x + 1, p11.y + 1, cw - 2, ch - 2);
        ctx.setLineDash([]);

        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('孔洞 Hole', p00.x + cw * 0.5, p11.y + ch * 0.48);
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fde68a';
        ctx.fillText('∮ = -2π', p00.x + cw * 0.5, p11.y + ch * 0.66);
        ctx.textAlign = 'left';
        continue;
      }

      const avgCurl = c.flux / (metrics.step * metrics.step);
      const intensity = Math.min(0.42, Math.abs(avgCurl) * 0.16);
      if (Math.abs(avgCurl) < 0.02) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.05)';
      } else if (avgCurl > 0) {
        ctx.fillStyle = `rgba(52, 211, 153, ${intensity.toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(251, 113, 133, ${intensity.toFixed(3)})`;
      }
      ctx.fillRect(p00.x, p11.y, cw, ch);

      // Draw local curl indicator ring inside each cell
      const mx = p00.x + cw * 0.5;
      const my = p11.y + ch * 0.5;
      if (Math.abs(avgCurl) > 0.04) {
        const rad = Math.min(cw, ch) * 0.24;
        const pos = avgCurl > 0;
        ctx.beginPath();
        ctx.arc(mx, my, rad, pos ? 0.35 : Math.PI - 0.35, pos ? Math.PI * 1.7 : -Math.PI * 0.7, pos);
        ctx.strokeStyle = pos ? 'rgba(52, 211, 153, 0.85)' : 'rgba(251, 113, 133, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        if (effectiveN <= 4) {
          ctx.font = '600 10.5px "JetBrains Mono", monospace';
          ctx.fillStyle = pos ? '#a7f3d0' : '#fecdd3';
          ctx.textAlign = 'center';
          ctx.fillText(`${c.flux >= 0 ? '+' : ''}${c.flux.toFixed(2)}`, mx, my + 4);
          ctx.textAlign = 'left';
        }
      }

      // Draw shrinking inner micro-loop edges showing opposite shared-edge cancellation!
      const inset = 5 + (1 - cancelBlend) * 7;
      const interiorAlpha = Math.max(0.08, 1 - cancelBlend * 0.92);
      const leftIsBoundary = c.ix === 0 || (spec.hasHole && c.ix - 1 === Math.floor(effectiveN / 2) && c.iy === Math.floor(effectiveN / 2));
      const rightIsBoundary = c.ix === effectiveN - 1 || (spec.hasHole && c.ix + 1 === Math.floor(effectiveN / 2) && c.iy === Math.floor(effectiveN / 2));
      const bottomIsBoundary = c.iy === 0 || (spec.hasHole && c.ix === Math.floor(effectiveN / 2) && c.iy - 1 === Math.floor(effectiveN / 2));
      const topIsBoundary = c.iy === effectiveN - 1 || (spec.hasHole && c.ix === Math.floor(effectiveN / 2) && c.iy + 1 === Math.floor(effectiveN / 2));

      const xL = p00.x + (leftIsBoundary ? 2 : inset);
      const xR = p11.x - (rightIsBoundary ? 2 : inset);
      const yB = p00.y - (bottomIsBoundary ? 2 : inset);
      const yT = p11.y + (topIsBoundary ? 2 : inset);

      const intColor = `rgba(251, 113, 133, ${interiorAlpha.toFixed(2)})`;
      const bndColor = '#fbbf24';

      // Bottom edge: L -> R
      drawMiniArrow(xL, yB, xR, yB, bottomIsBoundary ? bndColor : intColor, bottomIsBoundary ? 2.8 : 1.5, bottomIsBoundary ? 8 : 5.5);
      // Right edge: B -> T
      drawMiniArrow(xR, yB, xR, yT, rightIsBoundary ? bndColor : intColor, rightIsBoundary ? 2.8 : 1.5, rightIsBoundary ? 8 : 5.5);
      // Top edge: R -> L
      drawMiniArrow(xR, yT, xL, yT, topIsBoundary ? bndColor : intColor, topIsBoundary ? 2.8 : 1.5, topIsBoundary ? 8 : 5.5);
      // Left edge: T -> B
      drawMiniArrow(xL, yT, xL, yB, leftIsBoundary ? bndColor : intColor, leftIsBoundary ? 2.8 : 1.5, leftIsBoundary ? 8 : 5.5);
    }

    // 2. Optional background 1-form / dual vector arrows
    if (showVectors) {
      const vn = 7;
      for (let i = 0; i <= vn; i++) {
        for (let j = 0; j <= vn; j++) {
          const x = -metrics.half + (i / vn) * (2 * metrics.half);
          const y = -metrics.half + (j / vn) * (2 * metrics.half);
          if (spec.hasHole && Math.hypot(x, y) < 0.45) continue;
          const [P, Q] = spec.evalPQ(x, y);
          const mag = Math.hypot(P, Q);
          if (mag < 1e-4) continue;
          const s = Math.min(18, 6 + mag * 7);
          const ux = P / mag;
          const uy = Q / mag;
          const p = toScreen(x, y);
          const p2 = { x: p.x + ux * s, y: p.y - uy * s };

          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
          ctx.lineWidth = 1.3;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(p2.x, p2.y, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.fill();
        }
      }
    }

    // Outer boundary glow annotation
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(ox, oy, boxSize, boxSize);

    ctx.font = '600 11.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('∂Ω (正向外边界环流 ∮ω)', ox + 6, oy - 12);
    ctx.fillStyle = '#34d399';
    ctx.fillText('内部格胞微通量 ∬ dω', ox + boxSize - 148, oy + boxSize + 22);

    ctx.restore();
  }, [metrics, cancelBlend, showVectors, spec, effectiveN]);

  return (
    <div className="lab-frame">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-pill rose">LAB 03 · STOKES &amp; DEC</span>
          <h3 className="lab-title">广义斯托克斯定理可视化：内部共享边抵消与上同调孔洞</h3>
        </div>
        <button
          type="button"
          className="lab-ask-ai-btn"
          onClick={() =>
            onAskAI(
              `我正在看「广义斯托克斯定理实验室」的「${spec.name}」（${spec.formula}），当前剖分为 ${effectiveN}×${effectiveN} 网格，∬dω = ${metrics.sumCellFlux.toFixed(
                3
              )}，∮∂Ω ω = ${metrics.totalBoundary.toFixed(
                3
              )}。为什么内部共享边互相抵消直接等价于 ∂²=0 和 d²=0？在离散外微积分（DEC）和拓扑深度学习里是怎么写成矩阵 B₁、B₂ 的？`
            )
          }
        >
          <Sparkles size={14} /> 问 AI 解释对偶与 DEC
        </button>
      </div>

      <div className="lab-body">
        <div className="lab-canvas-wrap">
          <canvas ref={canvasRef} />
          <div className="canvas-hint">琥珀色 = 未抵消边界 ∂Ω · 玫红双箭头 = 相邻格胞互消的内部共享边</div>
        </div>

        <div className="lab-controls">
          <div className="control-group">
            <div className="control-label">
              <span>选择 1-形式场 ω</span>
            </div>
            <div className="seg-group">
              {(Object.keys(FIELDS) as FieldId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${fieldId === id ? 'active-rose' : ''}`}
                  onClick={() => setFieldId(id)}
                >
                  {FIELDS[id].name}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>网格细分密度 (DEC 单元)</span>
              <span className="control-value">
                {effectiveN} × {effectiveN}
              </span>
            </div>
            <input
              type="range"
              className="lab-slider"
              min={1}
              max={6}
              step={1}
              value={gridN}
              onChange={(e) => setGridN(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>内部共享边正负抵消演进</span>
              <span className="control-value">{Math.round(cancelBlend * 100)}%</span>
            </div>
            <input
              type="range"
              className="lab-slider"
              min={0}
              max={1}
              step={0.02}
              value={cancelBlend}
              onChange={(e) => setCancelBlend(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <button
              type="button"
              className={`toggle-chip ${showVectors ? 'on' : ''}`}
              onClick={() => setShowVectors((v) => !v)}
            >
              <span className="legend-dot" style={{ background: '#38bdf8' }} /> 显示 1-形式对偶流向箭头
            </button>
          </div>

          <div className="lab-readout">
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: '#e2e8f0', marginBottom: '0.4rem' }}>
              {spec.formula}
              <br />
              <span style={{ color: '#fb7185' }}>{spec.dFormula}</span>
            </div>
            <div className="lab-readout-row">
              <span>内部微通量之和 ∬_Ω dω</span>
              <strong style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>
                {metrics.sumCellFlux.toFixed(4)}
              </strong>
            </div>
            <div className="lab-readout-row">
              <span>外边界环路积分 ∮_外 ω</span>
              <strong style={{ color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                {metrics.outerCirc.toFixed(4)}
              </strong>
            </div>
            {spec.hasHole && (
              <div className="lab-readout-row">
                <span>孔洞内边界积分 ∮_洞 ω</span>
                <strong style={{ color: '#fb7185', fontFamily: 'var(--font-mono)' }}>
                  {metrics.holeCirc.toFixed(4)}
                </strong>
              </div>
            )}
            <div className="lab-readout-row">
              <span>总边界积分 ∫_∂Ω ω</span>
              <strong style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                {metrics.totalBoundary.toFixed(4)}
              </strong>
            </div>
            <div className="lab-readout-note">{spec.insight}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
