/** A unique id. crypto.randomUUID is missing on plain-http pages (e.g. testing on a phone over the LAN). */
export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
