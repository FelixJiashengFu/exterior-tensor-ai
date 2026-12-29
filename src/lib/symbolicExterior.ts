import { cancels } from './collect.ts'
/**
 * Lightweight symbolic algebra (double-precision constants) & exterior calculus engine on R^3.
 * Supports polynomials, sin/cos/exp, partial derivatives d/dx, d/dy, d/dz,
 * exterior derivative d, verification of d^2 = 0, Hodge star ★, and LaTeX rendering.
 */

export type VarName = 'x' | 'y' | 'z'

export type Expr =
  | { type: 'num'; value: number }
  | { type: 'var'; name: VarName }
  | { type: 'add'; left: Expr; right: Expr }
  | { type: 'sub'; left: Expr; right: Expr }
  | { type: 'mul'; left: Expr; right: Expr }
  | { type: 'pow'; base: Expr; exp: number }
  | { type: 'neg'; arg: Expr }
  | { type: 'fn'; name: 'sin' | 'cos' | 'exp'; arg: Expr }

const NUM = (value: number): Expr => {
  if (!Number.isFinite(value)) throw new Error('数值超出范围，请检查系数或分母')
  return { type: 'num', value }
}
const VAR = (name: VarName): Expr => ({ type: 'var', name })

interface Token {
  type: 'num' | 'id' | 'op' | 'lparen' | 'rparen'
  value: string
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  const s = input
    .replace(/−/g, '-')
    .replace(/[·×]/g, '*')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .toLowerCase()
  if (s.length > 120) throw new Error('每个系数请使用不超过 120 个字符')
  while (i < s.length) {
    const ch = s[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if (/[0-9.]/.test(ch)) {
      let num = ''
      while (i < s.length && /[0-9.]/.test(s[i])) {
        num += s[i++]
      }
      if (!/^(?:\d+\.?\d*|\.\d+)$/.test(num) || !Number.isFinite(Number(num)))
        throw new Error('数字格式有误，请检查小数点')
      tokens.push({ type: 'num', value: num })
    } else if (/[a-zA-Z]/.test(ch)) {
      const fn = ['sin', 'cos', 'exp'].find((word) => s.startsWith(word, i))
      tokens.push({ type: 'id', value: fn ?? ch })
      i += fn?.length ?? 1
    } else if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i++
    } else if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(' })
      i++
    } else if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')' })
      i++
    } else {
      throw new Error(`无法识别的符号: "${ch}"`)
    }
  }
  // Insert implicit '*' where appropriate: num id, num (, ) id, ) (, id id, id ( (unless fn)
  const out: Token[] = []
  for (let k = 0; k < tokens.length; k++) {
    const cur = tokens[k]
    out.push(cur)
    if (k + 1 < tokens.length) {
      const next = tokens[k + 1]
      const curIsFn = cur.type === 'id' && (cur.value === 'sin' || cur.value === 'cos' || cur.value === 'exp')
      const curCanEndFactor = cur.type === 'num' || (cur.type === 'id' && !curIsFn) || cur.type === 'rparen'
      const nextCanStartFactor = next.type === 'id' || next.type === 'lparen'
      if (curCanEndFactor && nextCanStartFactor) {
        out.push({ type: 'op', value: '*' })
      }
    }
  }
  if (out.length > 64 || out.filter((t) => t.type === 'lparen').length > 12)
    throw new Error('表达式过长，请拆成较短的系数')
  return out
}

