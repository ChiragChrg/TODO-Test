import { useState, type ReactNode } from 'react'
import { LargeTitle } from './LargeTitle'
import { NavBar } from './NavBar'

interface Props {
  title: string
  titleColor?: string
  left?: ReactNode
  right?: ReactNode
  toolbar?: ReactNode
  children?: ReactNode
}

/** A full screen: nav bar, large title that collapses on scroll, content and a bottom toolbar. */
export function Screen({ title, titleColor, left, right, toolbar, children }: Props) {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <section className="screen" aria-label={title}>
      <NavBar title={title} collapsed={collapsed} left={left} right={right} />
      <div className="screen-scroll" onScroll={(e) => setCollapsed(e.currentTarget.scrollTop > 44)}>
        <LargeTitle color={titleColor}>{title}</LargeTitle>
        {children}
      </div>
      {toolbar}
    </section>
  )
}
