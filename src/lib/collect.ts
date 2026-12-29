import type { Expr } from './symbolicExterior.ts'

// A bounded rational normal form used only to prove cancellations. Function
// arguments are opaque symbols. Exceeding the budget leaves the expression intact.
type Polynomial = Map<string, number>
type Ratio = [Polynomial, Polynomial]
const constant = (c: number): Polynomial => (c ? new Map([['', c]]) : new Map())
export function cancels(expr: Expr) {
  const atoms = new Map<string, string>()
  let budget = 9000
  const add = (a: Polynomial, b: Polynomial, sign = 1): Polynomial => {
    const sum = new Map(a)
    for (const [monomial, coeff] of b) {
      const value = (sum.get(monomial) ?? 0) + sign * coeff
      if (!Number.isSafeInteger(value)) throw new RangeError()
      if (value === 0) sum.delete(monomial)
      else sum.set(monomial, value)
    }
    return sum
  }
  const mul = (a: Polynomial, b: Polynomial): Polynomial => {
    const product = new Map<string, number>()
    budget -= a.size * b.size
    if (budget < 0) throw new RangeError()
    for (const [x, c] of a)
      for (const [y, d] of b) {
        if (x.length + y.length > 128) throw new RangeError()
        const term = (x + y).split('').sort().join('')
        const value = (product.get(term) ?? 0) + c * d
        if (!Number.isSafeInteger(c * d) || !Number.isSafeInteger(value)) throw new RangeError()
        if (value === 0) product.delete(term)
        else product.set(term, value)
      }
    return product
  }
  const expand = (e: Expr): Ratio => {
    if (--budget < 0) throw new RangeError()
    switch (e.type) {
      case 'num':
        if (!Number.isSafeInteger(e.value)) throw new RangeError()
        return [constant(e.value), constant(1)]
      case 'var':
      case 'fn': {
        const name = JSON.stringify(e)
        if (!atoms.has(name)) atoms.set(name, String.fromCharCode(atoms.size + 65))
        return [new Map([[atoms.get(name)!, 1]]), constant(1)]
      }
      case 'neg': {
        const [a, b] = expand(e.arg)
        return [mul(constant(-1), a), b]
      }
      case 'pow': {
        if (Math.abs(e.exp) > 16) throw new RangeError()
        const [a, b] = expand(e.base)
        let numerator = constant(1),
          denominator = constant(1)
        for (let i = 0; i < Math.abs(e.exp); i++) {
          numerator = mul(numerator, a)
          denominator = mul(denominator, b)
        }
        return e.exp < 0 ? [denominator, numerator] : [numerator, denominator]
      }
      default: {
        const [a, b] = expand(e.left),
          [c, d] = expand(e.right)
        return [
          e.type === 'mul' ? mul(a, c) : add(mul(a, d), mul(b, c), e.type === 'sub' ? -1 : 1),
          mul(b, d),
        ]
      }
    }
  }
  try {
    const [a, b] = expand(expr)
    return a.size === 0 && b.size !== 0
  } catch {
    return false
  }
}
