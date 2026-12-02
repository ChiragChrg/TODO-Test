import type { ListColor, State, Task, TodoList } from './types'

export type TaskPatch = Partial<Omit<Task, 'id' | 'createdAt'>>

export type Action =
  | { type: 'addList'; list: TodoList }
  | { type: 'renameList'; id: string; name: string; color?: ListColor }
  | { type: 'deleteList'; id: string }
  | { type: 'addTask'; task: Task }
  | { type: 'updateTask'; id: string; patch: TaskPatch }
  | { type: 'toggleTask'; id: string; now: number }
  | { type: 'deleteTask'; id: string }
  | { type: 'reorderTasks'; listId: string; ids: string[] }
  | { type: 'clearCompleted'; listId?: string }

function hasList(state: State, listId: string): boolean {
  return state.lists.some((l) => l.id === listId)
}

/** The order value that puts a task at the end of a list. */
function nextOrder(state: State, listId: string): number {
  return state.tasks.reduce((max, t) => (t.listId === listId ? Math.max(max, t.order + 1) : max), 0)
}

/** Pure state transitions. Ids and timestamps come in with the action. */
export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'addList': {
      const name = action.list.name.trim()
      if (!name || hasList(state, action.list.id)) return state
      return { ...state, lists: [...state.lists, { ...action.list, name }] }
    }
    case 'renameList': {
      const name = action.name.trim()
      if (!name) return state
      return {
        ...state,
        lists: state.lists.map((l) => (l.id === action.id ? { ...l, name, color: action.color ?? l.color } : l)),
      }
    }
    case 'deleteList': {
      // Always keep at least one list so new tasks have somewhere to go.
      if (state.lists.length <= 1 || !hasList(state, action.id)) return state
      return {
        ...state,
        lists: state.lists.filter((l) => l.id !== action.id),
        tasks: state.tasks.filter((t) => t.listId !== action.id),
      }
    }
    case 'addTask': {
      const title = action.task.title.trim()
      if (!title || !hasList(state, action.task.listId)) return state
      const task: Task = { ...action.task, title, order: nextOrder(state, action.task.listId) }
      return { ...state, tasks: [...state.tasks, task] }
    }
    case 'updateTask': {
      const patch: TaskPatch = { ...action.patch }
      if (patch.title !== undefined) {
        patch.title = patch.title.trim()
        if (!patch.title) delete patch.title
      }
      if (patch.listId !== undefined && !hasList(state, patch.listId)) delete patch.listId
      return {
        ...state,
        tasks: state.tasks.map((t) => {
          if (t.id !== action.id) return t
          const next: Task = { ...t, ...patch }
          if (patch.listId && patch.listId !== t.listId) next.order = nextOrder(state, patch.listId)
          return next
        }),
      }
    }
    case 'toggleTask':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.id
            ? { ...t, completed: !t.completed, completedAt: t.completed ? undefined : action.now }
            : t,
        ),
      }
    case 'deleteTask':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) }
    case 'reorderTasks': {
      const position = new Map(action.ids.map((id, i) => [id, i]))
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.listId === action.listId && position.has(t.id) ? { ...t, order: position.get(t.id)! } : t,
        ),
      }
    }
    case 'clearCompleted':
      return {
        ...state,
        tasks: state.tasks.filter((t) => !(t.completed && (!action.listId || t.listId === action.listId))),
      }
    default:
      return state
  }
}
