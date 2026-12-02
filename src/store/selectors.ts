import { dateKey } from '../lib/dates'
import { SMART_LIST_IDS, type SmartListId, type State, type Task, type TodoList } from './types'

export const SMART_LISTS: Record<SmartListId, { title: string; color: string }> = {
  today: { title: 'Today', color: '#007aff' },
  scheduled: { title: 'Scheduled', color: '#ff3b30' },
  all: { title: 'All', color: '#636366' },
  flagged: { title: 'Flagged', color: '#ff9500' },
}

export function isSmartListId(value: unknown): value is SmartListId {
  return SMART_LIST_IDS.includes(value as SmartListId)
}

export function isOverdue(task: Task, today: string): boolean {
  return !task.completed && !!task.due && task.due < today
}

/** Whether a task belongs to a smart list, ignoring completion. */
export function matchesSmart(task: Task, id: SmartListId, today: string): boolean {
  switch (id) {
    case 'today':
      return !!task.due && task.due <= today
    case 'scheduled':
      return !!task.due
    case 'all':
      return true
    case 'flagged':
      return task.flagged
  }
}

/** Open tasks first, then by due date and time (undated last), then manual order. */
export function compareTasks(a: Task, b: Task): number {
  if (a.completed !== b.completed) return a.completed ? 1 : -1
  const ad = a.due ? `${a.due}T${a.time ?? '99:99'}` : '￿'
  const bd = b.due ? `${b.due}T${b.time ?? '99:99'}` : '￿'
  if (ad !== bd) return ad < bd ? -1 : 1
  if (a.order !== b.order) return a.order - b.order
  return a.createdAt - b.createdAt
}

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(compareTasks)
}

export function listTasks(state: State, listId: string, showCompleted = false): Task[] {
  return sortTasks(state.tasks.filter((t) => t.listId === listId && (showCompleted || !t.completed)))
}

export function smartTasks(state: State, id: SmartListId, now: Date, showCompleted = false): Task[] {
  const today = dateKey(now)
  return sortTasks(state.tasks.filter((t) => (showCompleted || !t.completed) && matchesSmart(t, id, today)))
}

/** Open-task counts for each smart list. */
export function smartCounts(state: State, now: Date): Record<SmartListId, number> {
  const today = dateKey(now)
  const counts: Record<SmartListId, number> = { today: 0, scheduled: 0, all: 0, flagged: 0 }
  for (const t of state.tasks) {
    if (t.completed) continue
    for (const id of SMART_LIST_IDS) if (matchesSmart(t, id, today)) counts[id] += 1
  }
  return counts
}

/** Open-task counts per list id. */
export function listCounts(state: State): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const t of state.tasks) if (!t.completed) counts[t.listId] = (counts[t.listId] ?? 0) + 1
  return counts
}

/** Tasks whose title or notes contain the query, grouped by list in list order. */
export function searchTasks(state: State, query: string): { list: TodoList; tasks: Task[] }[] {
  const q = query.trim().toLocaleLowerCase()
  if (!q) return []
  const hit = (t: Task) =>
    t.title.toLocaleLowerCase().includes(q) || (t.notes ?? '').toLocaleLowerCase().includes(q)
  return state.lists
    .map((list) => ({ list, tasks: sortTasks(state.tasks.filter((t) => t.listId === list.id && hit(t))) }))
    .filter((group) => group.tasks.length > 0)
}
