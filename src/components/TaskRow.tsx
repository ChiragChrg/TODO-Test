import { useEffect, useRef, useState } from 'react'
import { cx } from '../lib/cx'
import { dateKey, formatDue } from '../lib/dates'
import { prefersReducedMotion } from '../lib/motion'
import { isOverdue } from '../store/selectors'
import { LIST_COLORS, type Priority, type Task, type TodoList } from '../store/types'
import { useTodos } from '../store/useTodos'
import { Checkbox } from '../ui/Checkbox'
import { FlagIcon, TrashIcon } from '../ui/icons'
import { SwipeRow } from '../ui/SwipeRow'

export const PRIORITY_MARK: Record<Priority, string> = { none: '', low: '!', medium: '!!', high: '!!!' }

interface Props {
  task: Task
  list?: TodoList
  /** Show which list the task is in (smart lists and search). */
  showList?: boolean
  now: Date
  onEdit: (task: Task) => void
  /** How long a just-ticked task stays visible before it is completed. Defaults to 600ms (0 with reduced motion). */
  completeDelay?: number
}

export function TaskRow({ task, list, showList, now, onEdit, completeDelay }: Props) {
  const { actions } = useTodos()
  const [pending, setPending] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const delay = completeDelay ?? (prefersReducedMotion() ? 0 : 600)
  const taskId = task.id

  // If the row goes away (navigation, re-sort) while a completion is pending, finish it.
  useEffect(
    () => () => {
      if (timer.current !== undefined) {
        window.clearTimeout(timer.current)
        timer.current = undefined
        actions.toggleTask(taskId)
      }
    },
    [actions, taskId],
  )

  const toggle = () => {
    if (timer.current !== undefined) {
      // Second tap while pending: undo.
      window.clearTimeout(timer.current)
      timer.current = undefined
      setPending(false)
      return
    }
    if (task.completed || delay <= 0) {
      actions.toggleTask(task.id)
      return
    }
    setPending(true)
    timer.current = window.setTimeout(() => {
      timer.current = undefined
      setPending(false)
      actions.toggleTask(taskId)
    }, delay)
  }

  const remove = () => {
    if (prefersReducedMotion()) {
      actions.deleteTask(task.id)
      return
    }
    setLeaving(true)
    window.setTimeout(() => actions.deleteTask(taskId), 220)
  }

  const checked = task.completed || pending
  const overdue = isOverdue(task, dateKey(now))
  const color = list ? LIST_COLORS[list.color] : undefined
  const mark = PRIORITY_MARK[task.priority]

  return (
    <li className={cx('task-item', leaving && 'is-leaving')}>
      <SwipeRow
        actions={[
          {
            label: task.flagged ? 'Unflag' : 'Flag',
            color: 'var(--warn)',
            icon: <FlagIcon />,
            onAction: () => actions.updateTask(task.id, { flagged: !task.flagged }),
          },
          { label: 'Delete', color: 'var(--danger)', icon: <TrashIcon />, onAction: remove },
        ]}
      >
        <div className={cx('task-row', checked && 'is-done')}>
          <Checkbox checked={checked} onChange={toggle} label={task.title} color={color} />
          <button type="button" className="task-main" onClick={() => onEdit(task)}>
            <span className="task-title">
              {mark && (
                <span className="task-priority">
                  <span aria-hidden="true">{mark} </span>
                  <span className="sr-only">{task.priority} priority: </span>
                </span>
              )}
              {task.title}
            </span>
            {task.notes && <span className="task-notes">{task.notes}</span>}
            {(task.due || (showList && list)) && (
              <span className="task-meta">
                {task.due && (
                  <span className={cx(overdue && 'is-overdue')}>
                    {overdue && <span className="sr-only">Overdue: </span>}
                    {formatDue(task.due, task.time, now)}
                  </span>
                )}
                {showList && list && (
                  <span className="task-list">
                    <i style={{ background: color }} aria-hidden="true" />
                    {list.name}
                  </span>
                )}
              </span>
            )}
          </button>
          {task.flagged && (
            <span className="task-flag">
              <FlagIcon />
              <span className="sr-only">Flagged</span>
            </span>
          )}
        </div>
      </SwipeRow>
    </li>
  )
}
