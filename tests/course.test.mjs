import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { analyzeForm, FORM_PRESETS, parseExpr, diffExpr, exprToLatex } from '../src/lib/symbolicExterior.ts'
import { localAnswer, readForm, serviceURL, initialConfig } from '../src/lib/tutor.ts'
import { chapters, labs, labLink, isChapter } from '../src/course.ts'
import { questions, scoresFrom, itemKey, validAnswers } from '../src/questions.ts'
import { lessons } from '../src/lessons.ts'
import katex from 'katex'

const macros = { '\\dd': '\\mathrm{d}', '\\R': '\\mathbb{R}', '\\divg': '\\operatorname{div}' }
const render = (math) =>
  katex.renderToString(math, { macros: { ...macros }, strict: 'ignore', throwOnError: true, trust: false })

test('Each chapter, experiment, example and question has a valid destination', () => {
  assert.equal(questions.length, chapters.length)
  assert.equal(new Set(labs.map((l) => l.id)).size, labs.length)
  const linked = lessons.flatMap((item) => item?.parts.map((x) => x.lab).filter(Boolean) ?? [])
  assert.deepEqual(
    linked,
    labs.map((l) => l.id),
  )
  for (const lab of labs) {
    assert.ok(existsSync('src/examples/' + lab.id + '.py'))
    assert.equal(localAnswer('我在做「' + lab.name + '」实验。').link, labLink(lab.id))
    render(lab.formula)
  }
  for (const [n, lesson] of lessons.entries()) {
    if (n === 5) continue
    assert.ok(lesson)
    for (const { lab } of lesson.parts) if (lab) assert.equal(labs.find((l) => l.id === lab)?.ch, n)
    for (const p of lesson.parts) {
      for (const text of [p.body, p.example ?? ''])
        for (const match of text.matchAll(/\$([^$]+)\$/g)) render(match[1])
      if (p.math) render(p.math)
    }
  }
})

test('Quiz completion is per unique correct answer, not attempts, and corrupted records are rejected', () => {
  const answers = {}
  for (const [ch, items] of questions.entries()) {
    assert.equal(items.length, 3)
    items.forEach((item, i) => {
      assert.ok(item.choices[item.answer])
      answers[itemKey(ch, i)] = item.answer
    })
  }
  assert.ok(validAnswers(answers))
  assert.deepEqual(
    scoresFrom(answers),
    chapters.map(() => 3),
  )
  answers['4-2'] = (answers['4-2'] + 1) % 3
  delete answers['3-1']
  assert.deepEqual(scoresFrom(answers), [3, 3, 3, 2, 2, 3, 3, 3])
  for (const bad of [
    null,
    [],
    { a: 1 },
    { '1-2': 8 },
    { '8-0': 0 },
    { '01-0': 1 },
    { '0-3': 1 },
    { '7-0': null },
    'test',
  ])
    assert.equal(validAnswers(bad), false)
})

test('Chapters 0 and 6–7 extend the original routes and stored quiz keys', () => {
  assert.ok(validAnswers({ '1-0': 1, '3-2': 1, '5-1': 0 }))
  assert.deepEqual(scoresFrom({ '1-0': 1, '3-2': 1, '5-1': 0 }), [0, 1, 0, 1, 0, 1, 0, 0])
  assert.ok(isChapter(0) && isChapter(7))
  for (const value of [null, '0', -1, 3.1, 8]) assert.equal(isChapter(value), false)
  for (const [i, ch] of chapters.entries()) {
    if (i === 5) continue
    const reply = localAnswer(ch.question)
    assert.ok(
      reply.text &&
        (reply.link === '#ch' + i || labs.some((l) => l.ch === i && labLink(l.id) === reply.link)),
    )
  }
  for (const query of ['推前', '角亏', '雅可比场', '雅可比矩阵', '法曲率']) {
    const { text } = localAnswer(query)
    assert.doesNotMatch(text, /[\x00-\x09\x0b-\x1f]/)
    for (const m of text.matchAll(/\$+([^$]+)\$+/g)) render(m[1])
  }
  assert.equal(localAnswer('雅可比场').link, '#lab/jacobi')
  assert.equal(localAnswer('雅可比矩阵').link, '#lab/polar')
  for (const {
    review: [title, href],
  } of questions.flat()) {
    assert.ok(title)
    const [path, query] = href.split('?')
    const params = new URLSearchParams(query)
    if (path.startsWith('#lab/')) assert.ok(labs.some((l) => labLink(l.id) === path))
    else if (path === '#ch5') assert.ok(labs.some((l) => l.id === params.get('topic')))
    else assert.ok(lessons[Number(path.slice(3))]?.parts[Number(params.get('part')) - 1])
  }
})

