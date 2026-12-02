import { describe, expect, it } from 'vitest'
import { memoryStorage } from '../test/memoryStorage'
import { state, task } from '../test/fixtures'
import { BACKUP_KEY, STORAGE_KEY, loadState, saveState } from './storage'

describe('storage', () => {
  it('starts with a Personal list when nothing is saved', () => {
    const s = loadState(memoryStorage())
    expect(s.version).toBe(1)
    expect(s.lists.map((l) => l.name)).toEqual(['Personal'])
    expect(s.tasks).toEqual([])
  })

  it('round-trips saved state', () => {
    const store = memoryStorage()
    const saved = state([task({ id: 'a', notes: 'n', due: '2026-12-04', time: '09:30', flagged: true })])
    expect(saveState(saved, store)).toBe(true)
    expect(loadState(store)).toEqual(saved)
  })

  it('falls back to defaults on corrupt JSON and keeps a backup', () => {
    const store = memoryStorage({ [STORAGE_KEY]: '{not json' })
    expect(loadState(store).lists.map((l) => l.name)).toEqual(['Personal'])
    expect(store.getItem(BACKUP_KEY)).toBe('{not json')
  })

  it('falls back to defaults on the wrong shape or version', () => {
    expect(loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 2, lists: [], tasks: [] }) })).lists)
      .toHaveLength(1)
    expect(loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify([1, 2, 3]) })).lists).toHaveLength(1)
  })

  it('drops malformed tasks and tasks whose list is missing', () => {
    const raw = {
      ...state([task({ id: 'ok' }), task({ id: 'orphan', listId: 'gone' })]),
      tasks: [
        task({ id: 'ok' }),
        task({ id: 'orphan', listId: 'gone' }),
        { ...task({ id: 'bad-priority' }), priority: 'urgent' },
        { ...task({ id: 'bad-date' }), due: '4/12/2026' },
        { id: 'missing-fields' },
      ],
    }
    const s = loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify(raw) }))
    expect(s.tasks.map((t) => t.id)).toEqual(['ok'])
    expect(s.lists).toHaveLength(2)
  })

  it('survives storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('full')
      },
    } as unknown as Storage
    expect(loadState(broken).lists).toHaveLength(1)
    expect(saveState(state(), broken)).toBe(false)
  })
})
