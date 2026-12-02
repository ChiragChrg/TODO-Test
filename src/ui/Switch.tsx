interface Props {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Id of the element that names the switch. */
  labelledBy: string
  disabled?: boolean
}

export function Switch({ checked, onChange, labelledBy, disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      disabled={disabled}
      className="switch"
      onClick={() => onChange(!checked)}
    />
  )
}