export function parseExpr(input: string): Expr {
  const trimmed = input.trim()
  if (!trimmed) return NUM(0)
  const tokens = tokenize(trimmed)
  let pos = 0

  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]

  function parseAddSub(): Expr {
    let node = parseMul()
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const right = parseMul()
      node = op === '+' ? { type: 'add', left: node, right } : { type: 'sub', left: node, right }
    }
    return node
  }

  function parseMul(): Expr {
    let node = parseUnary()
    while (peek()?.type === 'op' && ['*', '/'].includes(peek().value)) {
      const op = consume().value
      const expr = parseUnary()
      const right: Expr = op === '/' ? { type: 'pow', base: expr, exp: -1 } : expr
      node = { type: 'mul', left: node, right }
    }
    return node
  }

  function parseUnary(): Expr {
    if (peek()?.type === 'op' && peek().value === '-') {
      consume()
      return { type: 'neg', arg: parseUnary() }
    }
    if (peek()?.type === 'op' && peek().value === '+') {
      consume()
      return parseUnary()
    }
    return parsePow()
  }

  function parsePow(): Expr {
    const base = parsePrimary()
    if (peek()?.type === 'op' && peek().value === '^') {
      consume()
      const sign = peek()?.value === '-' ? (consume(), -1) : 1
      const expTok = consume()
      if (!expTok || expTok.type !== 'num') {
        throw new Error('指数目前支持整数，例如 x^2 或 y^3')
      }
      const exp = sign * Number(expTok.value)
      if (!Number.isInteger(exp) || exp < -8 || exp > 8) {
        throw new Error('指数请使用 -8 到 8 之间的整数')
      }
      return { type: 'pow', base, exp }
    }
    return base
  }

  function parsePrimary(): Expr {
    const tok = peek()
    if (!tok) throw new Error('表达式不完整')
    if (tok.type === 'num') {
      consume()
      return NUM(Number(tok.value))
    }
    if (tok.type === 'id') {
      consume()
      if (tok.value === 'sin' || tok.value === 'cos' || tok.value === 'exp') {
        if (peek()?.type !== 'lparen') {
          throw new Error(`函数 ${tok.value} 后需要括号，如 ${tok.value}(x)`)
        }
        consume()
        const arg = parseAddSub()
        if (peek()?.type !== 'rparen') throw new Error('缺少右括号 )')
        consume()
        return { type: 'fn', name: tok.value, arg }
      }
      if (tok.value === 'x' || tok.value === 'y' || tok.value === 'z') {
        return VAR(tok.value)
      }
      throw new Error(`请使用坐标变量 x, y, z 或函数 sin/cos/exp（未知符号 "${tok.value}"）`)
    }
    if (tok.type === 'lparen') {
      consume()
      const inner = parseAddSub()
      if (peek()?.type !== 'rparen') throw new Error('缺少右括号 )')
      consume()
      return inner
    }
    throw new Error(`意外符号 "${tok.value}"`)
  }

  const expr = parseAddSub()
  if (pos < tokens.length) {
    throw new Error(`解析未结束，多余符号 "${tokens[pos].value}"`)
  }
  return reduceZero(expr)
}

export function diffExpr(e: Expr, v: VarName): Expr {
  switch (e.type) {
    case 'num':
      return NUM(0)
    case 'var':
      return NUM(e.name === v ? 1 : 0)
    case 'neg':
      return simplify({ type: 'neg', arg: diffExpr(e.arg, v) })
    case 'add':
      return simplify({ type: 'add', left: diffExpr(e.left, v), right: diffExpr(e.right, v) })
    case 'sub':
      return simplify({ type: 'sub', left: diffExpr(e.left, v), right: diffExpr(e.right, v) })
    case 'mul':
      return simplify({
        type: 'add',
        left: { type: 'mul', left: diffExpr(e.left, v), right: e.right },
        right: { type: 'mul', left: e.left, right: diffExpr(e.right, v) },
      })
    case 'pow': {
      if (e.exp === 0) return NUM(0)
      const inner = diffExpr(e.base, v)
      return simplify({
        type: 'mul',
        left: {
          type: 'mul',
          left: NUM(e.exp),
          right: e.exp === 1 ? NUM(1) : { type: 'pow', base: e.base, exp: e.exp - 1 },
        },
        right: inner,
      })
    }
    case 'fn': {
      const inner = diffExpr(e.arg, v)
      if (e.name === 'sin') {
        return simplify({ type: 'mul', left: { type: 'fn', name: 'cos', arg: e.arg }, right: inner })
      }
      if (e.name === 'cos') {
        return simplify({
          type: 'mul',
          left: { type: 'neg', arg: { type: 'fn', name: 'sin', arg: e.arg } },
          right: inner,
        })
      }
      // exp
      return simplify({ type: 'mul', left: { type: 'fn', name: 'exp', arg: e.arg }, right: inner })
    }
  }
}

function isZero(e: Expr): boolean {
  return e.type === 'num' && e.value === 0
}

function isOne(e: Expr): boolean {
  return e.type === 'num' && e.value === 1
}

function isNegOne(e: Expr): boolean {
  return e.type === 'num' && e.value === -1
}

export function exprEquals(a: Expr, b: Expr): boolean {
  return exprToKey(simplify(a)) === exprToKey(simplify(b))
}

