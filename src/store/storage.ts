import { newId } from '../lib/id'
import { LIST_COLORS, PRIORITIES, type State, type Task, type TodoList } from './types'

export const STORAGE_KEY = 'todo.v1'
/** Where unreadable saved data is copied before it is replaced, so it is not lost silently. */
export const BACKUP_KEY = 'todo.v1.backup'

export function defaultState(now = Date.now()): State {
  return { version: 1, lists: [{ id: newId(), name: 'Personal', color: 'green', createdAt: now }], tasks: [] }
}

export function getStorage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const optional = (v: unknown, check: (x: unknown) => boolean) => v === undefined || check(v)
const isString = (v: unknown) => typeof v === 'string'
const isNumber = (v: unknown) => typeof v === 'number' && Number.isFinite(v)

function isList(v: unknown): v is TodoList {
  return (
    isObject(v) &&
    isString(v.id) &&
    isString(v.name) &&
    typeof v.color === 'string' &&
    v.color in LIST_COLORS &&
    isNumber(v.createdAt)
  )
}

function isTask(v: unknown): v is Task {
  return (
    isObject(v) &&
    isString(v.id) &&
    isString(v.listId) &&
    isString(v.title) &&
    optional(v.notes, isString) &&
    optional(v.due, (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)) &&
    optional(v.time, (x) => typeof x === 'string' && /^\d{2}:\d{2}$/.test(x)) &&
    PRIORITIES.includes(v.priority as Task['priority']) &&
    typeof v.flagged === 'boolean' &&
    typeof v.completed === 'boolean' &&
    optional(v.completedAt, isNumber) &&
    isNumber(v.createdAt) &&
    isNumber(v.order)
  )
}

/** Validates saved data. Drops malformed items and tasks whose list is gone; null if unusable. */
export function parseState(data: unknown): State | null {
  if (!isObject(data) || data.version !== 1 || !Array.isArray(data.lists) || !Array.isArray(data.tasks)) {
    return null
  }
  const lists = data.lists.filter(isList)
  if (lists.length === 0) return null
  const listIds = new Set(lists.map((l) => l.id))
  const tasks = data.tasks.filter(isTask).filter((t) => listIds.has(t.listId))
  return { version: 1, lists, tasks }
}

export function loadState(storage: Storage | undefined = getStorage()): State {
  if (!storage) return defaultState()
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return defaultState()
  }
  if (!raw) return defaultState()
  let parsed: State | null = null
  try {
    parsed = parseState(JSON.parse(raw))
  } catch {
    parsed = null
  }
  if (parsed) return parsed
  try {
    storage.setItem(BACKUP_KEY, raw)
  } catch {
    // Storage full or blocked: nothing more we can do.
  }
  return defaultState()
}

export function saveState(state: State, storage: Storage | undefined = getStorage()): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
