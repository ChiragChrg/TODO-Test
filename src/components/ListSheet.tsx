import { useRef, useState, type FormEvent } from 'react'
import { cx } from '../lib/cx'
import { LIST_COLORS, LIST_COLOR_NAMES, type ListColor, type TodoList } from '../store/types'
import { useTodos } from '../store/useTodos'
import { GlassSheet } from '../ui/GlassSheet'
import { ListIcon } from '../ui/icons'

interface Props {
  /** The list to edit; omit to create a new one. */
  list?: TodoList
  onClose: () => void
}

export function ListSheet({ list, onClose }: Props) {
  const { actions } = useTodos()
  const [name, setName] = useState(list?.name ?? '')
  const [color, setColor] = useState<ListColor>(list?.color ?? 'blue')
  const nameRef = useRef<HTMLInputElement>(null)
  const canSave = name.trim().length > 0

  const save = (e?: FormEvent) => {
    e?.preventDefault()
    if (!canSave) return
    if (list) actions.renameList(list.id, name, color)
    else actions.addList(name, color)
    onClose()
  }

  return (
    <GlassSheet
      title={list ? 'List Info' : 'New List'}
      onClose={onClose}
      initialFocusRef={nameRef}
      leading={
        <button type="button" className="nav-btn" onClick={onClose}>
          Cancel
        </button>
      }
      trailing={
        <button type="button" className="nav-btn nav-btn-strong" disabled={!canSave} onClick={() => save()}>
          Done
        </button>
      }
    >
      <form className="form" onSubmit={save}>
        <div className="group list-preview">
          <span className="dot" style={{ background: LIST_COLORS[color] }}>
            <ListIcon />
          </span>
          <input
            ref={nameRef}
            className="form-input list-name-input"
            placeholder="List Name"
            aria-label="List name"
            enterKeyHint="done"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="group color-grid" role="radiogroup" aria-label="List colour">
          {LIST_COLOR_NAMES.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={c}
              className={cx('color-swatch', color === c && 'is-active')}
              style={{ background: LIST_COLORS[c] }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </GlassSheet>
  )
}
