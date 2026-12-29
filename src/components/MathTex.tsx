import 'katex/dist/katex.min.css';
import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTexProps {
  math: string;
  display?: boolean;
  className?: string;
}

const MACROS: Record<string, string> = {
  '\\R': '\\mathbb{R}',
  '\\C': '\\mathbb{C}',
  '\\Z': '\\mathbb{Z}',
  '\\dd': '\\mathrm{d}',
  '\\grad': '\\operatorname{grad}',
  '\\curl': '\\operatorname{curl}',
  '\\divg': '\\operatorname{div}',
  '\\Tr': '\\operatorname{Tr}',
};

export const MathTex: React.FC<MathTexProps> = React.memo(
  ({ math, display = false, className = '' }) => {
    const html = useMemo(() => {
      try {
        return katex.renderToString(math, {
          displayMode: display,
          throwOnError: false,
          strict: 'ignore',
          macros: MACROS,
          trust: true,
        });
      } catch {
        return math;
      }
    }, [math, display]);

    if (display) {
      return (
        <div
          className={`math-display ${className}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    return (
      <span
        className={`math-inline ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
);

MathTex.displayName = 'MathTex';
