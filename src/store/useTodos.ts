import { createContext, createElement, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { newId } from '../lib/id'
import { reducer, type TaskPatch } from './reducer'
import { getStorage, loadState, saveState } from './storage'
import type { ListColor, State, Task } from './types'

export type NewTask = Pick<Task, 'listId' | 'title'> &
  Partial<Pick<Task, 'notes' | 'due' | 'time' | 'priority' | 'flagged'>>

export interface TodoActions {
  /** Returns the new list's id, or null when the name is blank. */
  addList(name: string, color: ListColor): string | null
  renameList(id: string, name: string, color?: ListColor): void
  deleteList(id: string): void
  /** Returns the new task's id, or null when the title is blank. */
  addTask(input: NewTask): string | null
  updateTask(id: string, patch: TaskPatch): void
  toggleTask(id: string): void
  deleteTask(id: string): void
  reorderTasks(listId: string, ids: string[]): void
  clearCompleted(listId?: string): void
}

interface TodoContextValue {
  state: State
  actions: TodoActions
}

const TodoContext = createContext<TodoContextValue | null>(null)

interface ProviderProps {
  children?: ReactNode
  /** Defaults to window.localStorage. */
  storage?: Storage
  /** Skips loading from storage (tests). */
  initialState?: State
  saveDelay?: number
}

export function TodoProvider({ children, storage, initialState, saveDelay = 200 }: ProviderProps) {
  const store = storage ?? getStorage()
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState ?? loadState(store))
  const latest = useRef(state)

  // Debounced save after each change.
  useEffect(() => {
    latest.current = state
    const timer = window.setTimeout(() => saveState(state, store), saveDelay)
    return () => window.clearTimeout(timer)
  }, [state, store, saveDelay])

  // Save immediately when the page is hidden or closed, and on unmount.
  useEffect(() => {
    const flush = () => saveState(latest.current, store)
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
      flush()
    }
  }, [store])

  const actions = useMemo<TodoActions>(
    () => ({
      addList(name, color) {
        if (!name.trim()) return null
        const id = newId()
        dispatch({ type: 'addList', list: { id, name, color, createdAt: Date.now() } })
        return id
      },
      renameList: (id, name, color) => dispatch({ type: 'renameList', id, name, color }),
      deleteList: (id) => dispatch({ type: 'deleteList', id }),
      addTask(input) {
        if (!input.title.trim()) return null
        const id = newId()
        dispatch({
          type: 'addTask',
          task: {
            id,
            listId: input.listId,
            title: input.title,
            notes: input.notes,
            due: input.due,
            time: input.due ? input.time : undefined,
            priority: input.priority ?? 'none',
            flagged: input.flagged ?? false,
            completed: false,
            createdAt: Date.now(),
            order: 0,
          },
        })
        return id
      },
      updateTask: (id, patch) => dispatch({ type: 'updateTask', id, patch }),
      toggleTask: (id) => dispatch({ type: 'toggleTask', id, now: Date.now() }),
      deleteTask: (id) => dispatch({ type: 'deleteTask', id }),
      reorderTasks: (listId, ids) => dispatch({ type: 'reorderTasks', listId, ids }),
      clearCompleted: (listId) => dispatch({ type: 'clearCompleted', listId }),
    }),
    [],
  )

  const value = useMemo(() => ({ state, actions }), [state, actions])
  return createElement(TodoContext.Provider, { value }, children)
}

export function useTodos(): TodoContextValue {
  const ctx = useContext(TodoContext)
  if (!ctx) throw new Error('useTodos must be used inside <TodoProvider>')
  return ctx
}
