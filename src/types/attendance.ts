/**
 * Pharmacy Workers Attendance - Domain Types and Utilities.
 * Defines Worker/Team types, session structures, and time utilities.
 */

export type WorkerRole = 'DR' | 'Assistant' | 'Delivery'

/**
 * A worker in the pharmacy staff.
 * - emp_number: employee number used for self check-in/out.
 */
export interface Worker {
  id: string
  name: string
  emp_number: string
  role: WorkerRole
}

/**
 * A team/branch that contains workers.
 */
export interface Team {
  id: string
  name: string
  workers: Worker[]
}

/**
 * A single attendance session (supports multi sessions per day).
 * - id?: optional database id (for DB rows)
 * - in: ISO datetime when worker checked in.
 * - out?: ISO datetime when worker checked out (optional until they checkout).
 */
export interface Session {
  id?: string
  in: string
  out?: string
}

/**
 * Nested sessions storage:
 * teamId -> dateISO (yyyy-mm-dd) -> workerId -> Session[]
 */
export type SessionsData = Record<string, Record<string, Record<string, Session[]>>>

/**
 * Helper: Return today's date in yyyy-mm-dd.
 */
export function getTodayISO(): string {
  const d = new Date()
  return d.toISOString().slice(0, 10)
}

/**
 * Helper: Return current datetime as ISO string without milliseconds (UTC ISO).
 * Kept consistent for storage; UI will render local times.
 */
export function nowISO(): string {
  const d = new Date()
  // Strip milliseconds for cleaner diffs
  const iso = d.toISOString()
  return iso.replace(/\.\d{3}Z$/, 'Z')
}

/**
 * Helper: Extract yyyy-mm-dd (ISO date) from ISO datetime or date.
 */
export function toISODate(isoOrDate: string | Date): string {
  const iso = typeof isoOrDate === 'string' ? isoOrDate : isoOrDate.toISOString()
  return iso.slice(0, 10)
}

/**
 * Helper: Format ISO datetime to input[type="datetime-local"] value (local naive).
 * Note: For editing in admin panel.
 */
export function toLocalDatetimeValue(iso: string): string {
  const d = new Date(iso)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`
}

/**
 * Helper: Convert local datetime input value back to ISO.
 */
export function localValueToISO(value: string): string {
  // Treat as local time; convert to actual Date then ISO.
  const d = new Date(value)
  return d.toISOString()
}

/**
 * Compute minutes between two ISO datetimes.
 */
export function minutesBetween(aISO: string, bISO: string): number {
  const a = new Date(aISO).getTime()
  const b = new Date(bISO).getTime()
  if (isNaN(a) || isNaN(b)) return 0
  return Math.max(0, Math.round((b - a) / 60000))
}

/**
 * Sum minutes for a set of sessions (ignores open sessions).
 */
export function sumSessionMinutes(sessions: Session[]): number {
  return sessions.reduce((acc, s) => {
    if (s.in && s.out) acc += minutesBetween(s.in, s.out)
    return acc
  }, 0)
}

/**
 * Render minutes as HH:MM and decimal hours.
 */
export function formatMinutes(mins: number): { hhmm: string; hours: string } {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  const hours = (mins / 60).toFixed(2)
  return { hhmm: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, hours }
}
