import type { State, Task, TodoList } from '../store/types'

export function list(overrides: Partial<TodoList> = {}): TodoList {
  return { id: 'l1', name: 'Personal', color: 'green', createdAt: 0, ...overrides }
}

export function task(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    listId: 'l1',
    title: 'Task',
    priority: 'none',
    flagged: false,
    completed: false,
    createdAt: 0,
    order: 0,
    ...overrides,
  }
}

export function state(tasks: Task[] = [], lists: TodoList[] = [list(), list({ id: 'l2', name: 'Work', color: 'blue' })]): State {
  return { version: 1, lists, tasks }
}
