import type { LabId } from '../course'
import type { CodeNote, Concept, Lesson } from './types'
const tex = String.raw

export const lesson: Lesson = {
  lead: '显微镜切片上留下 24 个荧光点。眼睛扫一眼就说它们排成了一圈，计算机手里却只有 24 对坐标，没有线，也没有内外之分。要把点连到多远，才能让机器数出中间那个洞？',
  parts: [
    {
      title: '三角形的边界没有端点',
      body: tex`点、线段、三角形、四面体依次是 0、1、2、3 维单形。一批单形若包含自己的每个面，相交时又只沿公共面相接，就组成单纯复形。给顶点排好顺序，$k$ 维单形的线性组合叫 $k$-链，全体记作 $C_k$。边界算子逐个删去顶点，符号正负交替，把 $C_k$ 送到 $C_{k-1}$。这样一串空间和映射称为链复形。`,
      math: tex`\partial_k[v_0,\dots,v_k]=\sum_{i=0}^k(-1)^i[v_0,\dots,\widehat{v_i},\dots,v_k],\qquad\partial_{k-1}\partial_k=0`,
      example: tex`三角形 $[0,1,2]$ 的边界是 $[1,2]-[0,2]+[0,1]$。再取一次边界，得到 $([2]-[1])-([2]-[0])+([1]-[0])=0$，每个顶点恰好出现两次，符号相反。把 $\partial_1,\partial_2$ 写成矩阵，就是第 4 章的关联矩阵 $B_1,B_2$，那里的 $B_1B_2=0$ 说的是同一件事。`,
    },
    {
      title: '算两个秩，数出一个洞',
      body: tex`边界为零的链叫闭链，能写成高一维链的边界的叫边缘链。边缘链一定闭。闭链空间除以边缘链空间得到同调群 $H_k$，它的维数叫贝蒂数 $\beta_k$。取实系数时，它就是第 7 章的 $b_k$，下一节的德拉姆定理说明两种定义给出同一个数。$\beta_0$ 数连通分支，$\beta_1$ 数填不掉的独立回路，$\beta_2$ 数空腔。系数取自一个域时，算出两个矩阵的秩就够了。`,
      math: tex`H_k=\ker\partial_k/\operatorname{im}\partial_{k+1},\qquad\beta_k=\dim C_k-\operatorname{rank}\partial_k-\operatorname{rank}\partial_{k+1}`,
      example: tex`空心三角形有 3 个点、3 条边，$\operatorname{rank}\partial_1=2$，于是 $\beta_0=3-2=1$，$\beta_1=3-2-0=1$。填上面以后 $\operatorname{rank}\partial_2=1$，$\beta_1$ 变为 0。换系数域可能改变结果。射影平面的 $(\beta_0,\beta_1,\beta_2)$ 用有理数算是 $(1,0,0)$，用 $\mathbb Z/2$ 算是 $(1,1,1)$。本章实验取 $\mathbb Z/2$，那里 $-1=1$，不必记录定向。`,
    },
    {
      title: '闭形式离恰当差多远',
      body: tex`第 3 章里，带孔区域上有闭而不恰当的形式。把闭形式空间除以恰当形式空间，差额就成了德拉姆上同调 $H^k_{\mathrm{dR}}(M)$。德拉姆定理说，光滑流形上沿闭链积分是一个配对，它把 $H^k_{\mathrm{dR}}(M)$ 等同于实系数同调 $H_k(M;\mathbb R)$ 的对偶空间。由斯托克斯定理，换成同类的形式或同类的闭链，积分不变。`,
      math: tex`H^k_{\mathrm{dR}}(M)=\frac{\ker(\mathrm d:\Omega^k\to\Omega^{k+1})}{\operatorname{im}(\mathrm d:\Omega^{k-1}\to\Omega^k)},\qquad\langle[\omega],[c]\rangle=\int_c\omega`,
      example: tex`去掉原点的平面上，角度形式绕单位圆一圈积分为 $2\pi$，所以它不恰当，$H^1_{\mathrm{dR}}$ 是一维。限制到右半平面 $x>0$，它等于 $\mathrm d\arctan(y/x)$，从 $(1,0)$ 到 $(1,1)$ 积分为 $\pi/4$。庞加莱引理概括了这个现象。在星形区域或可缩流形上，$k\ge1$ 的闭形式都恰当。$k=0$ 要除外，非零常数函数闭而不恰当。`,
    },
    {
      title: '把球面拆成两顶帽子',
      body: tex`大形状的上同调可以由小块拼出来。取两个开集 $U,V$ 覆盖流形 $M$，迈耶–维托里斯序列把 $M$、两块和交集的上同调排成一条长链。这条序列是正合的，也就是每个箭头的像恰好等于下一个箭头的核。因此各项有限维、两端为零的一段里，维数交错相加得零。下面的 $H$ 都指德拉姆上同调。`,
      math: tex`\cdots\to H^{k-1}(U\cap V)\to H^k(M)\to H^k(U)\oplus H^k(V)\to H^k(U\cap V)\to\cdots`,
      example: tex`把球面盖上两顶略微越过赤道的帽子，它们各自可缩，交集是一圈环带。开头一段 $0\to H^0(S^2)\to\mathbb R^2\to\mathbb R\to H^1(S^2)\to0$ 给出 $1-2+1-\dim H^1=0$，所以 $H^1=0$。后面一段 $0\to H^1(U\cap V)\to H^2(S^2)\to0$ 里，环带的 $H^1$ 是一维，于是 $\dim H^2=1$。交错和 $1-0+1=2$ 正是第 7 章里球面的 $\chi$。`,
    },
    {
      title: '让阈值从零慢慢变大',
      body: tex`散点自己没有洞。选一个阈值 $\varepsilon$，凡是两两距离都不超过 $\varepsilon$ 的点就组成单形，得到 Vietoris–Rips 复形。$\varepsilon$ 变大时单形只增不减，这一串逐级包含的复形叫滤流。系数取自域时，同调的变化分解成一组区间 $[b,d)$，在 $b$ 出生，在 $d$ 死亡，合起来叫条形码。竖线 $\varepsilon$ 穿过几条，$\beta_k$ 就是几。`,
      math: tex`\mathrm{VR}_\varepsilon(P)=\{\varnothing\ne\sigma\subseteq P:\operatorname{diam}\sigma\le\varepsilon\},\qquad\beta_k(\varepsilon)=\#\{[b,d):b\le\varepsilon<d\}`,
      example: tex`把正六边形的顶点放在单位圆上。$\varepsilon=1$ 时六条边同时出现，回路出生。$\varepsilon=\sqrt3$ 时短对角线连上，三角形填掉这个洞。所以 $H_1$ 只有 $[1,\sqrt3)$，长约 0.732。正 $n$ 边形在 $n\ge4$ 时出生于 $2\sin(\pi/n)$，死亡于 $2\sin(\pi\lceil n/3\rceil/n)$。有的书用圆盘半径 $\varepsilon/2$ 作参数，数值会小一半。`,
      lab: 'persistence',
    },
    {
      title: '点抖一抖，条形码动多少',
      body: tex`把两张条形码的条一一配对，配不上的条缩到自己的中点。最优配法里端点移动的最大值叫瓶颈距离 $d_B$。同一个有限单纯复形上，两种出现时刻 $f,g$ 满足左式。换成两个有限点云，按本章的直径约定有右式，$d_{GH}$ 是 Gromov–Hausdorff 距离。每个点移动不超过 $\delta$，点间距离至多变 $2\delta$，$d_B$ 也以 $2\delta$ 为上界。`,
      math: tex`d_B\bigl(D_k(f),D_k(g)\bigr)\le\max_\sigma|f(\sigma)-g(\sigma)|,\qquad d_B\bigl(D_k(P),D_k(Q)\bigr)\le2\,d_{GH}(P,Q)`,
      example: tex`在正六边形中心加一个点，六条半径与六条边都在 $\varepsilon=1$ 出现，长 0.732 的条就没了。定理管的是小扰动，离群点不算。比较多孔材料的孔道、分析神经网络的逐层表示都用过持续同调。它描述数据，不能代替统计检验。第 4 章会为网格上 $H^1$ 的每个类选出一个代表，叫作调和流，第 7 章闭曲面的 $\chi$ 则等于 $\beta_0-\beta_1+\beta_2$。`,
    },
  ],
  references: [
    ['Hatcher · Algebraic Topology，作者公开的教材', 'https://pi.math.cornell.edu/~hatcher/AT/ATpage.html'],
    ['Chazal 等 · Persistence stability for geometric complexes', 'https://arxiv.org/abs/1207.3885'],
    ['Chambers 等 · Rips Complexes of Planar Point Sets', 'https://arxiv.org/abs/0712.0395'],
    ['Lee 等 · Pore-geometry recognition，多孔材料的孔道比较', 'https://arxiv.org/abs/1701.06953'],
    ['Naitzat 等 · Topology of deep neural networks', 'https://arxiv.org/abs/2004.06093'],
  ],
}

