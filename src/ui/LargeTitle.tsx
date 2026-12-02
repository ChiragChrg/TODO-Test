import type { CSSProperties, ReactNode } from 'react'

export function LargeTitle({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <h1 className="large-title" style={color ? ({ '--title-color': color } as CSSProperties) : undefined}>
      {children}
    </h1>
  )
}
