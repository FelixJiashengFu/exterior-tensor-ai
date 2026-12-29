import React, { useEffect, useRef, useState } from 'react';
import {
  Camera3D,
  drawArrow3D,
  evalManifoldPoint,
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

interface HeroManifoldCanvasProps {
  onAskAI?: (prompt: string) => void;
}

export const HeroManifoldCanvas: React.FC<HeroManifoldCanvasProps> = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camRef = useRef<Camera3D>({ yaw: 0.65, pitch: 0.42, distance: 4.9, fov: 1.5 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const [liveStats, setLiveStats] = useState({ pairing: 1.42, curvature: 0.48, u: 0.0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let t = 0;
    let frameCount = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, rect.width);
      const h = Math.max(320, rect.height);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      if (!dragRef.current.active) {
        camRef.current.yaw += 0.0028;
      }
      t += 0.0085;
      const cam = camRef.current;

      // Render torus manifold mesh with painter's algorithm
      const uSteps = 34;
      const vSteps = 18;
      const quads: Array<{ pts: Array<{ x: number; y: number }>; depth: number; light: number; outer: boolean }> = [];
      const lightDir = vNormalize({ x: 0.5, y: 0.85, z: 0.7 });

      for (let i = 0; i < uSteps; i++) {
        const u0 = (i / uSteps) * Math.PI * 2;
        const u1 = ((i + 1) / uSteps) * Math.PI * 2;
        for (let j = 0; j < vSteps; j++) {
          const v0 = (j / vSteps) * Math.PI * 2;
          const v1 = ((j + 1) / vSteps) * Math.PI * 2;

          const p00 = evalManifoldPoint('torus', u0, v0);
          const p10 = evalManifoldPoint('torus', u1, v0);
          const p11 = evalManifoldPoint('torus', u1, v1);
          const p01 = evalManifoldPoint('torus', u0, v1);

          const c00 = project3D(p00, cam, w, h);
          const c10 = project3D(p10, cam, w, h);
          const c11 = project3D(p11, cam, w, h);
          const c01 = project3D(p01, cam, w, h);

          const e1 = vSub(p10, p00);
          const e2 = vSub(p01, p00);
          const n = vNormalize(vCross(e2, e1));
          const light = Math.max(0.14, vDot(n, lightDir) * 0.7 + 0.35);
          const depth = (c00.depth + c10.depth + c11.depth + c01.depth) * 0.25;
          quads.push({
            pts: [c00, c10, c11, c01],
            depth,
            light,
            outer: Math.cos((v0 + v1) * 0.5) > 0,
          });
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

        const alpha = 0.24 + q.light * 0.36;
        if (q.outer) {
          ctx.fillStyle = `rgba(38, 62, 112, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(54, 41, 102, ${alpha.toFixed(3)})`;
        }
        ctx.fill();
        ctx.strokeStyle = `rgba(148, 163, 184, ${(0.08 + q.light * 0.14).toFixed(3)})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      // Moving point p(t) on torus carrying fiber objects
      const u = t * 0.75;
      const v = 0.65 + 0.5 * Math.sin(t * 1.1);
      const sample = sampleManifold('torus', u, v);
      const pLift = vAdd(sample.p, vScale(sample.normal, 0.03));

      // Draw translucent tangent plane T_pM
      const half = 0.64;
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
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Draw covector 1-form stack (Amber parallel oriented lines inside tangent plane)
      const alphaAngle = 0.45 + 0.35 * Math.sin(t * 0.6);
      const aDir = vAdd(vScale(sample.t1, Math.cos(alphaAngle)), vScale(sample.t2, Math.sin(alphaAngle)));
      const aPerp = vAdd(vScale(sample.t1, -Math.sin(alphaAngle)), vScale(sample.t2, Math.cos(alphaAngle)));

      for (let k = -3; k <= 3; k++) {
        const offset = k * 0.16;
        const lineA = vAdd(pLift, vAdd(vScale(aDir, offset), vScale(aPerp, -0.52)));
        const lineB = vAdd(pLift, vAdd(vScale(aDir, offset), vScale(aPerp, 0.52)));
        const pa = project3D(lineA, cam, w, h);
        const pb = project3D(lineB, cam, w, h);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = k === 0 ? 'rgba(251, 191, 36, 0.92)' : 'rgba(251, 191, 36, 0.48)';
        ctx.lineWidth = k === 0 ? 1.8 : 1.15;
        ctx.stroke();
      }

      // Draw oriented 2-form parallelogram (Emerald)
      const vecV = vAdd(vScale(sample.t1, 0.52), vScale(sample.t2, 0.22));
      const vecW = vAdd(vScale(sample.t1, -0.14), vScale(sample.t2, 0.44));
      const wPts = [pLift, vAdd(pLift, vecV), vAdd(vAdd(pLift, vecV), vecW), vAdd(pLift, vecW)].map((pt) =>
        project3D(pt, cam, w, h)
      );
      ctx.beginPath();
      ctx.moveTo(wPts[0].x, wPts[0].y);
      ctx.lineTo(wPts[1].x, wPts[1].y);
      ctx.lineTo(wPts[2].x, wPts[2].y);
      ctx.lineTo(wPts[3].x, wPts[3].y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Draw contravariant tangent vector v (Cyan) & secondary vector w (Emerald)
      drawArrow3D(ctx, pLift, vAdd(pLift, vScale(vecV, 1.3)), cam, w, h, '#38bdf8', 2.8, 10);
      drawArrow3D(ctx, pLift, vAdd(pLift, vScale(vecW, 1.15)), cam, w, h, '#34d399', 2.2, 8);

      // Draw base point p
      const pp = project3D(pLift, cam, w, h);
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Crisp inline canvas annotations with translucent pill backdrops + 2D overlap avoidance
      ctx.font = '600 11.5px "JetBrains Mono", monospace';
      const padX = 7;
      const bh = 21;
      const computeBox = (text: string, x: number, y: number) => {
        const bw = ctx.measureText(text).width + padX * 2;
        const bx = Math.max(10, Math.min(w - bw - 10, x));
        const by = Math.max(46, Math.min(h - 56, y - 14));
        return { text, x: bx, y: by, w: bw, h: bh };
      };

      const tipV = project3D(vAdd(pLift, vScale(vecV, 1.55)), cam, w, h);
      const cornerLbl = pc[0]; // Opposite corner from vecV tip for better natural separation
      const boxV = computeBox('v ∈ T_pM', tipV.x + 10, tipV.y + 4);
      const boxA = computeBox('α ∈ T*_pM', cornerLbl.x - 16, cornerLbl.y - 16);

      // Guaranteed non-overlapping adjustment at all 360° camera/orbit angles
      const horizOverlap = boxV.x < boxA.x + boxA.w + 6 && boxA.x < boxV.x + boxV.w + 6;
      const vertOverlap = boxV.y < boxA.y + boxA.h + 6 && boxA.y < boxV.y + boxV.h + 6;
      if (horizOverlap && vertOverlap) {
        const pushUp = boxV.y - bh - 8;
        const pushDown = boxV.y + bh + 8;
        boxA.y = pushUp >= 46 ? pushUp : Math.min(h - 56, pushDown);
      }

      const drawBox = (box: { text: string; x: number; y: number; w: number; h: number }, color: string, border: string) => {
        ctx.fillStyle = 'rgba(11, 16, 27, 0.86)';
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(box.x, box.y, box.w, box.h, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.fillText(box.text, box.x + padX, box.y + 14.5);
      };

      drawBox(boxV, '#38bdf8', 'rgba(56, 189, 248, 0.45)');
      drawBox(boxA, '#fbbf24', 'rgba(251, 191, 36, 0.45)');

      ctx.restore();

      frameCount++;
      if (frameCount % 12 === 0) {
        const pairing = vDot(vScale(vecV, 1.3), aDir) / 0.16;
        setLiveStats({
          pairing: Number(pairing.toFixed(2)),
          curvature: Number(sample.curvature.toFixed(2)),
          u: Number(((u % (Math.PI * 2)) * (180 / Math.PI)).toFixed(0)),
        });
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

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
    camRef.current.pitch = Math.max(-1.1, Math.min(1.1, camRef.current.pitch + dy * 0.008));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: '22px',
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 20% 15%, rgba(56, 189, 248, 0.14), transparent 50%), radial-gradient(circle at 82% 82%, rgba(167, 139, 250, 0.16), transparent 50%), #0b101b',
        border: '1px solid rgba(148, 163, 184, 0.22)',
        boxShadow: '0 26px 60px -22px rgba(7, 11, 20, 0.62)',
        height: '420px',
      }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ width: '100%', height: '100%', display: 'block', cursor: 'grab' }}
      />
      <div
        style={{
          position: 'absolute',
          top: '0.85rem',
          left: '0.95rem',
          right: '0.95rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            color: '#cbd5e1',
            background: 'rgba(11, 16, 27, 0.72)',
            backdropFilter: 'blur(8px)',
            padding: '0.28rem 0.65rem',
            borderRadius: '999px',
            border: '1px solid rgba(148, 163, 184, 0.2)',
          }}
        >
          流形 T² · 纤维丛截面演示
        </span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            color: '#a78bfa',
            background: 'rgba(11, 16, 27, 0.72)',
            padding: '0.28rem 0.65rem',
            borderRadius: '999px',
            border: '1px solid rgba(167, 139, 250, 0.28)',
          }}
        >
          拖动旋转视角
        </span>
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: '0.85rem',
          left: '0.95rem',
          right: '0.95rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.74rem',
            background: 'rgba(11, 16, 27, 0.78)',
            border: '1px solid rgba(251, 191, 36, 0.28)',
            color: '#fbbf24',
            padding: '0.28rem 0.6rem',
            borderRadius: '8px',
          }}
        >
          配对 α(v) = {liveStats.pairing.toFixed(2)} 层
        </div>
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.74rem',
            background: 'rgba(11, 16, 27, 0.78)',
            border: '1px solid rgba(251, 113, 133, 0.28)',
            color: '#fb7185',
            padding: '0.28rem 0.6rem',
            borderRadius: '8px',
          }}
        >
          高斯曲率 K = {liveStats.curvature >= 0 ? '+' : ''}
          {liveStats.curvature.toFixed(2)}
        </div>
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.74rem',
            background: 'rgba(11, 16, 27, 0.78)',
            border: '1px solid rgba(56, 189, 248, 0.28)',
            color: '#38bdf8',
            padding: '0.28rem 0.6rem',
            borderRadius: '8px',
          }}
        >
          底点方位 u = {liveStats.u}°
        </div>
      </div>
    </div>
  );
};
