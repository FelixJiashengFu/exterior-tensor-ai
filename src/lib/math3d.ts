export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
export const vAdd = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const vSub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const vScale = (a: Vec3, s: number): Vec3 => ({ x: a.x * s, y: a.y * s, z: a.z * s });
export const vDot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const vCross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
export const vNorm = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
export const vNormalize = (a: Vec3): Vec3 => {
  const n = vNorm(a);
  return n > 1e-9 ? vScale(a, 1 / n) : { x: 0, y: 0, z: 1 };
};

export interface Camera3D {
  yaw: number;
  pitch: number;
  distance: number;
  fov: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  depth: number;
  scale: number;
}

export function rotatePoint(p: Vec3, yaw: number, pitch: number): Vec3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x1 = p.x * cy - p.z * sy;
  const z1 = p.x * sy + p.z * cy;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const y2 = p.y * cp - z1 * sp;
  const z2 = p.y * sp + z1 * cp;
  return { x: x1, y: y2, z: z2 };
}

export function project3D(
  p: Vec3,
  cam: Camera3D,
  width: number,
  height: number
): ProjectedPoint {
  const r = rotatePoint(p, cam.yaw, cam.pitch);
  const z = cam.distance - r.z;
  const clampedZ = Math.max(0.3, z);
  const f = (Math.min(width, height) * 0.52 * cam.fov) / clampedZ;
  return {
    x: width * 0.5 + r.x * f,
    y: height * 0.5 - r.y * f,
    depth: r.z,
    scale: f,
  };
}

export type ManifoldId = 'sphere' | 'torus' | 'saddle' | 'landscape';

export interface ManifoldSample {
  p: Vec3;
  eu: Vec3;
  ev: Vec3;
  normal: Vec3;
  /** First fundamental form components g_11, g_12, g_22 */
  g11: number;
  g12: number;
  g22: number;
  /** Orthonormal tangent frame e1, e2 */
  t1: Vec3;
  t2: Vec3;
  /** Approximate Gaussian curvature K */
  curvature: number;
}

export interface ManifoldMeta {
  id: ManifoldId;
  name: string;
  symbol: string;
  uRange: [number, number];
  vRange: [number, number];
  uSteps: number;
  vSteps: number;
  closedU?: boolean;
  closedV?: boolean;
  description: string;
  aiNote: string;
}

export const MANIFOLDS: Record<ManifoldId, ManifoldMeta> = {
  sphere: {
    id: 'sphere',
    name: '球面',
    symbol: 'S^2',
    uRange: [0, Math.PI * 2],
    vRange: [0.22, Math.PI - 0.22],
    uSteps: 34,
    vSteps: 22,
    closedU: true,
    description: '常正高斯曲率 K = 1/R² > 0。没有全局无奇点的坐标系（毛球定理），绕闭合回路平行移动会产生非零和乐旋转角。',
    aiNote: '球面 CNN / 天气大模型（GraphCast, Pangu-Weather）与方向分布（SO(3) 扩散）的典型底流形。',
  },
  torus: {
    id: 'torus',
    name: '环面',
    symbol: 'T^2',
    uRange: [0, Math.PI * 2],
    vRange: [0, Math.PI * 2],
    uSteps: 36,
    vSteps: 22,
    closedU: true,
    closedV: true,
    description: '外圈曲率 K > 0，内圈曲率 K < 0，顶底环 K = 0；拥有两个不可缩的拓扑孔洞（第一贝蒂数 b₁ = 2）。',
    aiNote: '蛋白质二面角（φ, ψ Ramachandran 空间）与分子扭转角扩散模型（Torsional Diffusion）的自然流形。',
  },
  saddle: {
    id: 'saddle',
    name: '双曲马鞍面',
    symbol: '\\mathbb{H}_\\text{loc}',
    uRange: [-1.45, 1.45],
    vRange: [-1.45, 1.45],
    uSteps: 24,
    vSteps: 24,
    description: '处处负高斯曲率 K < 0，测地线呈指数发散，切空间在两个主方向上向相反侧弯曲。',
    aiNote: '层级图嵌入（双曲神经网络 Hyperbolic GNN）与深度网络损失面鞍点几何的经典原型。',
  },
  landscape: {
    id: 'landscape',
    name: '弯曲统计流形',
    symbol: '\\mathcal{M}_\\theta',
    uRange: [-1.6, 1.6],
    vRange: [-1.6, 1.6],
    uSteps: 26,
    vSteps: 26,
    description: '局域曲率与度量张量 g_{ij} 随参数位置剧烈变化的非均匀流形，切向量与余切向量的尺度差异显著。',
    aiNote: '神经网络参数空间配合 Fisher 信息度量 g_{ij} 构成的黎曼流形，解释了自然梯度下降的几何本质。',
  },
};

