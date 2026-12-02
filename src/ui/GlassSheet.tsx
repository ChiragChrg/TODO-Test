import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../lib/cx'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Drag distance (px) past which releasing the grab handle dismisses the sheet. */
const DISMISS_DISTANCE = 120

interface Props {
  title: string
  onClose: () => void
  leading?: ReactNode
  trailing?: ReactNode
  children: ReactNode
  /** Element to focus when the sheet opens; defaults to the first focusable element. */
  initialFocusRef?: RefObject<HTMLElement>
}

/**
 * Modal bottom sheet on glass. Mount it to open, unmount to close.
 * Traps focus, closes on Escape, on a tap outside, or when dragged down by its header.
 */
export function GlassSheet({ title, onClose, leading, trailing, children, initialFocusRef }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const [drag, setDrag] = useState(0)
  const dragStart = useRef<{ y: number; pointerId: number } | null>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const target = initialFocusRef?.current ?? sheetRef.current?.querySelector<HTMLElement>(FOCUSABLE)
    target?.focus()
    return () => previous?.focus?.()
  }, [initialFocusRef])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !sheetRef.current) return
    const items = Array.from(sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const onHeaderPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    dragStart.current = { y: e.clientY, pointerId: e.pointerId }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onHeaderPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const start = dragStart.current
    if (!start || start.pointerId !== e.pointerId) return
    setDrag(Math.max(0, e.clientY - start.y))
  }
  const onHeaderPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const start = dragStart.current
    if (!start || start.pointerId !== e.pointerId) return
    dragStart.current = null
    if (e.clientY - start.y > DISMISS_DISTANCE) onClose()
    else setDrag(0)
  }

  return createPortal(
    <div className="sheet-layer">
      <div className="sheet-backdrop" aria-hidden="true" onClick={onClose} />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx('glass glass-strong sheet', drag > 0 && 'is-dragging')}
        style={drag > 0 ? { transform: `translateY(${drag}px)` } : undefined}
        onKeyDown={onKeyDown}
      >
        <div
          className="sheet-header"
          onPointerDown={onHeaderPointerDown}
          onPointerMove={onHeaderPointerMove}
          onPointerUp={onHeaderPointerEnd}
          onPointerCancel={onHeaderPointerEnd}
        >
          <div className="sheet-grab" aria-hidden="true" />
          <div className="sheet-bar">
            <div className="sheet-side">{leading}</div>
            <h2 id={titleId} className="sheet-title">
              {title}
            </h2>
            <div className="sheet-side sheet-side-end">{trailing}</div>
          </div>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
