import type { CSSProperties } from 'react'
import { cx } from '../lib/cx'

interface Props {
  checked: boolean
  onChange: () => void
  label: string
  /** Fill colour when checked; defaults to the tint. */
  color?: string
}

/** Round iOS-style completion circle with a 44px tap target. */
export function Checkbox({ checked, onChange, label, color }: Props) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className={cx('checkbox', checked && 'is-checked')}
      style={color ? ({ '--check-color': color } as CSSProperties) : undefined}
      onClick={(e) => {
        e.stopPropagation()
        onChange()
      }}
    >
      <span className="checkbox-circle" aria-hidden="true" />
    </button>
  )
}
