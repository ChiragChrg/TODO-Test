import { describe, expect, it } from 'vitest'
import { formatDue } from '../lib/dates'
import { state, task } from '../test/fixtures'
import { isOverdue, listCounts, listTasks, searchTasks, smartCounts, smartTasks, sortTasks } from './selectors'

describe('sortTasks', () => {
  it('puts open tasks first, then by due date and time, undated last, then order', () => {
    const sorted = sortTasks([
      task({ id: 'done', completed: true, due: '2026-01-01' }),
      task({ id: 'undated-2', order: 2 }),
      task({ id: 'undated-1', order: 1 }),
      task({ id: 'dec-5', due: '2026-12-05' }),
      task({ id: 'dec-4-late', due: '2026-12-04', time: '18:00' }),
      task({ id: 'dec-4-early', due: '2026-12-04', time: '08:00' }),
      task({ id: 'dec-4-no-time', due: '2026-12-04' }),
    ])
    expect(sorted.map((t) => t.id)).toEqual([
      'dec-4-early',
      'dec-4-late',
      'dec-4-no-time',
      'dec-5',
      'undated-1',
      'undated-2',
      'done',
    ])
  })
})

describe('smart lists', () => {
  const s = state([
    task({ id: 'due-today', due: '2026-12-02' }),
    task({ id: 'overdue', due: '2026-11-30' }),
    task({ id: 'future', due: '2026-12-10', flagged: true }),
    task({ id: 'undated', listId: 'l2' }),
    task({ id: 'done-today', due: '2026-12-02', completed: true }),
  ])
  const noon = new Date(2026, 11, 2, 12, 0)

  it('computes Today, Scheduled, All and Flagged from open tasks', () => {
    expect(smartTasks(s, 'today', noon).map((t) => t.id)).toEqual(['overdue', 'due-today'])
    expect(smartTasks(s, 'scheduled', noon).map((t) => t.id)).toEqual(['overdue', 'due-today', 'future'])
    expect(smartTasks(s, 'all', noon)).toHaveLength(4)
    expect(smartTasks(s, 'flagged', noon).map((t) => t.id)).toEqual(['future'])
    expect(smartCounts(s, noon)).toEqual({ today: 2, scheduled: 3, all: 4, flagged: 1 })
  })

  it('includes completed tasks only when asked', () => {
    expect(smartTasks(s, 'today', noon, true).map((t) => t.id)).toContain('done-today')
  })

  it('keeps a task in Today across midnight and marks it overdue', () => {
    const t = task({ due: '2026-12-02' })
    const before = new Date(2026, 11, 2, 23, 59)
    const after = new Date(2026, 11, 3, 0, 1)
    expect(smartTasks(state([t]), 'today', before)).toHaveLength(1)
    expect(isOverdue(t, '2026-12-02')).toBe(false)
    expect(smartTasks(state([t]), 'today', after)).toHaveLength(1)
    expect(isOverdue(t, '2026-12-03')).toBe(true)
    expect(formatDue('2026-12-02', undefined, before)).toBe('Today')
    expect(formatDue('2026-12-02', undefined, after)).toBe('Yesterday')
    expect(formatDue('2026-12-03', undefined, before)).toBe('Tomorrow')
  })

  it('does not treat a task due tomorrow as Today', () => {
    expect(smartTasks(state([task({ due: '2026-12-03' })]), 'today', new Date(2026, 11, 2, 23, 59))).toHaveLength(0)
  })
})

describe('list helpers', () => {
  it('lists a list’s tasks and counts open ones', () => {
    const s = state([
      task({ id: 'a' }),
      task({ id: 'b', completed: true }),
      task({ id: 'c', listId: 'l2' }),
    ])
    expect(listTasks(s, 'l1').map((t) => t.id)).toEqual(['a'])
    expect(listTasks(s, 'l1', true).map((t) => t.id)).toEqual(['a', 'b'])
    expect(listCounts(s)).toEqual({ l1: 1, l2: 1 })
  })
})

describe('searchTasks', () => {
  it('matches title and notes case-insensitively, grouped by list', () => {
    const s = state([
      task({ id: 'a', title: 'Buy milk' }),
      task({ id: 'b', title: 'Call', notes: 'about MILK delivery' }),
      task({ id: 'c', title: 'Milk report', listId: 'l2' }),
      task({ id: 'd', title: 'Other' }),
    ])
    const groups = searchTasks(s, '  milk ')
    expect(groups.map((g) => [g.list.id, g.tasks.map((t) => t.id)])).toEqual([
      ['l1', ['a', 'b']],
      ['l2', ['c']],
    ])
    expect(searchTasks(s, '   ')).toEqual([])
  })
})