test('All symbolic presets verify nilpotence and produce valid KaTeX', () => {
  for (const preset of FORM_PRESETS) {
    const out = analyzeForm(preset.degree, preset.components)
    assert.equal(out.derivativeDegree, preset.degree + 1)
    assert.ok(out.d2Verified, preset.id)
    for (const text of [
      out.inputLatex,
      out.derivativeLatex,
      out.d2Latex,
      out.hodgeDualLatex,
      out.vectorCalcFormula,
      ...out.steps.map((s) => s.latex),
    ])
      render(text)
  }
  for (const id of ['angular', 'exact-1form', 'incompressible-2form', 'volume']) {
    const example = FORM_PRESETS.find((item) => item.id === id)
    assert.ok(analyzeForm(example.degree, example.components).isClosed, id)
  }
  assert.equal(analyzeForm(1, ['-y', 'x', '0']).derivativeLatex, '\\dd\\omega = 2\\,\\dd x \\wedge \\dd y')
  assert.equal(
    analyzeForm(2, ['x', 'y', 'z']).derivativeLatex,
    '\\dd\\beta = 3\\,\\dd x \\wedge \\dd y \\wedge \\dd z',
  )
  assert.equal(analyzeForm(3, ['xyz']).derivativeLatex, '\\dd\\nu=0')
})

test('Algebra handles negative coefficients, fractions, implicit multiplication and small terms', () => {
  const f = analyzeForm(0, ['-x²+2y'])
  assert.equal(f.derivativeLatex, '\\dd f = -2 x\\,\\dd x + 2\\,\\dd y')
  assert.equal(exprToLatex(diffExpr(parseExpr('xsin(y)'), 'x')), '\\sin\\left(y\\right)')
  assert.equal(exprToLatex(diffExpr(parseExpr('xy/2'), 'y')), '0.5 x')
  assert.equal(exprToLatex(diffExpr(parseExpr('x^-1'), 'x')), '-\\frac{1}{x^{2}}')
  assert.equal(analyzeForm(1, ['0.00000000001y', '0', '0']).isClosed, false)
  assert.ok(!analyzeForm(0, ['0.000001x']).derivativeLatex.includes('= 0\\,'))
  for (const invalid of [
    'x**2',
    '.',
    '2..3',
    '1/0',
    '1/(x-x)',
    'x^9',
    'z^-11',
    'sin(',
    'unknown(x)',
    'a'.repeat(121),
  ])
    assert.throws(() => parseExpr(invalid), invalid)
})

test('Tutor reads entire balanced expressions and preserves form orientation and repeated terms', () => {
  assert.equal(readForm('讲一讲张量丛'), null)
  for (const text of ['d(-y dx + x dy)', '计算 d(-y dx + 2x dy - x dy)']) {
    const { degree, values } = readForm(text)
    assert.equal(degree, 1)
    assert.equal(analyzeForm(degree, values).derivativeLatex, '\\dd\\omega = 2\\,\\dd x \\wedge \\dd y')
  }
  const a = readForm('d((x+y) dx + sin(x*y) dy)')
  assert.equal(a.degree, 1)
  assert.match(localAnswer('d((x+y) dx + sin(x*y) dy)').text, /cos/)
  const b = readForm('d(x dz∧dy + y dz∧dx)')
  assert.ok(analyzeForm(b.degree, b.values).isClosed)
  assert.throws(() => readForm('d(x dx + y dy∧dz)'))
  assert.throws(() => readForm('d(sin(x)'))
  assert.match(localAnswer('d(x²)').link, /degree=0/)
})

test('Remote settings have explicit HTTPS destinations and do not include credentials in the URL', () => {
  assert.equal(initialConfig.provider, 'local')
  assert.equal(
    serviceURL({ ...initialConfig, provider: 'openai' }).href,
    'https://api.openai.com/v1/chat/completions',
  )
  assert.equal(
    serviceURL({ ...initialConfig, provider: 'gemini', model: 'demo' }).href,
    'https://generativelanguage.googleapis.com/v1beta/models/demo:generateContent',
  )
  for (const base of [
    'http://invalid.example/',
    'https://example.com/?q=0',
    'https://example.com/#a',
    'file:///demo',
  ]) {
    assert.throws(() => serviceURL({ ...initialConfig, provider: 'openai', base }))
  }
})
