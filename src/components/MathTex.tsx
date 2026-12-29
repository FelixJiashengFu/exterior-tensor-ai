import 'katex/dist/katex.min.css'
import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import katex from 'katex'

interface MathTexProps {
  math: string
  display?: boolean
  className?: string
}

const macros = {
  '\\R': '\\mathbb{R}',
  '\\C': '\\mathbb{C}',
  '\\Z': '\\mathbb{Z}',
  '\\dd': '\\mathrm{d}',
  '\\grad': '\\operatorname{grad}',
  '\\curl': '\\operatorname{curl}',
  '\\divg': '\\operatorname{div}',
  '\\Tr': '\\operatorname{Tr}',
}

function MathBlock({ html, className }: { html: string; className: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => setWide(el.scrollWidth > el.clientWidth + 2)
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    el.scrollLeft = 0
    measure()
    return () => observer.disconnect()
  }, [html])
  return (
    <div
      ref={ref}
      className={'math-display ' + className}
      tabIndex={wide ? 0 : undefined}
      role={wide ? 'group' : undefined}
      aria-label={wide ? '公式，可用左右方向键滚动' : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export const MathTex = memo(function MathTex({ math, display = false, className = '' }: MathTexProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: display,
        throwOnError: true,
        strict: 'ignore',
        macros: { ...macros },
        trust: false,
        maxSize: 8,
        maxExpand: 300,
      })
    } catch {
      return null
    }
  }, [math, display])
  if (!html) return <code className="math-fallback">{math}</code>
  if (display) return <MathBlock html={html} className={className} />
  return <span className={'math-inline ' + className} dangerouslySetInnerHTML={{ __html: html }} />
})

export function Rich({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(\$[^$\n]+\$)/g)
        .map((part, i) => (i % 2 ? <MathTex math={part.slice(1, -1)} key={i} /> : part))}
    </>
  )
}
