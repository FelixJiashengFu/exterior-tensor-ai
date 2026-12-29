import { useEffect, useRef, useState } from 'react'

export function recall<T>(key: string, fallback: T, valid: (obj: unknown) => obj is T) {
  try {
    const value = JSON.parse(localStorage.getItem('atlas-v2-' + key) ?? 'null')
    return valid(value) ? value : fallback
  } catch {
    return fallback
  }
}
export function remember(key: string, value: unknown) {
  try {
    localStorage.setItem('atlas-v2-' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return false
  }
}

export function useCopy(value: string) {
  const [status, set] = useState<'done' | 'failed' | ''>('')
  useEffect(() => {
    if (!status) return
    const timer = window.setTimeout(() => set(''), 4200)
    return () => clearTimeout(timer)
  }, [status])
  useEffect(() => set(''), [value])
  return { status, copy: async () => set((await copyText(value)) ? 'done' : 'failed') }
}

export function saveFile(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const el = document.createElement('a')
  el.href = url
  el.download = name
  document.body.append(el)
  el.click()
  el.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
  }, [])
  return {
    ref,
    onCancel: onClose,
    onClick: (event: React.MouseEvent<HTMLDialogElement>) => {
      if (event.target !== ref.current) return
      const r = event.currentTarget.getBoundingClientRect()
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      )
        onClose()
    },
  }
}

export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[\s\-\u2010-\u2015()._]/g, '')
}
