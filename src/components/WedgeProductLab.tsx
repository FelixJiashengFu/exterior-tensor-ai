import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, ArrowLeftRight, Minimize2, RotateCcw } from 'lucide-react';

interface WedgeProductLabProps {
  onAskAI: (prompt: string) => void;
}

type DragTarget = 'alpha' | 'beta' | 'v' | 'u' | null;

export const WedgeProductLab: React.FC<WedgeProductLabProps> = ({ onAskAI }) => {
  const [mode, setMode] = useState<'covectors' | 'pairing'>('covectors');
  // 1-form α = a1 dx + a2 dy, β = b1 dx + b2 dy
  const [alpha, setAlpha] = useState({ x: 1.5, y: 0.4 });
  const [beta, setBeta] = useState({ x: -0.35, y: 1.35 });
  // Tangent vectors u, v ∈ T_pM
  const [vecV, setVecV] = useState({ x: 1.8, y: 1.1 });
  const [vecU, setVecU] = useState({ x: -0.9, y: 1.7 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragTargetRef = useRef<DragTarget>(null);

  const detAlphaBeta = alpha.x * beta.y - alpha.y * beta.x;
  const detUV = vecV.x * vecU.y - vecV.y * vecU.x;
  const alphaOfV = alpha.x * vecV.x + alpha.y * vecV.y;
  const betaOfV = beta.x * vecV.x + beta.y * vecV.y;
  const wedgePairing = detAlphaBeta * detUV;

  const scalePx = 76;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width);
    const h = Math.max(380, rect.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const toScreen = (x: number, y: number) => ({ x: cx + x * scalePx, y: cy - y * scalePx });

    // Subtle background coordinate grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
    ctx.lineWidth = 1;
    for (let gx = -5; gx <= 5; gx++) {
      const p = toScreen(gx, 0);
      ctx.beginPath();
      ctx.moveTo(p.x, 0);
      ctx.lineTo(p.x, h);
      ctx.stroke();
    }
    for (let gy = -4; gy <= 4; gy++) {
      const p = toScreen(0, gy);
      ctx.beginPath();
      ctx.moveTo(0, p.y);
      ctx.lineTo(w, p.y);
      ctx.stroke();
    }

    // 1. If det(α, β) is non-negligible, shade the oriented 2-form cell lattice (honeycomb tubes in 2D!)
    const absDet = Math.abs(detAlphaBeta);
    if (absDet > 0.08) {
      // Cell basis vectors in R^2 satisfy α(e1)=1, β(e1)=0 and α(e2)=0, β(e2)=1
      const e1 = { x: beta.y / detAlphaBeta, y: -beta.x / detAlphaBeta };
      const e2 = { x: -alpha.y / detAlphaBeta, y: alpha.x / detAlphaBeta };
      const positive = detAlphaBeta > 0;

      const maxCells = 7;
      for (let i = -maxCells; i <= maxCells; i++) {
        for (let j = -maxCells; j <= maxCells; j++) {
          const p0 = { x: i * e1.x + j * e2.x, y: i * e1.y + j * e2.y };
          const p1 = { x: p0.x + e1.x, y: p0.y + e1.y };
          const p2 = { x: p1.x + e2.x, y: p1.y + e2.y };
          const p3 = { x: p0.x + e2.x, y: p0.y + e2.y };
          const s0 = toScreen(p0.x, p0.y);
          const s1 = toScreen(p1.x, p1.y);
          const s2 = toScreen(p2.x, p2.y);
          const s3 = toScreen(p3.x, p3.y);

          if (
            Math.max(s0.x, s1.x, s2.x, s3.x) < -20 ||
            Math.min(s0.x, s1.x, s2.x, s3.x) > w + 20 ||
            Math.max(s0.y, s1.y, s2.y, s3.y) < -20 ||
            Math.min(s0.y, s1.y, s2.y, s3.y) > h + 20
          ) {
            continue;
          }

          ctx.beginPath();
          ctx.moveTo(s0.x, s0.y);
          ctx.lineTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.lineTo(s3.x, s3.y);
          ctx.closePath();

          const checker = (i + j) & 1;
          const baseAlpha = Math.min(0.24, 0.06 + absDet * 0.05) * (checker ? 1.15 : 0.72);
          ctx.fillStyle = positive
            ? `rgba(52, 211, 153, ${baseAlpha.toFixed(3)})`
            : `rgba(251, 113, 133, ${baseAlpha.toFixed(3)})`;
          ctx.fill();

          // Tiny orientation curl arc in center of cells near origin
          if (Math.abs(i) <= 2 && Math.abs(j) <= 2 && absDet > 0.28) {
            const m = {
              x: (s0.x + s1.x + s2.x + s3.x) * 0.25,
              y: (s0.y + s1.y + s2.y + s3.y) * 0.25,
            };
            const r = Math.min(11, Math.max(5, 16 / Math.sqrt(absDet)));
            ctx.beginPath();
            ctx.arc(m.x, m.y, r, positive ? 0.3 : Math.PI - 0.3, positive ? Math.PI * 1.65 : -Math.PI * 0.65, positive);
            ctx.strokeStyle = positive ? 'rgba(52, 211, 153, 0.65)' : 'rgba(251, 113, 133, 0.65)';
            ctx.lineWidth = 1.25;
            ctx.stroke();
          }
        }
      }
    }

    // 2. Draw covector level stacks: α·x = k (Amber) and β·x = k (Violet)
    const drawCovectorStack = (c: { x: number; y: number }, color: string, label: string) => {
      const norm2 = c.x * c.x + c.y * c.y;
      if (norm2 < 0.01) return;
      const px = -c.y;
      const py = c.x;
      const norm = Math.sqrt(norm2);
      const ux = px / norm;
      const uy = py / norm;

      for (let k = -8; k <= 8; k++) {
        // Point on line c·x = k is (k / norm2) * c
        const baseX = (k * c.x) / norm2;
        const baseY = (k * c.y) / norm2;
        const a = toScreen(baseX - ux * 10, baseY - uy * 10);
        const b = toScreen(baseX + ux * 10, baseY + uy * 10);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = k === 0 ? color : color.replace('0.92', '0.38');
        ctx.lineWidth = k === 0 ? 2 : 1.15;
        ctx.stroke();
      }

      // Draw draggable handle at dual representation c
      const tip = toScreen(c.x, c.y);
      const origin = toScreen(0, 0);
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0b101b';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillStyle = color;
      ctx.fillText(label, tip.x + 11, tip.y - 6);
    };

    drawCovectorStack(alpha, 'rgba(251, 191, 36, 0.92)', 'α');
    drawCovectorStack(beta, 'rgba(167, 139, 250, 0.92)', 'β');

    // 3. Draw tangent vector(s) and oriented parallelogram
    const drawVecArrow = (vec: { x: number; y: number }, color: string, label: string) => {
      const o = toScreen(0, 0);
      const t = toScreen(vec.x, vec.y);
      const dx = t.x - o.x;
      const dy = t.y - o.y;
      const len = Math.hypot(dx, dy);
      if (len < 2) return;
      const ux = dx / len;
      const uy = dy / len;

      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(t.x - ux * 10, t.y - uy * 10);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.lineTo(t.x - ux * 12 - uy * 5.5, t.y - uy * 12 + ux * 5.5);
      ctx.lineTo(t.x - ux * 12 + uy * 5.5, t.y - uy * 12 - ux * 5.5);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Draggable handle halo
      ctx.beginPath();
      ctx.arc(t.x, t.y, 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = color;
      ctx.fillText(label, t.x + 12, t.y + 4);
    };

    if (mode === 'pairing') {
      // Shaded parallelogram spanned by v and u
      const s0 = toScreen(0, 0);
      const sV = toScreen(vecV.x, vecV.y);
      const sVU = toScreen(vecV.x + vecU.x, vecV.y + vecU.y);
      const sU = toScreen(vecU.x, vecU.y);
      ctx.beginPath();
      ctx.moveTo(s0.x, s0.y);
      ctx.lineTo(sV.x, sV.y);
      ctx.lineTo(sVU.x, sVU.y);
      ctx.lineTo(sU.x, sU.y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      drawVecArrow(vecV, '#38bdf8', 'v');
      drawVecArrow(vecU, '#2dd4bf', 'u');
    } else {
      drawVecArrow(vecV, '#38bdf8', 'v');
    }

    // Origin dot
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Collinearity warning badge if α ∧ β ≈ 0
    if (absDet < 0.08) {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.18)';
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.65)';
      ctx.lineWidth = 1.4;
      const bw = 246;
      const bh = 38;
      ctx.beginPath();
      ctx.roundRect(cx - bw / 2, 18, bw, bh, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fecdd3';
      ctx.font = '600 12px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('α 与 β 共线 → 格胞面积趋于无穷 → α ∧ β = 0！', cx, 41);
      ctx.textAlign = 'left';
    }

    ctx.restore();
  }, [alpha, beta, vecV, vecU, mode, detAlphaBeta]);

  const screenToMath = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width * 0.5) / scalePx;
    const y = -(e.clientY - rect.top - rect.height * 0.5) / scalePx;
    return { x: Math.max(-2.6, Math.min(2.6, x)), y: Math.max(-2.2, Math.min(2.2, y)) };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = screenToMath(e);
    const candidates: Array<{ id: DragTarget; pt: { x: number; y: number } }> = [
      { id: 'alpha', pt: alpha },
      { id: 'beta', pt: beta },
      { id: 'v', pt: vecV },
    ];
    if (mode === 'pairing') candidates.push({ id: 'u', pt: vecU });

    let best: DragTarget = null;
    let bestD = 0.45;
    for (const c of candidates) {
      const d = Math.hypot(p.x - c.pt.x, p.y - c.pt.y);
      if (d < bestD) {
        bestD = d;
        best = c.id;
      }
    }
    dragTargetRef.current = best;
    if (best) e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const target = dragTargetRef.current;
    if (!target) return;
    const p = screenToMath(e);
    const rounded = { x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)) };
    if (target === 'alpha') setAlpha(rounded);
    else if (target === 'beta') setBeta(rounded);
    else if (target === 'v') setVecV(rounded);
    else if (target === 'u') setVecU(rounded);
  };

  const handlePointerUp = () => {
    dragTargetRef.current = null;
  };

  return (
    <div className="lab-frame">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-pill emerald">LAB 02 · WEDGE PRODUCT ∧</span>
          <h3 className="lab-title">楔积与微分形式几何工坊：层片、蜂巢格胞与反对称性</h3>
        </div>
        <button
          type="button"
          className="lab-ask-ai-btn"
          onClick={() =>
            onAskAI(
              `在「楔积几何工坊」中，我设置 α = ${alpha.x}dx + ${alpha.y}dy，β = ${beta.x}dx + ${beta.y}dy，算得 α∧β = ${detAlphaBeta.toFixed(
                2
              )} dx∧dy。为什么 1-形式画成平行层片，而 2-形式 α∧β 可以看成有向格胞/蜂巢？这和行列式以及 AI 中的体积变化雅可比有什么关系？`
            )
          }
        >
          <Sparkles size={14} /> 问 AI 解释当前楔积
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
            style={{ cursor: 'crosshair' }}
          />
          <div className="canvas-hint">直接拖拽画布上的 α、β 或向量端点 v{mode === 'pairing' ? '、u' : ''}</div>
        </div>

        <div className="lab-controls">
          <div className="control-group">
            <div className="control-label">
              <span>交互模式</span>
            </div>
            <div className="seg-group">
              <button
                type="button"
                className={`seg-btn ${mode === 'covectors' ? 'active-emerald' : ''}`}
                onClick={() => setMode('covectors')}
              >
                1-形式层片 & α ∧ β
              </button>
              <button
                type="button"
                className={`seg-btn ${mode === 'pairing' ? 'active' : ''}`}
                onClick={() => setMode('pairing')}
              >
                2-形式配对 (α∧β)(v, u)
              </button>
            </div>
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>一键几何实验</span>
            </div>
            <div className="seg-group">
              <button
                type="button"
                className="seg-btn"
                onClick={() => {
                  const prevA = { ...alpha };
                  setAlpha({ ...beta });
                  setBeta(prevA);
                }}
              >
                <ArrowLeftRight size={13} style={{ verticalAlign: -2 }} /> 交换 α↔β
              </button>
              <button
                type="button"
                className="seg-btn"
                onClick={() => {
                  setBeta({ x: Number((alpha.x * 0.85).toFixed(2)), y: Number((alpha.y * 0.85).toFixed(2)) });
                }}
              >
                <Minimize2 size={13} style={{ verticalAlign: -2 }} /> 令 α∥β (归零)
              </button>
              <button
                type="button"
                className="seg-btn"
                onClick={() => {
                  setAlpha({ x: 1, y: 0 });
                  setBeta({ x: 0, y: 1 });
                }}
              >
                <RotateCcw size={13} style={{ verticalAlign: -2 }} /> dx ∧ dy
              </button>
            </div>
          </div>

          <div className="control-group">
            <div className="control-label">
              <span style={{ color: '#fbbf24' }}>α = a₁ dx + a₂ dy</span>
              <span className="control-value" style={{ color: '#fbbf24' }}>
                ({alpha.x.toFixed(2)}, {alpha.y.toFixed(2)})
              </span>
            </div>
            <input
              type="range"
              className="lab-slider"
              min={-2.2}
              max={2.2}
              step={0.05}
              value={alpha.x}
              onChange={(e) => setAlpha((a) => ({ ...a, x: Number(e.target.value) }))}
            />
            <input
              type="range"
              className="lab-slider"
              min={-2.2}
              max={2.2}
              step={0.05}
              value={alpha.y}
              onChange={(e) => setAlpha((a) => ({ ...a, y: Number(e.target.value) }))}
            />
          </div>

          <div className="control-group">
            <div className="control-label">
              <span style={{ color: '#a78bfa' }}>β = b₁ dx + b₂ dy</span>
              <span className="control-value" style={{ color: '#a78bfa' }}>
                ({beta.x.toFixed(2)}, {beta.y.toFixed(2)})
              </span>
            </div>
            <input
              type="range"
              className="lab-slider"
              min={-2.2}
              max={2.2}
              step={0.05}
              value={beta.x}
              onChange={(e) => setBeta((b) => ({ ...b, x: Number(e.target.value) }))}
            />
            <input
              type="range"
              className="lab-slider"
              min={-2.2}
              max={2.2}
              step={0.05}
              value={beta.y}
              onChange={(e) => setBeta((b) => ({ ...b, y: Number(e.target.value) }))}
            />
          </div>

          <div className="lab-readout">
            <div className="lab-readout-row">
              <span>楔积 α ∧ β 系数</span>
              <strong
                style={{
                  color: detAlphaBeta >= 0 ? '#34d399' : '#fb7185',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {detAlphaBeta >= 0 ? '+' : ''}
                {detAlphaBeta.toFixed(2)} dx∧dy
              </strong>
            </div>
            <div className="lab-readout-row">
              <span>定向 (Orientation)</span>
              <span
                style={{
                  color: Math.abs(detAlphaBeta) < 0.08 ? '#94a3b8' : detAlphaBeta > 0 ? '#34d399' : '#fb7185',
                  fontWeight: 600,
                }}
              >
                {Math.abs(detAlphaBeta) < 0.08
                  ? '退化 (= 0)'
                  : detAlphaBeta > 0
                  ? '正定向 (+ 逆时针)'
                  : '负定向 (- 顺时针)'}
              </span>
            </div>
            <div className="lab-readout-row">
              <span>向量穿层数 α(v) / β(v)</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                {alphaOfV.toFixed(2)} / {betaOfV.toFixed(2)}
              </span>
            </div>
            {mode === 'pairing' && (
              <div className="lab-readout-row">
                <span>有向格胞计数 (α∧β)(v,u)</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: '#34d399' }}>
                  {wedgePairing.toFixed(2)}
                </strong>
              </div>
            )}
            <div className="lab-readout-note">
              点击「交换 α↔β」，立刻看见格胞颜色由翠绿转为玫红、系数反号；点击「令 α∥β」，两组层片重合，格胞消失——这就是反对称张量与行列式体积元（Normalizing Flow 雅可比）的几何本质。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
