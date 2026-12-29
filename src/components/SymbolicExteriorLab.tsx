import React, { useMemo, useState } from 'react';
import { Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { analyzeForm, FORM_PRESETS, FormDegree } from '../lib/symbolicExterior';
import { MathTex } from './MathTex';

interface SymbolicExteriorLabProps {
  onAskAI: (prompt: string) => void;
}

export const SymbolicExteriorLab: React.FC<SymbolicExteriorLabProps> = ({ onAskAI }) => {
  const [degree, setDegree] = useState<FormDegree>(1);
  const [components, setComponents] = useState<string[]>(['-y + z^2', 'x + y^2', '2*x*z']);
  const [activePreset, setActivePreset] = useState<string>('vortex-1form');

  const applyPreset = (id: string) => {
    const preset = FORM_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setActivePreset(id);
    setDegree(preset.degree);
    setComponents([...preset.components, '0', '0'].slice(0, preset.degree === 0 ? 1 : 3));
  };

  const handleDegreeChange = (deg: FormDegree) => {
    setActivePreset('');
    setDegree(deg);
    if (deg === 0) setComponents(['x^2*y + sin(z)']);
    else if (deg === 1) setComponents(['-y', 'x', 'z^2']);
    else setComponents(['x*y', 'y*z', '-x*z']);
  };

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: analyzeForm(degree, components) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '表达式解析失败' };
    }
  }, [degree, components]);

  const labels =
    degree === 0
      ? ['标量函数 f(x, y, z)']
      : degree === 1
      ? ['P(x, y, z) · dx', 'Q(x, y, z) · dy', 'R(x, y, z) · dz']
      : ['A(x, y, z) · dy∧dz', 'B(x, y, z) · dz∧dx', 'C(x, y, z) · dx∧dy'];

  return (
    <div className="lab-frame">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-pill amber">LAB 04 · SYMBOLIC EXTERIOR ENGINE</span>
          <h3 className="lab-title">实时符号外微分实验室：输入任意微分形式，自动推导 dω、d²=0 与 ★ω</h3>
        </div>
        {result.ok && (
          <button
            type="button"
            className="lab-ask-ai-btn"
            onClick={() =>
              onAskAI(
                `我在符号外微分实验室输入了一个 ${degree}-形式，系数为 [${components.join(
                  ', '
                )}]，算得外微分对应 ${result.data.vectorCalcName}。请帮我用物理直觉和 AI 应用场景更深入解释一下这个结果！`
              )
            }
          >
            <Sparkles size={14} /> 问 AI 深度解读该形式
          </button>
        )}
      </div>

      <div className="symbolic-shell">
        {/* Preset Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--lab-muted)', marginRight: '0.25rem' }}>经典算例：</span>
          {FORM_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`seg-btn ${activePreset === p.id ? 'active-amber' : ''}`}
              style={{ flex: '0 0 auto' }}
              onClick={() => applyPreset(p.id)}
            >
              {p.label} <span style={{ opacity: 0.65, fontSize: '0.72rem' }}>({p.tag})</span>
            </button>
          ))}
        </div>

        {/* Degree selector + live component inputs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="seg-group" style={{ maxWidth: '380px' }}>
            {([0, 1, 2] as FormDegree[]).map((d) => (
              <button
                key={d}
                type="button"
                className={`seg-btn ${degree === d ? 'active-rose' : ''}`}
                onClick={() => handleDegreeChange(d)}
              >
                {d}-形式 Ω^{d}(ℝ³)
              </button>
            ))}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--lab-muted)', fontFamily: 'var(--font-mono)' }}>
            支持变量 x, y, z · 幂次 ^ · 函数 sin() cos() exp()
          </span>
        </div>

        <div className="symbolic-input-grid">
          {labels.map((lbl, idx) => (
            <div className="symbolic-field" key={lbl}>
              <label>{lbl}</label>
              <input
                type="text"
                value={components[idx] ?? ''}
                onChange={(e) => {
                  setActivePreset('');
                  const next = [...components];
                  next[idx] = e.target.value;
                  setComponents(next);
                }}
                placeholder="例如 x^2*y + sin(z)"
              />
            </div>
          ))}
        </div>

        {!result.ok ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
              padding: '0.85rem 1rem',
              borderRadius: '10px',
              background: 'rgba(225, 29, 72, 0.14)',
              border: '1px solid rgba(251, 113, 133, 0.35)',
              color: '#fecdd3',
              fontSize: '0.86rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{result.error}</span>
          </div>
        ) : (
          <>
            <div className="symbolic-output-grid">
              <div className="symbolic-result-box" style={{ borderColor: 'rgba(251, 191, 36, 0.3)' }}>
                <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 600, marginBottom: '0.35rem' }}>
                  输入微分形式 ω ∈ Ω^{result.data.degree}(ℝ³)
                </div>
                <MathTex math={result.data.inputLatex} display />
              </div>

              <div className="symbolic-result-box" style={{ borderColor: 'rgba(251, 113, 133, 0.36)' }}>
                <div
                  style={{
                    fontSize: '0.75rem',
                    color: '#fb7185',
                    fontWeight: 600,
                    marginBottom: '0.35rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>外微分结果 dω ∈ Ω^{result.data.derivativeDegree}(ℝ³)</span>
                  {result.data.isClosed && (
                    <span style={{ color: '#34d399' }}>✓ 闭形式 (dω = 0)</span>
                  )}
                </div>
                <MathTex math={result.data.derivativeLatex} display />
              </div>

              <div className="symbolic-result-box" style={{ borderColor: 'rgba(52, 211, 153, 0.28)' }}>
                <div style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600, marginBottom: '0.35rem' }}>
                  自动验证幂零性 d² = 0
                </div>
                <MathTex math={result.data.d2Latex} display />
                <div style={{ fontSize: '0.76rem', color: 'var(--lab-muted)', marginTop: '0.3rem' }}>
                  <CheckCircle2 size={13} style={{ verticalAlign: -2, color: '#34d399', marginRight: 4 }} />
                  {result.data.d2Detail}
                </div>
              </div>

              <div className="symbolic-result-box" style={{ borderColor: 'rgba(56, 189, 248, 0.28)' }}>
                <div style={{ fontSize: '0.75rem', color: '#38bdf8', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Hodge 对偶 ★ω 与经典矢量微积分翻译：{result.data.vectorCalcName}
                </div>
                <MathTex math={result.data.hodgeDualLatex} display />
                <div style={{ marginTop: '0.2rem' }}>
                  <MathTex math={result.data.vectorCalcFormula} display />
                </div>
              </div>
            </div>

            {/* Step-by-step derivation */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.025)',
                border: '1px solid var(--lab-border)',
                borderRadius: '12px',
                padding: '0.95rem 1.1rem',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.65rem' }}>
                符号分步推导过程
              </div>
              <div className="symbolic-steps-list">
                {result.data.steps.map((st) => (
                  <div
                    key={st.title}
                    style={{
                      background: 'rgba(11, 16, 27, 0.6)',
                      border: '1px solid rgba(148, 163, 184, 0.14)',
                      borderRadius: '10px',
                      padding: '0.78rem 0.95rem',
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#e2e8f0', marginBottom: '0.3rem' }}>
                      {st.title}
                    </div>
                    <div style={{ fontSize: '0.86rem', color: '#f8fafc' }}>
                      <MathTex math={st.latex} display />
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--lab-muted)', marginTop: '0.25rem' }}>{st.note}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Connection Bar */}
            <div
              style={{
                background: 'rgba(124, 58, 237, 0.14)',
                border: '1px solid rgba(167, 139, 250, 0.32)',
                borderRadius: '11px',
                padding: '0.75rem 1rem',
                fontSize: '0.82rem',
                color: '#e9d5ff',
              }}
            >
              <strong style={{ color: '#c4b5fd' }}>现代 AI 映射：</strong>
              {result.data.aiConnection}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
