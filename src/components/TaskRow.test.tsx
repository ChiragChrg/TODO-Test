import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Task } from '../store/types'
import { TodoProvider, useTodos } from '../store/useTodos'
import { state, task } from '../test/fixtures'
import { memoryStorage } from '../test/memoryStorage'
import { TaskRow } from './TaskRow'

const NOW = new Date(2026, 11, 2, 9, 0)

function renderRow(initial: Task, opts: { completeDelay?: number; onEdit?: (t: Task) => void } = {}) {
  function Harness() {
    const { state: s } = useTodos()
    const current = s.tasks.find((t) => t.id === initial.id)
    if (!current) return <p>deleted</p>
    return (
      <>
        <output data-testid="completed">{String(current.completed)}</output>
        <ul>
          <TaskRow
            task={current}
            list={s.lists[0]}
            now={NOW}
            onEdit={opts.onEdit ?? (() => {})}
            completeDelay={opts.completeDelay ?? 0}
          />
        </ul>
      </>
    )
  }
  return render(
    <TodoProvider storage={memoryStorage()} initialState={state([initial])}>
      <Harness />
    </TodoProvider>,
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('TaskRow', () => {
  it('completes and un-completes a task when the circle is tapped', async () => {
    const user = userEvent.setup()
    renderRow(task({ title: 'Buy milk' }))
    const box = screen.getByRole('checkbox', { name: 'Buy milk' })
    expect(box).toHaveAttribute('aria-checked', 'false')

    await user.click(box)
    expect(screen.getByTestId('completed')).toHaveTextContent('true')
    expect(screen.getByRole('checkbox', { name: 'Buy milk' })).toHaveAttribute('aria-checked', 'true')

    await user.click(screen.getByRole('checkbox', { name: 'Buy milk' }))
    expect(screen.getByTestId('completed')).toHaveTextContent('false')
  })

  it('shows the tick at once but completes after the delay; a second tap undoes it', () => {
    vi.useFakeTimers()
    renderRow(task({ title: 'Walk dog' }), { completeDelay: 500 })
    const box = screen.getByRole('checkbox', { name: 'Walk dog' })

    fireEvent.click(box)
    expect(box).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByTestId('completed')).toHaveTextContent('false')
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(screen.getByTestId('completed')).toHaveTextContent('true')

    fireEvent.click(box) // un-complete (immediate)
    fireEvent.click(box) // start pending again
    fireEvent.click(box) // undo before the delay ends
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByTestId('completed')).toHaveTextContent('false')
    expect(box).toHaveAttribute('aria-checked', 'false')
  })

  it('opens the editor when the row is tapped', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    renderRow(task({ id: 'x', title: 'Pay bill' }), { onEdit })
    await user.click(screen.getByText('Pay bill'))
    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: 'x' }))
  })

  it('shows due date, overdue state, priority and flag', () => {
    renderRow(task({ title: 'Report', due: '2026-12-01', priority: 'high', flagged: true }))
    expect(screen.getByText('Yesterday')).toHaveClass('is-overdue')
    expect(screen.getByText('!!!', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('Flagged')).toBeInTheDocument()
  })
})