export const notes = {
  persistence: [
    '秩公式与持续同调',
    tex`\beta_k=\dim C_k-\operatorname{rank}\partial_k-\operatorname{rank}\partial_{k+1}`,
    '对每个阈值单独搭一个 Rips 复形，用高斯消元求边界矩阵的秩。β₁ 从 0 变 1 的阈值是出生，变回 0 的阈值是死亡。',
    '实验用一次矩阵约化得到整张条形码，这里逐个阈值重算，两条途径互相核对。改变模数，还能看到系数域的影响。',
    '正六边形的 H₁ 条是 [1.000000, 1.732051)，正 24 边形是 [0.261052, 1.732051)。射影平面模 2 得 (1, 1, 1)，模 3 得 (1, 0, 0)。',
  ],
} satisfies Partial<Record<LabId, CodeNote>>

export const help = {
  persistence: tex`点云先变成复形，再数洞。两点距离不超过 $\varepsilon$ 就连边，图中圆盘的半径是 $\varepsilon/2$。三点两两相连时填上三角形。
$$\beta_1(\varepsilon)=E-\operatorname{rank}\partial_1-\operatorname{rank}\partial_2$$
竖线穿过的蓝条数是 $\beta_0$，橙条数是 $\beta_1$。长条对应点云里明显的圈，短条多半来自取样的疏密不匀。

选“圆”，把噪声调到 0、点数取 24，再把 $\varepsilon$ 从 1.73 拖到 1.74，长条恰在 $\sqrt3$ 结束。然后换成“圆加离群点”，看最长的那条缩短了多少。`,
} satisfies Partial<Record<LabId, string>>