function exprToKey(e: Expr): string {
  switch (e.type) {
    case 'num':
      return `N(${e.value})`
    case 'var':
      return `V(${e.name})`
    case 'neg':
      return `-(${exprToKey(e.arg)})`
    case 'add':
      return `+(${[exprToKey(e.left), exprToKey(e.right)].sort().join(',')})`
    case 'sub':
      return `-(${exprToKey(e.left)},${exprToKey(e.right)})`
    case 'mul':
      return `*(${[exprToKey(e.left), exprToKey(e.right)].sort().join(',')})`
    case 'pow':
      return `^(${exprToKey(e.base)},${e.exp})`
    case 'fn':
      return `${e.name}(${exprToKey(e.arg)})`
  }
}

// Flatten a product into numeric coefficient and sorted non-numeric factors
function flattenMul(e: Expr): { coeff: number; factors: Expr[] } {
  if (e.type === 'num') return { coeff: e.value, factors: [] }
  if (e.type === 'neg') {
    const sub = flattenMul(e.arg)
    return { coeff: -sub.coeff, factors: sub.factors }
  }
  if (e.type === 'mul') {
    const l = flattenMul(e.left)
    const r = flattenMul(e.right)
    return { coeff: l.coeff * r.coeff, factors: [...l.factors, ...r.factors] }
  }
  return { coeff: 1, factors: [e] }
}

function rebuildMul(coeff: number, rawFactors: Expr[]): Expr {
  if (coeff === 0) return NUM(0)
  // Combine powers of identical bases (e.g., x * x -> x^2)
  const map = new Map<string, { base: Expr; exp: number }>()
  for (const f of rawFactors) {
    if (f.type === 'pow') {
      const k = exprToKey(f.base)
      const prev = map.get(k)
      map.set(k, { base: f.base, exp: (prev?.exp ?? 0) + f.exp })
    } else {
      const k = exprToKey(f)
      const prev = map.get(k)
      map.set(k, { base: f, exp: (prev?.exp ?? 0) + 1 })
    }
  }
  const factors = Array.from(map.entries())
    .filter(([, v]) => v.exp !== 0)
    .sort(([ka], [kb]) => ka.localeCompare(kb))
    .map(([, { base, exp }]) => (exp === 1 ? base : ({ type: 'pow', base, exp } as Expr)))

  if (factors.length === 0) return NUM(coeff)

  let prod = factors[0]
  for (let i = 1; i < factors.length; i++) {
    prod = { type: 'mul', left: prod, right: factors[i] }
  }
  if (coeff === 1) return prod
  if (coeff === -1) return { type: 'neg', arg: prod }
  return { type: 'mul', left: NUM(coeff), right: prod }
}

// Flatten linear combinations to cancel equal terms (essential for d^2 = 0!)
function flattenSum(e: Expr, sign = 1): Array<{ coeff: number; core: Expr; key: string }> {
  if (e.type === 'add') {
    return [...flattenSum(e.left, sign), ...flattenSum(e.right, sign)]
  }
  if (e.type === 'sub') {
    return [...flattenSum(e.left, sign), ...flattenSum(e.right, -sign)]
  }
  if (e.type === 'neg') {
    return flattenSum(e.arg, -sign)
  }
  const { coeff, factors } = flattenMul(e)
  const totalCoeff = coeff * sign
  if (totalCoeff === 0) return []
  const core = rebuildMul(1, factors)
  return [{ coeff: totalCoeff, core, key: exprToKey(core) }]
}

