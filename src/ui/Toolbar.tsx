import type { ReactNode } from 'react'

export function Toolbar({ children }: { children: ReactNode }) {
  return (
    <div className="glass glass-strong toolbar" role="toolbar">
      {children}
    </div>
  )
}
