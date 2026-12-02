import type { CSSProperties } from 'react'
import { searchTasks } from '../store/selectors'
import { LIST_COLORS, type Task } from '../store/types'
import { useTodos } from '../store/useTodos'
import { GlassCard } from '../ui/GlassCard'
import { TaskRow } from './TaskRow'

interface Props {
  query: string
  now: Date
  onEdit: (task: Task) => void
}

/** Tasks across all lists whose title or notes match, grouped by list. */
export function SearchResults({ query, now, onEdit }: Props) {
  const { state } = useTodos()
  const groups = searchTasks(state, query)

  if (groups.length === 0) {
    return (
      <div className="empty" role="status">
        <p className="empty-title">No Results</p>
        <p>Nothing matches “{query.trim()}”.</p>
      </div>
    )
  }

  return (
    <div className="search-results">
      {groups.map(({ list, tasks }) => (
        <section key={list.id} aria-label={list.name}>
          <h2 className="section-title tinted" style={{ '--title-color': LIST_COLORS[list.color] } as CSSProperties}>
            {list.name}
          </h2>
          <GlassCard className="glass-list">
            <ul className="rows">
              {tasks.map((t) => (
                <TaskRow key={t.id} task={t} list={list} now={now} onEdit={onEdit} />
              ))}
            </ul>
          </GlassCard>
        </section>
      ))}
    </div>
  )
}