export function simplify(e: Expr): Expr {
  switch (e.type) {
    case 'num':
    case 'var':
      return e
    case 'neg': {
      const a = simplify(e.arg)
      if (a.type === 'num') return NUM(-a.value)
      if (a.type === 'neg') return a.arg
      return { type: 'neg', arg: a }
    }
    case 'pow': {
      const b = simplify(e.base)
      if (e.exp === 0) return NUM(1)
      if (e.exp === 1) return b
      if (e.exp < 0 && (isZero(b) || cancels(b))) throw new Error('分母不能为零')
      if (b.type === 'num') return NUM(Math.pow(b.value, e.exp))
      if (b.type === 'pow') return { type: 'pow', base: b.base, exp: b.exp * e.exp }
      return { type: 'pow', base: b, exp: e.exp }
    }
    case 'fn': {
      const a = simplify(e.arg)
      if (a.type === 'num' && a.value === 0) {
        if (e.name === 'sin') return NUM(0)
        if (e.name === 'cos' || e.name === 'exp') return NUM(1)
      }
      return { type: 'fn', name: e.name, arg: a }
    }
    case 'mul': {
      const l = simplify(e.left)
      const r = simplify(e.right)
      if (isZero(l) || isZero(r)) return NUM(0)
      if (isOne(l)) return r
      if (isOne(r)) return l
      if (isNegOne(l)) return simplify({ type: 'neg', arg: r })
      if (isNegOne(r)) return simplify({ type: 'neg', arg: l })
      const { coeff, factors } = flattenMul({ type: 'mul', left: l, right: r })
      return rebuildMul(coeff, factors)
    }
    case 'add':
    case 'sub': {
      const l = simplify(e.left)
      const r = simplify(e.right)
      const combined: Expr =
        e.type === 'add' ? { type: 'add', left: l, right: r } : { type: 'sub', left: l, right: r }
      const terms = flattenSum(combined)
      const grouped = new Map<string, { coeff: number; core: Expr }>()
      for (const t of terms) {
        const prev = grouped.get(t.key)
        if (prev) {
          prev.coeff += t.coeff
        } else {
          grouped.set(t.key, { coeff: t.coeff, core: t.core })
        }
      }
      const surviving = Array.from(grouped.values()).filter((g) => g.coeff !== 0)
      if (surviving.length === 0) return NUM(0)

      // Put positive terms first for nicer formatting
      surviving.sort((a, b) => (b.coeff > 0 ? 1 : 0) - (a.coeff > 0 ? 1 : 0))

      const termToExpr = (coeff: number, core: Expr): Expr => {
        if (core.type === 'num') return NUM(coeff * core.value)
        if (coeff === 1) return core
        if (coeff === -1) return { type: 'neg', arg: core }
        return { type: 'mul', left: NUM(coeff), right: core }
      }

      let acc = termToExpr(surviving[0].coeff, surviving[0].core)
      for (let i = 1; i < surviving.length; i++) {
        const { coeff, core } = surviving[i]
        if (coeff < 0) {
          acc = { type: 'sub', left: acc, right: termToExpr(-coeff, core) }
        } else {
          acc = { type: 'add', left: acc, right: termToExpr(coeff, core) }
        }
      }
      return acc
    }
  }
}

export function exprToLatex(e: Expr, parentPrec = 0): string {
  if (!parentPrec && exprToKey(e).length > 3200) throw new Error('展开式过长，请先简化系数')
  const s = simplify(e)
  switch (s.type) {
    case 'num': {
      const v = Number(s.value.toPrecision(13))
      const [coef, exp] = String(v).split('e')
      const number = exp ? `${coef}\\times10^{${Number(exp)}}` : coef
      return v < 0 && parentPrec > 1 ? `(${number})` : number
    }
    case 'var':
      return s.name
    case 'neg': {
      const inner = exprToLatex(s.arg, 2)
      const out = `-${inner}`
      return parentPrec > 2 ? `(${out})` : out
    }
    case 'add': {
      const out = `${exprToLatex(s.left, 1)} + ${exprToLatex(s.right, 1)}`
      return parentPrec > 1 ? `(${out})` : out
    }
    case 'sub': {
      const out = `${exprToLatex(s.left, 1)} - ${exprToLatex(s.right, 2)}`
      return parentPrec > 1 ? `(${out})` : out
    }
    case 'mul': {
      const left = exprToLatex(s.left, 2)
      const right = exprToLatex(s.right, 2)
      const sep = s.left.type === 'num' && s.right.type === 'num' ? ' \\cdot ' : ' '
      const out = `${left}${sep}${right}`
      return parentPrec > 2 ? `(${out})` : out
    }
    case 'pow': {
      const base =
        s.base.type === 'var' || s.base.type === 'num'
          ? exprToLatex(s.base, 3)
          : `\\left(${exprToLatex(s.base, 0)}\\right)`
      if (s.exp < 0) return `\\frac{1}{${base}${s.exp === -1 ? '' : `^{${-s.exp}}`}}`
      return `${base}^{${s.exp}}`
    }
    case 'fn': {
      const fnName =
        s.name === 'exp'
          ? 'e^{' + exprToLatex(s.arg, 0) + '}'
          : `\\${s.name}\\left(${exprToLatex(s.arg, 0)}\\right)`
      return fnName
    }
  }
}

export type FormDegree = 0 | 1 | 2 | 3

export interface ExteriorAnalysis {
  degree: FormDegree
  inputLatex: string
  derivativeLatex: string
  derivativeDegree: number
  hodgeDualLatex: string
  d2Latex: string
  d2Detail: string
  d2Verified: boolean
  vectorCalcName: string
  vectorCalcFormula: string
  aiConnection: string
  steps: { title: string; latex: string; note: string }[]
  isClosed: boolean
}

