/**
 * CSV utilities for exporting/importing attendance for a specific class and date.
 * Implements minimal CSV escaping and parsing.
 * UI terminology: uses "Worker" for the first column header. Import accepts both "Student" and "Worker".
 */

// Define ClassGroup here if not exported from '../types/attendance'
export type ClassGroup = {
  id: string
  students: { id: string; name: string }[]
}

// Define AttendanceStatus here if not exported from '../types/attendance'
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
// Import AttendanceEntry from the correct module or define it here if missing
// Example definition (replace with actual structure if different):
export type AttendanceEntry = {
  status: AttendanceStatus
  checkIn?: string
  checkOut?: string
  note?: string
}

/**
 * Escape a single value for CSV cell usage.
 */
function esc(v: string | undefined | null): string {
  const s = (v ?? '').toString()
  if (/[",\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"'
  }
  return s
}

/**
 * Parse a CSV string into an array of string arrays.
 * Handles quoted fields with escaped quotes.
 */
function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let i = 0
  let field = ''
  let row: string[] = []
  let inQuotes = false

  while (i < text.length) {
    const ch = text[i]

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        } else {
          inQuotes = false
          i++
          continue
        }
      } else {
        field += ch
        i++
        continue
      }
    } else {
      if (ch === '"') {
        inQuotes = true
        i++
        continue
      }
      if (ch === ',') {
        row.push(field)
        field = ''
        i++
        continue
      }
      if (ch === '\n') {
        row.push(field)
        rows.push(row)
        row = []
        field = ''
        i++
        continue
      }
      if (ch === '\r') {
        i++
        continue
      }
      field += ch
      i++
    }
  }
  // push last field/row
  row.push(field)
  rows.push(row)
  return rows
}

/**
 * Export CSV for selected class and date.
 * Columns: Worker, Status, CheckIn, CheckOut, Note
 */

// Define AttendanceData if not imported from elsewhere
export type AttendanceData = {
  [groupId: string]: {
    [dateISO: string]: {
      [studentId: string]: AttendanceEntry
    }
  }
}

export function exportAttendanceCSV(
  group: ClassGroup,
  dateISO: string,
  attendance: AttendanceData
): string {
  const header = ['Worker', 'Status', 'CheckIn', 'CheckOut', 'Note']
  const lines = [header.map(esc).join(',')]

  const byDate = attendance[group.id]?.[dateISO] ?? {}
  for (const s of group.students) {
    const entry = byDate[s.id] as AttendanceEntry | undefined
    const row = [
      esc(s.name),
      esc(entry?.status ?? ''),
      esc(entry?.checkIn ?? ''),
      esc(entry?.checkOut ?? ''),
      esc(entry?.note ?? ''),
    ].join(',')
    lines.push(row)
  }
  return lines.join('\n')
}

/**
 * Import CSV for a class by worker name. Unknown workers are ignored.
 * Returns a mapping of worker name -> AttendanceEntry.
 * Accepts header "Student" (legacy) or "Worker".
 */
export function importAttendanceCSV(
  csvText: string
): Record<string, AttendanceEntry> {
  const rows = parseCSV(csvText).filter((r) => r.length && r.some((c) => c.trim() !== ''))
  if (rows.length === 0) return {}

  // detect header
  const [maybeHeader, ...rest] = rows
  let dataRows = rest
  const h0 = maybeHeader[0]?.toLowerCase?.() ?? ''
  const looksHeader = h0.includes('student') || h0.includes('worker')
  if (!looksHeader) dataRows = rows

  const out: Record<string, AttendanceEntry> = {}

  const normalizeStatus = (s: string): AttendanceStatus | undefined => {
    const k = s.trim().toLowerCase()
    if (k === 'present' || k === 'p') return 'present'
    if (k === 'absent' || k === 'a') return 'absent'
    if (k === 'late' || k === 'l') return 'late'
    if (k === 'excused' || k === 'e') return 'excused'
    return undefined
  }

  for (const r of dataRows) {
    const [name, status, checkIn, checkOut, note] = [
      r[0] ?? '',
      r[1] ?? '',
      r[2] ?? '',
      r[3] ?? '',
      r[4] ?? '',
    ]
    const st = normalizeStatus(status)
    if (!name.trim()) continue
    const entry: AttendanceEntry = {
      status: st ?? 'absent',
      checkIn: checkIn || undefined,
      checkOut: checkOut || undefined,
      note: note || undefined,
    }
    out[name.trim()] = entry
  }

  return out
}
