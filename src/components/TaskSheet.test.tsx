import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { State, Task } from '../store/types'
import { TodoProvider, useTodos } from '../store/useTodos'
import { state, task } from '../test/fixtures'
import { memoryStorage } from '../test/memoryStorage'
import { TaskSheet } from './TaskSheet'

let latest: State
function Probe() {
  latest = useTodos().state
  return null
}

function renderSheet(initial: State, props: { task?: Task } = {}) {
  const onClose = vi.fn()
  render(
    <TodoProvider storage={memoryStorage()} initialState={initial}>
      <Probe />
      <TaskSheet task={props.task} defaults={{ listId: 'l2' }} onClose={onClose} />
    </TodoProvider>,
  )
  return { onClose }
}

describe('TaskSheet', () => {
  it('keeps Add disabled until a title is typed, then adds the task', async () => {
    const user = userEvent.setup()
    const { onClose } = renderSheet(state())
    const add = screen.getByRole('button', { name: 'Add' })
    expect(add).toBeDisabled()

    await user.type(screen.getByRole('textbox', { name: 'Title' }), '   ')
    expect(add).toBeDisabled()

    await user.type(screen.getByRole('textbox', { name: 'Title' }), 'Buy gift')
    await user.click(screen.getByRole('switch', { name: 'Flag' }))
    await user.click(screen.getByRole('radio', { name: 'High priority' }))
    expect(add).toBeEnabled()
    await user.click(add)

    expect(latest.tasks).toHaveLength(1)
    expect(latest.tasks[0]).toMatchObject({ title: 'Buy gift', listId: 'l2', flagged: true, priority: 'high' })
    expect(onClose).toHaveBeenCalled()
  })

  it('submits with Enter from the title field', async () => {
    const user = userEvent.setup()
    renderSheet(state())
    await user.type(screen.getByRole('textbox', { name: 'Title' }), 'Quick one{Enter}')
    expect(latest.tasks.map((t) => t.title)).toEqual(['Quick one'])
  })

  it('edits an existing task and can delete it', async () => {
    const user = userEvent.setup()
    const existing = task({ id: 'a', title: 'Old', notes: 'keep me' })
    renderSheet(state([existing]), { task: existing })

    const title = screen.getByRole('textbox', { name: 'Title' })
    expect(title).toHaveValue('Old')
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveValue('keep me')
    await user.clear(title)
    await user.type(title, 'New')
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(latest.tasks[0]).toMatchObject({ id: 'a', title: 'New', listId: 'l1' })
  })

  it('deletes from the edit sheet', async () => {
    const user = userEvent.setup()
    const existing = task({ id: 'a', title: 'Gone soon' })
    renderSheet(state([existing]), { task: existing })
    await user.click(screen.getByRole('button', { name: 'Delete Task' }))
    expect(latest.tasks).toHaveLength(0)
  })

  it('turns on a date with the Date switch, which enables Time', async () => {
    const user = userEvent.setup()
    renderSheet(state())
    expect(screen.getByRole('switch', { name: 'Time' })).toBeDisabled()
    await user.click(screen.getByRole('switch', { name: /Date/ }))
    expect(screen.getByLabelText('Due date')).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Time' })).toBeEnabled()
  })
})
