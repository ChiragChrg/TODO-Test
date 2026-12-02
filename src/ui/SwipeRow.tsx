import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { cx } from '../lib/cx'

export interface SwipeAction {
  label: string
  /** CSS colour for the button background. */
  color: string
  icon?: ReactNode
  onAction: () => void
}

interface Props {
  actions: SwipeAction[]
  children: ReactNode
}

const ACTION_WIDTH = 74
/** Pixels of movement before deciding whether the gesture is a swipe or a scroll. */
const SLOP = 10

interface Gesture {
  pointerId: number
  x: number
  y: number
  startOffset: number
  mode: 'pending' | 'swipe' | 'scroll'
}

/**
 * Swipe left to reveal actions. A swipe only starts after a mostly horizontal drag of more
 * than 10px, so vertical scrolling keeps working. The actions are also reachable elsewhere
 * (the task sheet) for keyboard and assistive-tech users.
 */
export function SwipeRow({ actions, children }: Props) {
  const max = actions.length * ACTION_WIDTH
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const gesture = useRef<Gesture | null>(null)
  const suppressClickUntil = useRef(0)
  const isOpen = offset !== 0

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    gesture.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, startOffset: offset, mode: 'pending' }
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    if (!g || g.pointerId !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (g.mode === 'pending') {
      if (Math.abs(dx) > SLOP && Math.abs(dx) > Math.abs(dy)) {
        g.mode = 'swipe'
        e.currentTarget.setPointerCapture?.(e.pointerId)
        setDragging(true)
      } else if (Math.abs(dy) > SLOP) {
        g.mode = 'scroll'
      }
    }
    if (g.mode === 'swipe') setOffset(Math.max(-max - 24, Math.min(0, g.startOffset + dx)))
  }

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    if (!g || g.pointerId !== e.pointerId) return
    gesture.current = null
    if (g.mode !== 'swipe') return
    setDragging(false)
    setOffset((o) => (o < -max / 2 ? -max : 0))
    suppressClickUntil.current = Date.now() + 300
  }

  return (
    <div className={cx('swipe-row', dragging && 'is-dragging')}>
      <div className="swipe-actions" style={{ width: -offset }} aria-hidden={!isOpen}>
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            className="swipe-action"
            style={{ background: a.color }}
            tabIndex={isOpen ? 0 : -1}
            onClick={() => {
              setOffset(0)
              a.onAction()
            }}
          >
            {a.icon}
            <span>{a.label}</span>
          </button>
        ))}
      </div>
      <div
        className="swipe-content"
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={(e) => {
          // Swallow the click that ends a swipe, and use a tap on an open row to close it.
          if (Date.now() < suppressClickUntil.current || isOpen) {
            e.preventDefault()
            e.stopPropagation()
            if (Date.now() >= suppressClickUntil.current) setOffset(0)
          }
        }}
      >
        {children}
      </div>
    </div>
  )
}
