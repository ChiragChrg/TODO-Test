const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar date as YYYY-MM-DD. */
export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key)
  return dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days))
}

/** The next full hour as HH:mm, used when a time is first switched on. */
export function nextHour(now: Date): string {
  return `${pad((now.getHours() + 1) % 24)}:00`
}

export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/** "Today", "Tomorrow", "Yesterday" or a short date, plus the time when there is one. */
export function formatDue(due: string, time: string | undefined, now: Date): string {
  const today = dateKey(now)
  let label: string
  if (due === today) label = 'Today'
  else if (due === addDays(today, 1)) label = 'Tomorrow'
  else if (due === addDays(today, -1)) label = 'Yesterday'
  else {
    const d = parseDateKey(due)
    label = d.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
    })
  }
  return time ? `${label}, ${formatTime(time)}` : label
}