export function evalManifoldPoint(id: ManifoldId, u: number, v: number): Vec3 {
  switch (id) {
    case 'sphere': {
      const R = 1.45;
      return {
        x: R * Math.sin(v) * Math.cos(u),
        y: R * Math.cos(v),
        z: R * Math.sin(v) * Math.sin(u),
      };
    }
    case 'torus': {
      const R = 1.28;
      const r = 0.52;
      const ring = R + r * Math.cos(v);
      return {
        x: ring * Math.cos(u),
        y: r * Math.sin(v),
        z: ring * Math.sin(u),
      };
    }
    case 'saddle': {
      return {
        x: u,
        y: 0.44 * (u * u - v * v),
        z: v,
      };
    }
    case 'landscape': {
      const r2 = u * u + v * v;
      const h =
        0.92 * Math.exp(-r2 * 0.65) -
        0.38 * Math.exp(-((u - 0.85) ** 2 + (v + 0.55) ** 2) * 1.4) +
        0.16 * Math.sin(1.7 * u) * Math.cos(1.4 * v);
      return { x: u, y: h - 0.15, z: v };
    }
  }
}

export function sampleManifold(id: ManifoldId, u: number, v: number): ManifoldSample {
  const eps = 1e-4;
  const p = evalManifoldPoint(id, u, v);
  const pu1 = evalManifoldPoint(id, u + eps, v);
  const pu0 = evalManifoldPoint(id, u - eps, v);
  const pv1 = evalManifoldPoint(id, u, v + eps);
  const pv0 = evalManifoldPoint(id, u, v - eps);

  const eu = vScale(vSub(pu1, pu0), 0.5 / eps);
  const ev = vScale(vSub(pv1, pv0), 0.5 / eps);
  const rawN = vCross(ev, eu);
  const normal = vNormalize(rawN);

  const g11 = vDot(eu, eu);
  const g12 = vDot(eu, ev);
  const g22 = vDot(ev, ev);

  const t1 = vNormalize(eu);
  const t2 = vNormalize(vCross(normal, t1));

  // Second fundamental form via finite differences for accurate Gaussian curvature K
  const puu = vScale(vSub(vAdd(pu1, pu0), vScale(p, 2)), 1 / (eps * eps));
  const pvv = vScale(vSub(vAdd(pv1, pv0), vScale(p, 2)), 1 / (eps * eps));
  const puv = vScale(
    vSub(
      vSub(evalManifoldPoint(id, u + eps, v + eps), evalManifoldPoint(id, u + eps, v - eps)),
      vSub(evalManifoldPoint(id, u - eps, v + eps), evalManifoldPoint(id, u - eps, v - eps))
    ),
    0.25 / (eps * eps)
  );

  const L = vDot(puu, normal);
  const M = vDot(puv, normal);
  const N = vDot(pvv, normal);
  const detG = Math.max(1e-8, g11 * g22 - g12 * g12);
  const curvature = (L * N - M * M) / detG;

  return { p, eu, ev, normal, g11, g12, g22, t1, t2, curvature };
}

export function drawArrow3D(
  ctx: CanvasRenderingContext2D,
  from: Vec3,
  to: Vec3,
  cam: Camera3D,
  w: number,
  h: number,
  color: string,
  lineWidth = 2.6,
  headSize = 9
) {
  const a = project3D(from, cam, w, h);
  const b = project3D(to, cam, w, h);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';

  const ux = dx / len;
  const uy = dy / len;
  const backX = b.x - ux * headSize;
  const backY = b.y - uy * headSize;

  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(backX, backY);
  ctx.stroke();

  const px = -uy;
  const py = ux;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(backX + px * (headSize * 0.45), backY + py * (headSize * 0.45));
  ctx.lineTo(backX - px * (headSize * 0.45), backY - py * (headSize * 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
