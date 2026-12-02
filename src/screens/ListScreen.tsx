import { useState } from 'react'
import { TaskRow } from '../components/TaskRow'
import { TaskSheet, type TaskSheetProps } from '../components/TaskSheet'
import { dateKey } from '../lib/dates'
import { useNow } from '../lib/useNow'
import { SMART_LISTS, listTasks, smartTasks } from '../store/selectors'
import { LIST_COLORS, type SmartListId, type Task, type TodoList } from '../store/types'
import { useTodos } from '../store/useTodos'
import { GlassCard } from '../ui/GlassCard'
import { ChevronLeftIcon, PlusCircleIcon } from '../ui/icons'
import { Screen } from '../ui/Screen'
import { Toolbar } from '../ui/Toolbar'

export type ListTarget = { kind: 'list'; list: TodoList } | { kind: 'smart'; id: SmartListId }

interface Props {
  target: ListTarget
  onBack: () => void
}

/** The tasks of one list, or of a smart list (Today, Scheduled, All, Flagged). */
export function ListScreen({ target, onBack }: Props) {
  const { state, actions } = useTodos()
  const now = useNow()
  const [showCompleted, setShowCompleted] = useState(false)
  const [sheet, setSheet] = useState<{ task?: Task } | null>(null)

  const listId = target.kind === 'list' ? target.list.id : undefined
  const isList = listId !== undefined
  const listById = new Map(state.lists.map((l) => [l.id, l]))
  const completedCount = isList ? state.tasks.filter((t) => t.listId === listId && t.completed).length : 0

  let title: string
  let color: string
  let tasks: Task[]
  let defaults: TaskSheetProps['defaults']
  if (target.kind === 'list') {
    title = target.list.name
    color = LIST_COLORS[target.list.color]
    tasks = listTasks(state, target.list.id, showCompleted)
    defaults = { listId: target.list.id }
  } else {
    title = SMART_LISTS[target.id].title
    color = SMART_LISTS[target.id].color
    tasks = smartTasks(state, target.id, now, showCompleted)
    defaults = {
      listId: state.lists[0]?.id,
      due: target.id === 'today' || target.id === 'scheduled' ? dateKey(now) : undefined,
      flagged: target.id === 'flagged',
    }
  }

  return (
    <Screen
      title={title}
      titleColor={color}
      left={
        <button type="button" className="nav-btn nav-back" onClick={onBack}>
          <ChevronLeftIcon /> Lists
        </button>
      }
      toolbar={
        <Toolbar>
          <button type="button" className="toolbar-btn toolbar-btn-strong" onClick={() => setSheet({})}>
            <PlusCircleIcon /> New Task
          </button>
          <button
            type="button"
            className="toolbar-btn"
            aria-pressed={showCompleted}
            onClick={() => setShowCompleted((s) => !s)}
          >
            {showCompleted ? 'Hide Completed' : 'Show Completed'}
          </button>
        </Toolbar>
      }
    >
      {listId !== undefined && showCompleted && completedCount > 0 && (
        <div className="completed-bar">
          <span>{completedCount} Completed</span>
          <button type="button" className="link-btn" onClick={() => actions.clearCompleted(listId)}>
            Clear
          </button>
        </div>
      )}

      {tasks.length > 0 ? (
        <GlassCard className="glass-list">
          <ul className="rows">
            {tasks.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                list={listById.get(t.listId)}
                showList={!isList}
                now={now}
                onEdit={(task) => setSheet({ task })}
              />
            ))}
          </ul>
        </GlassCard>
      ) : (
        <div className="empty" role="status">
          <p className="empty-title">{showCompleted ? 'No Tasks' : 'All Done'}</p>
          <p>Tap “New Task” to add one.</p>
        </div>
      )}

      {sheet && <TaskSheet task={sheet.task} defaults={defaults} onClose={() => setSheet(null)} />}
    </Screen>
  )
}