function formatCoeffTerm(e: Expr, basis: string, first: boolean): string | null {
  const s = simplify(e)
  if (isZero(s)) return null

  const isNeg =
    (s.type === 'num' && s.value < 0) ||
    s.type === 'neg' ||
    (s.type === 'mul' && s.left.type === 'num' && s.left.value < 0)

  const absExpr = !isNeg
    ? s
    : s.type === 'mul' && s.left.type === 'num'
      ? simplify({ ...s, left: NUM(-s.left.value) })
      : simplify({ type: 'neg', arg: s })
  const needsParens = absExpr.type === 'add' || absExpr.type === 'sub'
  const coeffStr = isOne(absExpr)
    ? ''
    : needsParens
      ? `\\left(${exprToLatex(absExpr)}\\right)`
      : exprToLatex(absExpr)

  const sign = first ? (isNeg ? '-' : '') : isNeg ? ' - ' : ' + '
  return `${sign}${coeffStr}${coeffStr && basis ? '\\,' : ''}${basis}`
}

function combineBasisTerms(pairs: Array<[Expr, string]>): string {
  let out = ''
  let first = true
  for (const [e, basis] of pairs) {
    const piece = formatCoeffTerm(e, basis, first)
    if (piece !== null) {
      out += piece
      first = false
    }
  }
  return out || '0'
}

function reduceZero(e: Expr): Expr {
  const result = simplify(e)
  return cancels(result) ? NUM(0) : result
}

