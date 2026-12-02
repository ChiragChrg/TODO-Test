import { useCallback, useEffect, useRef, useState } from 'react'
import { cx } from './lib/cx'
import { HomeScreen } from './screens/HomeScreen'
import { ListScreen } from './screens/ListScreen'
import { isSmartListId } from './store/selectors'
import type { SmartListId } from './store/types'
import { useTodos } from './store/useTodos'
import { Wallpaper } from './ui/Wallpaper'

export type Route = { name: 'home' } | { name: 'list'; id: string } | { name: 'smart'; id: SmartListId }

export function parseHash(hash: string): Route {
  const [kind, id] = hash.replace(/^#\/?/, '').split('/')
  if (kind === 'list' && id) return { name: 'list', id: decodeURIComponent(id) }
  if (kind === 'smart' && isSmartListId(id)) return { name: 'smart', id }
  return { name: 'home' }
}

export function routeHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/'
    case 'list':
      return `#/list/${encodeURIComponent(route.id)}`
    case 'smart':
      return `#/smart/${route.id}`
  }
}

/**
 * Two-level navigation kept in the URL hash, so the browser back button and
 * swipe-back on iOS work. No router library needed.
 */
export default function App() {
  const { state } = useTodos()
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [direction, setDirection] = useState<'none' | 'forward' | 'back'>('none')
  /** Whether we pushed the current entry ourselves, so "back" can pop it. */
  const pushed = useRef(false)

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHash(window.location.hash)
      if (next.name === 'home') pushed.current = false
      setDirection(next.name === 'home' ? 'back' : 'forward')
      setRoute(next)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const open = useCallback((next: Route) => {
    pushed.current = true
    window.location.hash = routeHash(next)
  }, [])

  const back = useCallback(() => {
    if (pushed.current) window.history.back()
    else window.location.replace(routeHash({ name: 'home' }))
  }, [])

  const list = route.name === 'list' ? state.lists.find((l) => l.id === route.id) : undefined
  let key: string
  let screen
  if (route.name === 'list' && list) {
    key = routeHash(route)
    screen = <ListScreen target={{ kind: 'list', list }} onBack={back} />
  } else if (route.name === 'smart') {
    key = routeHash(route)
    screen = <ListScreen target={{ kind: 'smart', id: route.id }} onBack={back} />
  } else {
    // Home, or a link to a list that no longer exists.
    key = routeHash({ name: 'home' })
    screen = (
      <HomeScreen
        onOpenList={(id) => open({ name: 'list', id })}
        onOpenSmart={(id) => open({ name: 'smart', id })}
      />
    )
  }

  return (
    <div className="app">
      <Wallpaper />
      <main className="screen-host">
        <div key={key} className={cx('screen-frame', direction !== 'none' && `screen-anim-${direction}`)}>
          {screen}
        </div>
      </main>
    </div>
  )
}
