import { useState, type ReactNode } from 'react'
import { ListSheet } from '../components/ListSheet'
import { SearchResults } from '../components/SearchResults'
import { TaskSheet } from '../components/TaskSheet'
import { useNow } from '../lib/useNow'
import { SMART_LISTS, listCounts, smartCounts } from '../store/selectors'
import { LIST_COLORS, SMART_LIST_IDS, type SmartListId, type Task, type TodoList } from '../store/types'
import { useTodos } from '../store/useTodos'
import { GlassCard } from '../ui/GlassCard'
import {
  CalendarIcon,
  ChevronRightIcon,
  ClockIcon,
  FlagIcon,
  InfoIcon,
  ListIcon,
  MinusCircleIcon,
  PlusCircleIcon,
  TrayIcon,
} from '../ui/icons'
import { Screen } from '../ui/Screen'
import { SearchField } from '../ui/SearchField'
import { Toolbar } from '../ui/Toolbar'

const SMART_ICONS: Record<SmartListId, ReactNode> = {
  today: <CalendarIcon />,
  scheduled: <ClockIcon />,
  all: <TrayIcon />,
  flagged: <FlagIcon />,
}

type Sheet = { kind: 'task'; task?: Task } | { kind: 'list'; list?: TodoList } | null

interface Props {
  onOpenList: (id: string) => void
  onOpenSmart: (id: SmartListId) => void
}

export function HomeScreen({ onOpenList, onOpenSmart }: Props) {
  const { state, actions } = useTodos()
  const now = useNow()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(false)
  const [sheet, setSheet] = useState<Sheet>(null)

  const smart = smartCounts(state, now)
  const counts = listCounts(state)
  const searching = query.trim().length > 0

  const confirmDelete = (list: TodoList) => {
    const n = state.tasks.filter((t) => t.listId === list.id).length
    const ok =
      n === 0 ||
      window.confirm(`Delete “${list.name}”? This will also delete ${n} task${n === 1 ? '' : 's'} in this list.`)
    if (ok) actions.deleteList(list.id)
  }

  return (
    <Screen
      title="Lists"
      right={
        !searching && (
          <button type="button" className="nav-btn nav-btn-strong" onClick={() => setEditing((e) => !e)}>
            {editing ? 'Done' : 'Edit'}
          </button>
        )
      }
      toolbar={
        <Toolbar>
          <button type="button" className="toolbar-btn toolbar-btn-strong" onClick={() => setSheet({ kind: 'task' })}>
            <PlusCircleIcon /> New Task
          </button>
          <button type="button" className="toolbar-btn" onClick={() => setSheet({ kind: 'list' })}>
            Add List
          </button>
        </Toolbar>
      }
    >
      <SearchField value={query} onChange={setQuery} />

      {searching ? (
        <SearchResults query={query} now={now} onEdit={(task) => setSheet({ kind: 'task', task })} />
      ) : (
        <>
          <div className="tile-grid">
            {SMART_LIST_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className="glass tile"
                aria-label={`${SMART_LISTS[id].title}, ${smart[id]} ${smart[id] === 1 ? 'task' : 'tasks'}`}
                onClick={() => onOpenSmart(id)}
              >
                <span className="tile-top">
                  <span className="dot" style={{ background: SMART_LISTS[id].color }}>
                    {SMART_ICONS[id]}
                  </span>
                  <span className="tile-count">{smart[id]}</span>
                </span>
                <span className="tile-label">{SMART_LISTS[id].title}</span>
              </button>
            ))}
          </div>

          <h2 className="section-title">My Lists</h2>
          <GlassCard className="glass-list">
            <ul className="rows">
              {state.lists.map((list) => (
                <li key={list.id} className="list-row-item">
                  {editing && (
                    <button
                      type="button"
                      className="row-delete"
                      aria-label={`Delete list ${list.name}`}
                      title={state.lists.length <= 1 ? 'You need at least one list' : undefined}
                      disabled={state.lists.length <= 1}
                      onClick={() => confirmDelete(list)}
                    >
                      <MinusCircleIcon />
                    </button>
                  )}
                  <button
                    type="button"
                    className="list-row"
                    aria-label={editing ? `Edit list ${list.name}` : `${list.name}, ${counts[list.id] ?? 0} open`}
                    onClick={() => (editing ? setSheet({ kind: 'list', list }) : onOpenList(list.id))}
                  >
                    <span className="dot dot-sm" style={{ background: LIST_COLORS[list.color] }}>
                      <ListIcon />
                    </span>
                    <span className="list-name">{list.name}</span>
                    <span className="list-count">{counts[list.id] ?? 0}</span>
                    {editing ? <InfoIcon className="info" /> : <ChevronRightIcon className="chev" />}
                  </button>
                </li>
              ))}
            </ul>
          </GlassCard>
        </>
      )}

      {sheet?.kind === 'task' && <TaskSheet task={sheet.task} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'list' && <ListSheet list={sheet.list} onClose={() => setSheet(null)} />}
    </Screen>
  )
}