export function analyzeForm(degree: FormDegree, rawComponents: string[]): ExteriorAnalysis {
  if (degree === 0) {
    const f = parseExpr(rawComponents[0] ?? '0')
    const fx = diffExpr(f, 'x')
    const fy = diffExpr(f, 'y')
    const fz = diffExpr(f, 'z')

    const inputLatex = `f = ${exprToLatex(f)}`
    const dLatex = combineBasisTerms([
      [fx, '\\dd x'],
      [fy, '\\dd y'],
      [fz, '\\dd z'],
    ])
    const hodgeLatex = combineBasisTerms([[f, '\\dd x \\wedge \\dd y \\wedge \\dd z']])

    // Check d(df) = (f_yx - f_xy) dx^dy + ...
    const cxy = reduceZero({ type: 'sub', left: diffExpr(fy, 'x'), right: diffExpr(fx, 'y') })
    const cyz = reduceZero({ type: 'sub', left: diffExpr(fz, 'y'), right: diffExpr(fy, 'z') })
    const czx = reduceZero({ type: 'sub', left: diffExpr(fx, 'z'), right: diffExpr(fz, 'x') })
    const d2Res = combineBasisTerms([
      [cxy, '\\dd x \\wedge \\dd y'],
      [cyz, '\\dd y \\wedge \\dd z'],
      [czx, '\\dd z \\wedge \\dd x'],
    ])

    return {
      degree: 0,
      inputLatex,
      derivativeLatex: `\\dd f = ${dLatex}`,
      derivativeDegree: 1,
      hodgeDualLatex: `\\star f = ${hodgeLatex}`,
      d2Latex: `\\dd(\\dd f) = ${d2Res}`,
      d2Verified: d2Res === '0',
      d2Detail: '混合偏导对称，楔积反对称，因此三组二阶偏导分别抵消。',
      vectorCalcName: '梯度算子 (Gradient, ∇f)',
      vectorCalcFormula: `\\dd f \\longleftrightarrow \\nabla f = \\left(${exprToLatex(fx)},\\; ${exprToLatex(fy)},\\; ${exprToLatex(fz)}\\right)`,
      aiConnection:
        '在深度学习中，损失函数 L(θ) 是参数流形上的 0-形式，反向传播得到的其实是余切向量（1-形式）dL ∈ T*Θ；在扩散模型中，对数密度 0-形式的外微分给出 Stein Score 场 ∇ log p(x)。',
      isClosed: isZero(fx) && isZero(fy) && isZero(fz),
      steps: [
        {
          title: '1. 计算各坐标偏导数',
          latex: `\\frac{\\partial f}{\\partial x} = ${exprToLatex(fx)},\\quad \\frac{\\partial f}{\\partial y} = ${exprToLatex(fy)},\\quad \\frac{\\partial f}{\\partial z} = ${exprToLatex(fz)}`,
          note: '外微分 d₀ 将 0-形式（标量场）映射为 1-形式（余切场 / 梯度等高面）。',
        },
        {
          title: '2. 组装全微分 1-形式',
          latex: `\\dd f = \\frac{\\partial f}{\\partial x}\\dd x + \\frac{\\partial f}{\\partial y}\\dd y + \\frac{\\partial f}{\\partial z}\\dd z = ${dLatex}`,
          note: '无需度量张量即可定义！df(v) 直接衡量沿切向量 v 的方向导数。',
        },
        {
          title: '3. 验证幂零性 d² = 0',
          latex: `\\dd(\\dd f) = \\left(${exprToLatex(diffExpr(fy, 'x'))} - ${exprToLatex(diffExpr(fx, 'y'))}\\right)\\dd x\\wedge\\dd y + \\cdots = ${d2Res}`,
          note: '对应矢量微积分恒等式 ∇ × (∇f) ≡ 0：任何梯度场必无旋。',
        },
      ],
    }
  }

  if (degree === 1) {
    const P = parseExpr(rawComponents[0] ?? '0')
    const Q = parseExpr(rawComponents[1] ?? '0')
    const R = parseExpr(rawComponents[2] ?? '0')

    const inputLatex = `\\omega = ${combineBasisTerms([
      [P, '\\dd x'],
      [Q, '\\dd y'],
      [R, '\\dd z'],
    ])}`

    const cXY = reduceZero({ type: 'sub', left: diffExpr(Q, 'x'), right: diffExpr(P, 'y') })
    const cYZ = reduceZero({ type: 'sub', left: diffExpr(R, 'y'), right: diffExpr(Q, 'z') })
    const cZX = reduceZero({ type: 'sub', left: diffExpr(P, 'z'), right: diffExpr(R, 'x') })

    const dLatex = combineBasisTerms([
      [cYZ, '\\dd y \\wedge \\dd z'],
      [cZX, '\\dd z \\wedge \\dd x'],
      [cXY, '\\dd x \\wedge \\dd y'],
    ])

    const hodgeLatex = combineBasisTerms([
      [P, '\\dd y \\wedge \\dd z'],
      [Q, '\\dd z \\wedge \\dd x'],
      [R, '\\dd x \\wedge \\dd y'],
    ])

    const d2Coeff = reduceZero({
      type: 'add',
      left: { type: 'add', left: diffExpr(cYZ, 'x'), right: diffExpr(cZX, 'y') },
      right: diffExpr(cXY, 'z'),
    })

    return {
      degree: 1,
      inputLatex,
      derivativeLatex: `\\dd\\omega = ${dLatex}`,
      derivativeDegree: 2,
      hodgeDualLatex: `\\star\\omega = ${hodgeLatex}`,
      d2Latex: `\\dd(\\dd\\omega) = ${combineBasisTerms([[d2Coeff, '\\dd x \\wedge \\dd y \\wedge \\dd z']])}`,
      d2Verified: isZero(d2Coeff),
      d2Detail: '将 2-形式各分量的偏导相加，三组混合偏导两两正负抵消，严格归零！',
      vectorCalcName: '旋度算子 (Curl, ∇ × F)',
      vectorCalcFormula: `\\star\\dd\\omega \\longleftrightarrow \\nabla \\times \\mathbf{F} = \\left(${exprToLatex(cYZ)},\\; ${exprToLatex(cZX)},\\; ${exprToLatex(cXY)}\\right)`,
      aiConnection:
        '在离散外微积分 (DEC) 与单纯形神经网络 (Simplicial GNN) 中，1-形式就是边上的流信号；d₁ = B₂ᵀ 将边环流聚合到三角形面元。若用神经网络学习势场 A_θ 并输出 F = dA_θ，就能以架构级硬约束保证无散守恒定律 dF = d²A_θ ≡ 0！',
      isClosed: isZero(cXY) && isZero(cYZ) && isZero(cZX),
      steps: [
        {
          title: '1. 按分量套用外微分与反对称规则 (dy∧dx = -dx∧dy)',
          latex: `\\dd(P\\,\\dd x) = \\partial_y P\\,\\dd y\\wedge\\dd x + \\partial_z P\\,\\dd z\\wedge\\dd x = -\\partial_y P\\,\\dd x\\wedge\\dd y + \\partial_z P\\,\\dd z\\wedge\\dd x`,
          note: 'dx ∧ dx = 0 自动消去同变量导数，并把顺序反了的基翻转出负号。',
        },
        {
          title: '2. 合并三个 2-形式基分量',
          latex: `\\begin{aligned}(\\partial_y R - \\partial_z Q) &= ${exprToLatex(cYZ)} \\\\ (\\partial_z P - \\partial_x R) &= ${exprToLatex(cZX)} \\\\ (\\partial_x Q - \\partial_y P) &= ${exprToLatex(cXY)}\\end{aligned}`,
          note: '这三项恰好就是三维旋度 ∇ × (P, Q, R) 的三个分量！',
        },
        {
          title: '3. 验证 d²ω = 0（对应 ∇·(∇×F) = 0）',
          latex: `\\dd(\\dd\\omega) = \\left(\\partial_x(${exprToLatex(cYZ)}) + \\partial_y(${exprToLatex(cZX)}) + \\partial_z(${exprToLatex(cXY)})\\right)\\dd x\\wedge\\dd y\\wedge\\dd z = ${exprToLatex(d2Coeff)}`,
          note: '这是电磁学无磁单极子与不可压缩流体守恒律的底层几何机制。',
        },
      ],
    }
  }

  if (degree === 3) {
    const f = parseExpr(rawComponents[0] ?? '0')
    const inputLatex = `\\nu=${combineBasisTerms([[f, '\\dd x\\wedge\\dd y\\wedge\\dd z']])}`
    return {
      degree,
      inputLatex,
      derivativeDegree: 4,
      derivativeLatex: '\\dd\\nu=0',
      d2Latex: '\\dd^2\\nu=0',
      d2Verified: true,
      d2Detail: '在三维中，任何四阶及以上的微分形式都为零。',
      hodgeDualLatex: `\\star\\nu=${exprToLatex(f)}`,
      vectorCalcName: '体积形式',
      vectorCalcFormula: '\\star(\\dd x\\wedge\\dd y\\wedge\\dd z)=1',
      isClosed: true,
      aiConnection: '在三维可逆生成模型中，密度和坐标体积元一起变换，概率质量对坐标变换保持不变。',
      steps: [
        {
          title: '1. 对体积形式的系数求导',
          latex: `\\dd(\\rho\\,\\dd x\\wedge\\dd y\\wedge\\dd z)=\\dd\\rho\\wedge\\dd x\\wedge\\dd y\\wedge\\dd z`,
          note: '三个坐标基的外微分都为零。',
        },
        {
          title: '2. 重复基全部消去',
          latex: '\\Omega^4(\\R^3)=\\{0\\}',
          note: '无论 dρ 取哪个方向，都与已有的基重复。',
        },
      ],
    }
  }

  // degree === 2: A dy^dz + B dz^dx + C dx^dy
  const A = parseExpr(rawComponents[0] ?? '0')
  const B = parseExpr(rawComponents[1] ?? '0')
  const C = parseExpr(rawComponents[2] ?? '0')

  const inputLatex = `\\beta = ${combineBasisTerms([
    [A, '\\dd y \\wedge \\dd z'],
    [B, '\\dd z \\wedge \\dd x'],
    [C, '\\dd x \\wedge \\dd y'],
  ])}`

  const divExpr = reduceZero({
    type: 'add',
    left: { type: 'add', left: diffExpr(A, 'x'), right: diffExpr(B, 'y') },
    right: diffExpr(C, 'z'),
  })

  const dLatex = combineBasisTerms([[divExpr, '\\dd x \\wedge \\dd y \\wedge \\dd z']])
  const hodgeLatex = combineBasisTerms([
    [A, '\\dd x'],
    [B, '\\dd y'],
    [C, '\\dd z'],
  ])

  return {
    degree: 2,
    inputLatex,
    derivativeLatex: `\\dd\\beta = ${dLatex}`,
    derivativeDegree: 3,
    hodgeDualLatex: `\\star\\beta = ${hodgeLatex}`,
    d2Latex: `\\dd(\\dd\\beta) = 0 \\;\\; (\\Omega^4(\\R^3) = \\{0\\})`,
    d2Verified: true,
    d2Detail: '在三维空间中不存在非零 4-形式（任意四个 1-形式必线性相关，楔积必含重复项），因此 d(dβ) ≡ 0。',
    vectorCalcName: '散度算子 (Divergence, ∇ · F)',
    vectorCalcFormula: `\\star\\dd\\beta \\longleftrightarrow \\nabla \\cdot \\mathbf{F} = ${exprToLatex(divExpr)}`,
    aiConnection:
      '在连续归一化流 (CNF) 与流形流匹配 (Riemannian Flow Matching) 中，概率密度演化遵循连续性方程 ∂ₜρ + div_g(ρv) = 0，而散度本质上正是外微分与 Hodge 星算子的复合：div(v) = ★d★(v♭)！',
    isClosed: isZero(divExpr),
    steps: [
      {
        title: '1. 对每个 2-形式基做外微分',
        latex: `\\dd(A\\,\\dd y\\wedge\\dd z) = \\partial_x A\\,\\dd x\\wedge\\dd y\\wedge\\dd z,\\quad \\text{其余偏导因基重复为 } 0`,
        note: '只有缺失的那个坐标方向的偏导数能与已有 2-形式凑成非零 3-形式体积元！',
      },
      {
        title: '2. 求和得到体积元系数（散度）',
        latex: `\\dd\\beta = \\left(${exprToLatex(diffExpr(A, 'x'))} + ${exprToLatex(diffExpr(B, 'y'))} + ${exprToLatex(diffExpr(C, 'z'))}\\right)\\dd x\\wedge\\dd y\\wedge\\dd z = ${dLatex}`,
        note: '通过广义斯托克斯定理 ∫_V dβ = ∫_∂V β，立刻还原高斯散度定理！',
      },
      {
        title: '3. 维度上限与闭形式判定',
        latex: `\\dd\\beta = 0 \\iff \\nabla\\cdot\\mathbf{F} = 0 \\;(\\text{当前场}${isZero(divExpr) ? '为闭形式 / 无散守恒' : '尚未化简为零'})`,
        note: '闭 2-形式对应通量守恒（如磁场 ∇·B = 0 或不可压缩流体）。',
      },
    ],
  }
}

