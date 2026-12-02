import type { ReactNode } from 'react'
import { cx } from '../lib/cx'

interface Props {
  title: string
  /** True once the large title has scrolled away: shows the small centred title on glass. */
  collapsed: boolean
  left?: ReactNode
  right?: ReactNode
}

export function NavBar({ title, collapsed, left, right }: Props) {
  return (
    <header className={cx('navbar', collapsed && 'is-collapsed')}>
      <div className="navbar-side">{left}</div>
      <div className="navbar-title" aria-hidden={!collapsed}>
        {title}
      </div>
      <div className="navbar-side navbar-right">{right}</div>
    </header>
  )
}
