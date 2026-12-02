import type { HTMLAttributes } from 'react'
import { cx } from '../lib/cx'

interface Props extends HTMLAttributes<HTMLDivElement> {
  strong?: boolean
}

/** A frosted-glass surface. Do not nest one inside another. */
export function GlassCard({ strong, className, ...rest }: Props) {
  return <div className={cx('glass', strong && 'glass-strong', className)} {...rest} />
}