export interface FormPreset {
  id: string
  label: string
  tag: string
  degree: FormDegree
  components: string[]
  blurb: string
}

export const FORM_PRESETS: FormPreset[] = [
  {
    id: 'angular',
    label: '角度形式',
    tag: '1-form',
    degree: 1,
    components: ['-y/(x^2+y^2)', 'x/(x^2+y^2)', '0'],
    blurb: '绕 z 轴的角度形式，在去掉 z 轴的区域上为闭形式。',
  },
  {
    id: 'volume',
    label: '高斯体积形式',
    tag: '3-form',
    degree: 3,
    components: ['exp(-x^2-y^2-z^2)'],
    blurb: '三维最高阶形式的 Hodge 对偶是体积形式的系数。',
  },
  {
    id: 'loss-potential',
    label: '能量势场 0-形式',
    tag: '0-form → grad',
    degree: 0,
    components: ['x^2 + 3*y^2 + x*y*z'],
    blurb: '多项式势能面，求外微分得到余切梯度 1-形式 dL。',
  },
  {
    id: 'vortex-1form',
    label: '旋转涡旋 1-形式',
    tag: '1-form → curl',
    degree: 1,
    components: ['-y + z^2', 'x + y^2', '2*x*z'],
    blurb: '经典非保守旋转场：dω ≠ 0 说明存在非零局域环流（旋度）。',
  },
  {
    id: 'exact-1form',
    label: '恰当（保守）1-形式',
    tag: 'dω = 0 (Closed)',
    degree: 1,
    components: ['2*x*y + cos(z)', 'x^2', '-x*sin(z)'],
    blurb: '它是 f = x²y + x cos(z) 的外微分，验证 dω = 0 严格成立！',
  },
  {
    id: 'wave-1form',
    label: '三角与指数函数',
    tag: '1-form + trig',
    degree: 1,
    components: ['sin(y)', 'cos(x)', 'exp(z)'],
    blurb: '三角与指数混合 1-形式，观察偏导项如何通过反对称楔积组合。',
  },
  {
    id: 'incompressible-2form',
    label: '无散守恒通量 2-形式',
    tag: '2-form (div = 0)',
    degree: 2,
    components: ['y*z', '-x*z', 'x^2 - y^2'],
    blurb: '满足 dβ = 0 的不可压缩通量场，PINN 守恒律架构的核心目标。',
  },
  {
    id: 'source-2form',
    label: '有源扩散通量 2-形式',
    tag: '2-form → div',
    degree: 2,
    components: ['x^2*y', 'y^2*z', 'z^2*x'],
    blurb: '非零散度的概率流密度通量，用于连续性方程 ∂ₜρ + div(ρv) = 0。',
  },
]