export const terms: [LabId, RegExp][] = [
  ['persistence', /持续同调|条形码|贝蒂数|滤流|点云|拓扑数据分析|rips|barcode|betti|persisten|\btda\b/i],
]

export const concepts: Concept[] = [
  {
    id: 'chain-complex',
    name: '链复形',
    en: 'Chain complex',
    ch: 9,
    part: 1,
    gist: '一串由边界算子连起来的线性空间，连走两步必为零。三角形的边界首尾相接，再取边界时每个顶点一正一负抵消。',
    math: tex`\partial_{k-1}\partial_k=0`,
    needs: ['stokes'],
  },
  {
    id: 'homology',
    name: '同调群',
    en: 'Homology group',
    ch: 9,
    part: 2,
    gist: tex`没有边界的链，除去本身就是边界的那些。它的维数 $\beta_k$ 数出连通分支、独立回路和空腔，用两个矩阵的秩就能算。`,
    math: tex`H_k=\ker\partial_k/\operatorname{im}\partial_{k+1}`,
    needs: ['chain-complex'],
  },
  {
    id: 'de-rham',
    name: '德拉姆上同调',
    en: 'de Rham cohomology',
    ch: 9,
    part: 3,
    gist: tex`闭形式空间除以恰当形式空间。沿闭链积分把它和实系数同调配成对偶，方程 $\mathrm d\alpha=\omega$ 解不出的部分记录了洞。`,
    math: tex`H^k_{\mathrm{dR}}=\ker\mathrm d/\operatorname{im}\mathrm d`,
    needs: ['closed-exact', 'homology'],
  },
  {
    id: 'poincare-lemma',
    name: '庞加莱引理',
    en: 'Poincaré lemma',
    ch: 9,
    part: 3,
    gist: tex`在星形区域或可缩流形上，$k\ge1$ 的闭形式都是恰当形式。闭形式不恰当，只能是整体形状造成的。`,
    math: tex`\mathrm d\omega=0\ \Rightarrow\ \omega=\mathrm d\alpha`,
    needs: ['de-rham'],
  },
  {
    id: 'mayer-vietoris',
    name: '迈耶–维托里斯序列',
    en: 'Mayer–Vietoris sequence',
    ch: 9,
    part: 4,
    gist: '把空间拆成两个开集，用两块与交集的上同调算出整体。序列正合，每个箭头的像等于下一个箭头的核。',
    math: tex`H^{k-1}(U\cap V)\to H^k(M)\to H^k(U)\oplus H^k(V)`,
    needs: ['poincare-lemma'],
  },
  {
    id: 'filtration',
    name: '滤流',
    en: 'Filtration',
    ch: 9,
    part: 5,
    gist: tex`随参数增大而逐级包含的一串复形。Rips 滤流把两两距离不超过 $\varepsilon$ 的点连成单形，单形只增不减。`,
    math: tex`\varepsilon\le\varepsilon'\ \Rightarrow\ K_\varepsilon\subseteq K_{\varepsilon'}`,
    needs: ['chain-complex'],
  },
  {
    id: 'persistence',
    name: '持续同调',
    en: 'Persistent homology',
    ch: 9,
    part: 5,
    gist: tex`沿滤流追踪同调类，记下每个类在哪个阈值出生、在哪个阈值死亡。区间 $[b,d)$ 的长短区分明显的洞和取样的偶然。`,
    math: tex`\beta_k(\varepsilon)=\#\{[b,d):b\le\varepsilon<d\}`,
    needs: ['homology', 'filtration'],
  },
  {
    id: 'stability',
    name: '条形码稳定性',
    en: 'Barcode stability',
    ch: 9,
    part: 6,
    gist: tex`每个点移动不超过 $\delta$ 时，按直径约定的 Rips 条形码在瓶颈距离下至多改变 $2\delta$。单个离群点不属于小扰动，可能抹掉长条。`,
    math: tex`d_B(D_k(P),D_k(Q))\le2\,d_{GH}(P,Q)`,
    needs: ['persistence'],
  },
]
