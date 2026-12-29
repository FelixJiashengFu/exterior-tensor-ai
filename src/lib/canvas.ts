import { useLayoutEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react'

export type Painter = (ctx: CanvasRenderingContext2D, width: number, height: number) => void

const painters = new WeakMap<HTMLCanvasElement, Painter>()
/** Re-project at export resolution instead of magnifying screen pixels. */
export function paintSnapshot(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) {
  const paint = painters.get(canvas)
  if (!paint) {
    ctx.drawImage(canvas, 0, 0, w, h)
    return
  }
  ctx.save()
  ctx.scale(w / canvas.clientWidth, h / canvas.clientHeight)
  paint(ctx, canvas.clientWidth, canvas.clientHeight)
  ctx.restore()
}

/** Paint in CSS pixels only when data, layout or pixel ratio changes. */
export function useCanvas(paint: Painter) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const draw = useRef(paint)
  const redraw = useRef(() => {})
  useLayoutEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    let frame = 0
    function update() {
      const w = el!.clientWidth,
        h = el!.clientHeight
      if (!w || !h) return
      const scale = Math.min(window.devicePixelRatio || 1, 2.5)
      const width = Math.round(w * scale),
        height = Math.round(h * scale)
      if (el!.width !== width || el!.height !== height) {
        el!.width = width
        el!.height = height
      }
      ctx!.save()
      ctx!.setTransform(width / w, 0, 0, height / h, 0, 0)
      ctx!.clearRect(0, 0, w, h)
      draw.current(ctx!, w, h)
      ctx!.restore()
    }
    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    redraw.current = schedule
    const observer = new ResizeObserver(schedule)
    observer.observe(el)
    window.addEventListener('resize', schedule)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])
  useLayoutEffect(() => {
    draw.current = paint
    if (canvas.current) painters.set(canvas.current, paint)
    redraw.current()
  }, [paint])
  return canvas
}

export function useOrbit(initialYaw: number, initialPitch: number, pause?: () => void) {
  const [view, setView] = useState(() => {
    const params = new URLSearchParams(location.hash.split('?')[1])
    const yaw = Number(params.get('yaw')),
      pitch = Number(params.get('pitch'))
    if (
      location.hash.startsWith('#lab/') &&
      params.has('yaw') &&
      params.has('pitch') &&
      Math.abs(yaw) <= Math.PI * 2 &&
      Math.abs(pitch) <= 1.48
    )
      return { yaw, pitch }
    return { yaw: initialYaw, pitch: initialPitch }
  })
  const drag = useRef<{ x: number; y: number; id: number } | null>(null)
  const turn = (x: number, y: number) =>
    setView((prev) => ({
      yaw: (prev.yaw - x) % (Math.PI * 2),
      pitch: Math.max(-1.48, Math.min(1.48, prev.pitch + y)),
    }))
  function reset() {
    setView({ yaw: initialYaw, pitch: initialPitch })
  }
  const controls = {
    tabIndex: 0,
    className: 'orbit',
    onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
      if (!e.isPrimary || e.button !== 0) return
      pause?.()
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
    },
    onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
      const d = drag.current
      if (!d || d.id !== e.pointerId) return
      turn((e.clientX - d.x) * 0.009, (e.clientY - d.y) * 0.009)
      d.x = e.clientX
      d.y = e.clientY
    },
    onLostPointerCapture() {
      drag.current = null
    },
    onKeyDown(e: KeyboardEvent<HTMLCanvasElement>) {
      if (!['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'Home'].includes(e.key)) return
      e.preventDefault()
      pause?.()
      if (e.key === 'Home') return reset()
      turn(
        e.key === 'ArrowLeft' ? -0.12 : e.key === 'ArrowRight' ? 0.12 : 0,
        e.key === 'ArrowUp' ? -0.12 : e.key === 'ArrowDown' ? 0.12 : 0,
      )
    },
  }
  return { view, reset, controls }
}

/** Time-based playback that pauses out of view and in background tabs. */
export function usePlayback(active: boolean, step: (seconds: number) => void, fps = 30) {
  const ref = useRef<HTMLDivElement>(null)
  const fn = useRef(step)
  useLayoutEffect(() => {
    fn.current = step
  }, [step])
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !active) return
    let id = 0,
      visible = false,
      last = 0
    function tick(now: number) {
      if (!last) last = now
      if (now - last >= 1000 / fps - 1) {
        fn.current(Math.min((now - last) / 1000, 0.1))
        last = now
      }
      id = requestAnimationFrame(tick)
    }
    function update() {
      cancelAnimationFrame(id)
      last = 0
      if (visible && !document.hidden) id = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    io.observe(el)
    document.addEventListener('visibilitychange', update)
    return () => {
      io.disconnect()
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [active, fps])
  return ref
}
