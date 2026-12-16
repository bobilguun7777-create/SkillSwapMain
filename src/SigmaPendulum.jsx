import { useCallback, useEffect, useRef, useState } from 'react'

const REST_LENGTH = 74
const SPRING_STIFFNESS = 34
const DAMPING = 3.1
const GRAVITY = 1500
const SYMBOL_SIZE = 48

export default function SigmaPendulum() {
  const [viewport, setViewport] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }))
  const anchor = { x: viewport.width - 35, y: 78 }
  const physics = useRef({ x: anchor.x, y: anchor.y + REST_LENGTH, vx: 0, vy: 0 })
  const [position, setPosition] = useState(() => ({ x: anchor.x, y: anchor.y + REST_LENGTH }))
  const dragging = useRef(false)
  const dragOffset = useRef({ x: 0, y: 0 })
  const pointerSample = useRef({ x: 0, y: 0, time: 0 })
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const state = physics.current
    state.x = Math.min(viewport.width - SYMBOL_SIZE / 2 - 8, Math.max(SYMBOL_SIZE / 2 + 8, state.x))
    state.y = Math.min(viewport.height - SYMBOL_SIZE / 2 - 8, Math.max(30, state.y))
  }, [viewport])

  useEffect(() => {
    let frame
    let previousTime = 0
    const step = (now) => {
      const state = physics.current
      const dt = previousTime ? Math.min((now - previousTime) / 1000, 0.032) : 0
      previousTime = now
      if (!dragging.current && dt > 0) {
        const dx = state.x - anchor.x
        const dy = state.y - anchor.y
        const distance = Math.max(1, Math.hypot(dx, dy))
        const spring = -SPRING_STIFFNESS * (distance - REST_LENGTH)
        const ax = spring * dx / distance - DAMPING * state.vx
        const ay = GRAVITY + spring * dy / distance - DAMPING * state.vy
        state.vx += ax * dt
        state.vy += ay * dt
        state.x += state.vx * dt
        state.y += state.vy * dt
        const radius = SYMBOL_SIZE / 2
        if (state.x < radius || state.x > viewport.width - radius) {
          state.x = Math.max(radius, Math.min(viewport.width - radius, state.x))
          state.vx *= -0.45
        }
        if (state.y < radius || state.y > viewport.height - radius) {
          state.y = Math.max(radius, Math.min(viewport.height - radius, state.y))
          state.vy *= -0.4
        }
        setPosition({ x: state.x, y: state.y })
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [anchor.x, anchor.y, viewport.height, viewport.width])

  const onPointerDown = useCallback((event) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragging.current = true
    setIsDragging(true)
    const state = physics.current
    dragOffset.current = { x: state.x - event.clientX, y: state.y - event.clientY }
    pointerSample.current = { x: event.clientX, y: event.clientY, time: performance.now() }
    state.vx = 0
    state.vy = 0
  }, [])

  const onPointerMove = useCallback((event) => {
    if (!dragging.current) return
    const state = physics.current
    const now = performance.now()
    const elapsed = Math.max(1, now - pointerSample.current.time) / 1000
    const x = event.clientX + dragOffset.current.x
    const y = event.clientY + dragOffset.current.y
    state.vx = (event.clientX - pointerSample.current.x) / elapsed
    state.vy = (event.clientY - pointerSample.current.y) / elapsed
    state.x = Math.max(SYMBOL_SIZE / 2, Math.min(viewport.width - SYMBOL_SIZE / 2, x))
    state.y = Math.max(SYMBOL_SIZE / 2, Math.min(viewport.height - SYMBOL_SIZE / 2, y))
    pointerSample.current = { x: event.clientX, y: event.clientY, time: now }
    setPosition({ x: state.x, y: state.y })
  }, [viewport.height, viewport.width])

  const onPointerUp = useCallback(() => {
    if (!dragging.current) return
    dragging.current = false
    setIsDragging(false)
  }, [])

  const cordPath = `M ${anchor.x} ${anchor.y} Q ${(anchor.x + position.x) / 2 + 5} ${(anchor.y + position.y) / 2} ${position.x} ${position.y}`

  return (
    <>
      <svg className="sigma-string-layer" aria-hidden="true" viewBox={`0 0 ${viewport.width} ${viewport.height}`} preserveAspectRatio="none">
        <path className="sigma-cord-shadow" d={cordPath} />
        <path className="sigma-cord" d={cordPath} />
      </svg>
      <button
        type="button"
        className={`sigma-pendant${isDragging ? ' is-dragging' : ''}`}
        style={{ left: position.x, top: position.y }}
        aria-label="Drag the sigma symbol"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <span className="sigma-glyph" aria-hidden="true">Σ</span>
      </button>
    </>
  )
}
