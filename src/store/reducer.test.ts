import { describe, expect, it } from 'vitest'
import { list, state, task } from '../test/fixtures'
import { reducer } from './reducer'

describe('reducer: lists', () => {
  it('adds a list with a trimmed name and ignores blank names', () => {
    const s = reducer(state(), { type: 'addList', list: list({ id: 'l3', name: '  Groceries ' }) })
    expect(s.lists.map((l) => l.name)).toEqual(['Personal', 'Work', 'Groceries'])
    expect(reducer(s, { type: 'addList', list: list({ id: 'l4', name: '   ' }) })).toBe(s)
  })

  it('renames a list and changes its colour', () => {
    const s = reducer(state(), { type: 'renameList', id: 'l2', name: 'Office', color: 'red' })
    expect(s.lists[1]).toMatchObject({ name: 'Office', color: 'red' })
    expect(reducer(s, { type: 'renameList', id: 'l2', name: ' ' })).toBe(s)
  })

  it('deletes a list together with its tasks', () => {
    const s = reducer(state([task({ id: 'a', listId: 'l1' }), task({ id: 'b', listId: 'l2' })]), {
      type: 'deleteList',
      id: 'l2',
    })
    expect(s.lists.map((l) => l.id)).toEqual(['l1'])
    expect(s.tasks.map((t) => t.id)).toEqual(['a'])
  })

  it('refuses to delete the last list', () => {
    const s = state([], [list()])
    expect(reducer(s, { type: 'deleteList', id: 'l1' })).toBe(s)
  })
})

describe('reducer: tasks', () => {
  it('adds tasks at the end of their list', () => {
    let s = reducer(state(), { type: 'addTask', task: task({ id: 'a', title: ' First ' }) })
    s = reducer(s, { type: 'addTask', task: task({ id: 'b', title: 'Second' }) })
    s = reducer(s, { type: 'addTask', task: task({ id: 'c', title: 'Other', listId: 'l2' }) })
    expect(s.tasks.map((t) => [t.id, t.title, t.order])).toEqual([
      ['a', 'First', 0],
      ['b', 'Second', 1],
      ['c', 'Other', 0],
    ])
  })

  it('ignores tasks with a blank title or an unknown list', () => {
    const s = state()
    expect(reducer(s, { type: 'addTask', task: task({ title: '  ' }) })).toBe(s)
    expect(reducer(s, { type: 'addTask', task: task({ listId: 'nope' }) })).toBe(s)
  })

  it('updates fields and moves a task to the end of another list', () => {
    const s = reducer(state([task({ id: 'a' }), task({ id: 'b', listId: 'l2', order: 4 })]), {
      type: 'updateTask',
      id: 'a',
      patch: { title: 'Renamed', listId: 'l2', flagged: true, due: '2026-12-04' },
    })
    expect(s.tasks[0]).toMatchObject({ title: 'Renamed', listId: 'l2', flagged: true, due: '2026-12-04', order: 5 })
  })

  it('keeps the old title or list when the patch is invalid', () => {
    const s = reducer(state([task({ id: 'a', title: 'Keep' })]), {
      type: 'updateTask',
      id: 'a',
      patch: { title: '  ', listId: 'missing' },
    })
    expect(s.tasks[0]).toMatchObject({ title: 'Keep', listId: 'l1' })
  })

  it('clears a date when the patch sets it to undefined', () => {
    const s = reducer(state([task({ id: 'a', due: '2026-12-04', time: '09:00' })]), {
      type: 'updateTask',
      id: 'a',
      patch: { due: undefined, time: undefined },
    })
    expect(s.tasks[0].due).toBeUndefined()
    expect(s.tasks[0].time).toBeUndefined()
  })

  it('toggles completion and records when', () => {
    let s = reducer(state([task({ id: 'a' })]), { type: 'toggleTask', id: 'a', now: 123 })
    expect(s.tasks[0]).toMatchObject({ completed: true, completedAt: 123 })
    s = reducer(s, { type: 'toggleTask', id: 'a', now: 456 })
    expect(s.tasks[0].completed).toBe(false)
    expect(s.tasks[0].completedAt).toBeUndefined()
  })

  it('deletes a task', () => {
    const s = reducer(state([task({ id: 'a' }), task({ id: 'b' })]), { type: 'deleteTask', id: 'a' })
    expect(s.tasks.map((t) => t.id)).toEqual(['b'])
  })

  it('reorders tasks within a list', () => {
    const s = reducer(
      state([task({ id: 'a', order: 0 }), task({ id: 'b', order: 1 }), task({ id: 'x', listId: 'l2', order: 0 })]),
      { type: 'reorderTasks', listId: 'l1', ids: ['b', 'a'] },
    )
    expect(Object.fromEntries(s.tasks.map((t) => [t.id, t.order]))).toEqual({ a: 1, b: 0, x: 0 })
  })

  it('clears completed tasks of one list or of all lists', () => {
    const start = state([
      task({ id: 'a', completed: true }),
      task({ id: 'b' }),
      task({ id: 'c', listId: 'l2', completed: true }),
    ])
    expect(reducer(start, { type: 'clearCompleted', listId: 'l1' }).tasks.map((t) => t.id)).toEqual(['b', 'c'])
    expect(reducer(start, { type: 'clearCompleted' }).tasks.map((t) => t.id)).toEqual(['b'])
  })
})
