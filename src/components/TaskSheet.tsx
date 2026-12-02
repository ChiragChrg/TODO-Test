import { useId, useRef, useState, type FormEvent } from 'react'
import { cx } from '../lib/cx'
import { dateKey, formatDue, nextHour } from '../lib/dates'
import { LIST_COLORS, PRIORITIES, type Priority, type Task } from '../store/types'
import { useTodos } from '../store/useTodos'
import { GlassSheet } from '../ui/GlassSheet'
import { CalendarIcon, ClockIcon, FlagIcon, ListIcon } from '../ui/icons'
import { Switch } from '../ui/Switch'

const PRIORITY_LABEL: Record<Priority, { text: string; name: string }> = {
  none: { text: 'None', name: 'No priority' },
  low: { text: '!', name: 'Low priority' },
  medium: { text: '!!', name: 'Medium priority' },
  high: { text: '!!!', name: 'High priority' },
}

export interface TaskSheetProps {
  /** The task to edit; omit to create a new one. */
  task?: Task
  /** Starting values for a new task (e.g. the list or smart list it is created from). */
  defaults?: Partial<Pick<Task, 'listId' | 'due' | 'flagged'>>
  onClose: () => void
}

export function TaskSheet({ task, defaults, onClose }: TaskSheetProps) {
  const { state, actions } = useTodos()
  const [now] = useState(() => new Date())
  const [title, setTitle] = useState(task?.title ?? '')
  const [notes, setNotes] = useState(task?.notes ?? '')
  const [due, setDue] = useState(task?.due ?? defaults?.due ?? '')
  const [time, setTime] = useState(task?.time ?? '')
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'none')
  const [flagged, setFlagged] = useState(task?.flagged ?? defaults?.flagged ?? false)
  const [listId, setListId] = useState(task?.listId ?? defaults?.listId ?? state.lists[0]?.id ?? '')
  const titleRef = useRef<HTMLInputElement>(null)
  const ids = { date: useId(), time: useId(), flag: useId(), priority: useId(), list: useId() }

  const list = state.lists.find((l) => l.id === listId)
  const canSave = title.trim().length > 0 && !!list

  const save = (e?: FormEvent) => {
    e?.preventDefault()
    if (!canSave) return
    const fields = {
      title: title.trim(),
      notes: notes.trim() || undefined,
      due: due || undefined,
      time: due && time ? time : undefined,
      priority,
      flagged,
      listId,
    }
    if (task) actions.updateTask(task.id, fields)
    else actions.addTask(fields)
    onClose()
  }

  return (
    <GlassSheet
      title={task ? 'Details' : 'New Task'}
      onClose={onClose}
      initialFocusRef={titleRef}
      leading={
        <button type="button" className="nav-btn" onClick={onClose}>
          Cancel
        </button>
      }
      trailing={
        <button type="button" className="nav-btn nav-btn-strong" disabled={!canSave} onClick={() => save()}>
          {task ? 'Done' : 'Add'}
        </button>
      }
    >
      <form className="form" onSubmit={save}>
        <div className="group">
          <input
            ref={titleRef}
            className="form-input"
            placeholder="Title"
            aria-label="Title"
            enterKeyHint="done"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="form-input"
            placeholder="Notes"
            aria-label="Notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="group">
          <div className="form-row">
            <span className="row-icon" style={{ background: '#ff3b30' }}>
              <CalendarIcon />
            </span>
            <span className="form-label" id={ids.date}>
              Date
              {due && <small>{formatDue(due, undefined, now)}</small>}
            </span>
            <Switch
              checked={!!due}
              labelledBy={ids.date}
              onChange={(on) => {
                setDue(on ? dateKey(now) : '')
                if (!on) setTime('')
              }}
            />
          </div>
          {due && (
            <input
              type="date"
              className="form-input form-picker"
              aria-label="Due date"
              value={due}
              onChange={(e) => {
                setDue(e.target.value)
                if (!e.target.value) setTime('')
              }}
            />
          )}
          <div className="form-row">
            <span className="row-icon" style={{ background: '#007aff' }}>
              <ClockIcon />
            </span>
            <span className="form-label" id={ids.time}>
              Time
            </span>
            <Switch
              checked={!!due && !!time}
              disabled={!due}
              labelledBy={ids.time}
              onChange={(on) => setTime(on ? nextHour(now) : '')}
            />
          </div>
          {due && time && (
            <input
              type="time"
              className="form-input form-picker"
              aria-label="Due time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          )}
        </div>

        <div className="group">
          <div className="form-row">
            <span className="row-icon" style={{ background: '#ff9500' }}>
              <FlagIcon />
            </span>
            <span className="form-label" id={ids.flag}>
              Flag
            </span>
            <Switch checked={flagged} labelledBy={ids.flag} onChange={setFlagged} />
          </div>
          <div className="form-row">
            <span className="form-label" id={ids.priority}>
              Priority
            </span>
            <div className="segmented" role="radiogroup" aria-labelledby={ids.priority}>
              {PRIORITIES.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={priority === p}
                  aria-label={PRIORITY_LABEL[p].name}
                  className={cx('segment', priority === p && 'is-active')}
                  onClick={() => setPriority(p)}
                >
                  {PRIORITY_LABEL[p].text}
                </button>
              ))}
            </div>
          </div>
          <div className="form-row">
            <span className="row-icon" style={{ background: list ? LIST_COLORS[list.color] : '#8e8e93' }}>
              <ListIcon />
            </span>
            <label className="form-label" htmlFor={ids.list}>
              List
            </label>
            <select id={ids.list} className="form-select" value={listId} onChange={(e) => setListId(e.target.value)}>
              {state.lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {task && (
          <button
            type="button"
            className="danger-btn"
            onClick={() => {
              actions.deleteTask(task.id)
              onClose()
            }}
          >
            Delete Task
          </button>
        )}
        {/* Lets Enter in the title field submit the form. */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </GlassSheet>
  )
}
