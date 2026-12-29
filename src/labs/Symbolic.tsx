import { useMemo } from 'react'
import { AlertCircle, Check, Copy } from 'lucide-react'
import { analyzeForm, FORM_PRESETS, type FormDegree } from '../lib/symbolicExterior'
import { MathTex } from '../components/MathTex'
import { useCopy } from '../lib/site'
import { Frame, SelectGroup, useSettings } from './tools'

const titles = [
  ['f(x, y, z)'],
  ['P · dx', 'Q · dy', 'R · dz'],
  ['A · dy ∧ dz', 'B · dz ∧ dx', 'C · dx ∧ dy'],
  ['ρ · dx ∧ dy ∧ dz'],
]
const options = [
  ['0', '0-形式'],
  ['1', '1-形式'],
  ['2', '2-形式'],
  ['3', '3-形式'],
] as const
const toTeX = (text: string) => text.replaceAll('\\dd', '\\mathrm{d}').replaceAll('\\R', '\\mathbb{R}')

export default function Symbolic() {
  const [s, set] = useSettings({ degree: ['1', '0', '2', '3'], a: '-y + z^2', b: 'x + y^2', c: '2*x*z' })
  const degree = Number(s.degree) as FormDegree
  const values = [s.a, s.b, s.c].slice(0, titles[degree].length)
  const preset = FORM_PRESETS.find(
    (p) => p.degree === degree && p.components.every((v, i) => v === values[i]),
  )
  function load(id: string) {
    const example = FORM_PRESETS.find((p) => p.id === id)
    if (!example) return
    const [a, b = '0', c = '0'] = example.components
    set({ degree: String(example.degree) as typeof s.degree, a, b, c })
  }
  const result = useMemo(() => {
    try {
      if (values.some((v) => !v.trim())) throw new Error('请填写所有系数，没有的分量填 0。')
      return { data: analyzeForm(degree, values) }
    } catch (e) {
      return { error: e instanceof Error ? e.message : '请检查表达式' }
    }
  }, [degree, s.a, s.b, s.c])
  const out = result.data
  const latex = out
    ? toTeX(
        [out.inputLatex, out.derivativeLatex, out.hodgeDualLatex, out.d2Latex]
          .map((t) => '\\[' + t + '\\]')
          .join('\n'),
      )
    : ''
  const { copy, status } = useCopy(latex)
  const details =
    degree +
    '-形式，系数 [' +
    values.join(', ') +
    ']' +
    (out ? '，外微分为 $' + out.derivativeLatex + '$' : '，表达式需要检查')
  return (
    <Frame
      explain={
        out
          ? '这次输入的 ' +
            degree +
            '-形式对应' +
            out.vectorCalcName +
            '。' +
            (out.isClosed
              ? '外微分已经化简为零，所以它在定义域上是闭形式。'
              : '先比较求导前后的基，再留意系数的正负。')
          : '当前系数存在输入错误。请先按计算器的提示修正。'
      }
      state={s}
      details={details}
      symbolic
    >
      <div className="form-editor">
        <SelectGroup
          label="输入形式的阶数"
          items={options}
          value={s.degree}
          change={(d) => load(['loss-potential', 'vortex-1form', 'source-2form', 'volume'][Number(d)])}
        />
        <label className="control">
          <span>选择算例</span>
          <select value={preset?.id || ''} onChange={(e) => load(e.target.value)}>
            <option value="" disabled>
              自定义表达式
            </option>
            {[0, 1, 2, 3].map((n) => (
              <optgroup key={n} label={n + '-形式'}>
                {FORM_PRESETS.filter((p) => p.degree === n).map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="coefficients">
          {titles[degree].map((text, i) => (
            <label key={i}>
              {text}
              <input
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                value={values[i]}
                maxLength={120}
                onChange={(e) => set({ [['a', 'b', 'c'][i]]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <p className="small-note">
          {preset && (
            <>
              {preset.blurb}
              <br />
            </>
          )}
          支持 x、y、z，四则运算、整数幂（−8 到 8）、sin、cos、exp
          和隐式乘法。使用标准欧氏度量与定向，在原式有定义且光滑的区域上计算，分母须非零。
        </p>
      </div>
      {!out ? (
        <div className="parse-error" role="alert">
          <AlertCircle />
          {result.error}
        </div>
      ) : (
        <>
          <div className="formula-output">
            <section>
              <h2>输入形式</h2>
              <MathTex display math={out.inputLatex} />
            </section>
            <section>
              <h2>外微分 {out.isClosed && <span className="closed">闭形式</span>}</h2>
              <MathTex display math={out.derivativeLatex} />
            </section>
            <section>
              <h2>Hodge 对偶</h2>
              <MathTex display math={out.hodgeDualLatex} />
            </section>
            <section>
              <h2>{out.d2Verified ? '二次外微分 · 已化简为零' : '二次外微分 · 未完全化简'}</h2>
              <MathTex display math={out.d2Latex} />
            </section>
          </div>
          <div className="derivation">
            <div className="section-title">
              <h2>分步推导</h2>
              <button className="text-link" onClick={copy}>
                {status === 'done' ? (
                  <>
                    <Check size={16} />
                    已复制
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    复制 LaTeX
                  </>
                )}
              </button>
            </div>
            {status === 'failed' && (
              <textarea
                readOnly
                aria-label="手动复制 LaTeX"
                value={latex}
                onFocus={(e) => e.target.select()}
              />
            )}
            <p className="small-note">
              {out.d2Verified
                ? out.d2Detail
                : '对光滑形式，理论上 d² = 0。当前简化器未能完全消项，显示保留的表达式。'}
            </p>
            {out.steps.map((st) => (
              <section key={st.title}>
                <h3>{st.title}</h3>
                <MathTex display math={st.latex} />
                <p>{st.note}</p>
              </section>
            ))}
            <section>
              <h3>{out.vectorCalcName}</h3>
              <MathTex display math={out.vectorCalcFormula} />
              <p>{out.aiConnection}</p>
            </section>
            <p className="small-note">
              数值常量用双精度运算，化简器只识别部分代数恒等式。未标为闭形式时，仍可能存在进一步的消项。
            </p>
          </div>
        </>
      )}
    </Frame>
  )
}
