/**
 * StudentTable: Editable table to mark attendance for each worker.
 * Includes status selection, check-in/out time helpers, and notes.
 * Note: Component/file names retain "Student" for backward compatibility.
 */

import React, { useMemo } from 'react'
import { Clock, StickyNote } from 'lucide-react'
import {
  AttendanceEntry,
  AttendanceStatus,
  STATUS_META,
  getNowTime,
} from '../../types/attendance'
import { useAttendanceStore } from '../../store/attendance'

/**
 * Simple pill button for status selection.
 */
function StatusPill({
  active,
  label,
  color,
  onClick,
}: {
  active: boolean
  label: string
  color: keyof typeof STATUS_META
  onClick: () => void
}) {
  const meta = STATUS_META[color]
  return (
    <button
      onClick={onClick}
      className={`rounded-md px-2 py-1 text-xs font-medium ring-1 transition ${
        active ? `${meta.bg} ${meta.text} ${meta.ring}` : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'
      }`}
    >
      {label}
    </button>
  )
}

/**
 * Row for each worker.
 */
function StudentRow({
  id,
  name,
  entry,
  onStatus,
  onPatch,
}: {
  id: string
  name: string
  entry: AttendanceEntry | undefined
  onStatus: (s: AttendanceStatus) => void
  onPatch: (p: Partial<AttendanceEntry>) => void
}) {
  const status = entry?.status ?? 'absent'
  return (
    <tr className="border-b last:border-b-0">
      <td className="whitespace-nowrap px-3 py-2 text-sm font-medium text-slate-900">
        {name}
      </td>

      <td className="px-3 py-2">
        <div className="flex flex-wrap gap-1.5">
          <StatusPill
            active={status === 'present'}
            label="Present"
            color="present"
            onClick={() => onStatus('present')}
          />
          <StatusPill
            active={status === 'absent'}
            label="Absent"
            color="absent"
            onClick={() => onStatus('absent')}
          />
          <StatusPill
            active={status === 'late'}
            label="Late"
            color="late"
            onClick={() => onStatus('late')}
          />
          <StatusPill
            active={status === 'excused'}
            label="Excused"
            color="excused"
            onClick={() => onStatus('excused')}
          />
        </div>
      </td>

      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <input
            type="time"
            value={entry?.checkIn ?? ''}
            onChange={(e) => onPatch({ checkIn: e.target.value })}
            className="w-24 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500"
          />
          <button
            className="rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
            onClick={() => onPatch({ checkIn: getNowTime(), status: status === 'absent' ? 'present' : status })}
            title="Set check-in to now"
          >
            Now
          </button>
        </div>
      </td>

      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <input
            type="time"
            value={entry?.checkOut ?? ''}
            onChange={(e) => onPatch({ checkOut: e.target.value })}
            className="w-24 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500"
          />
          <button
            className="rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
            onClick={() => onPatch({ checkOut: getNowTime() })}
            title="Set check-out to now"
          >
            Now
          </button>
        </div>
      </td>

      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <StickyNote className="h-4 w-4 text-slate-400" />
          <input
            value={entry?.note ?? ''}
            onChange={(e) => onPatch({ note: e.target.value })}
            placeholder="Note (optional)"
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </td>
    </tr>
  )
}

/**
 * Main StudentTable component. Filters by search, binds to store.
 * UI strings refer to "workers".
 */
export function StudentTable({ search }: { search: string }) {
  const selectedClass = useAttendanceStore((s) => s.selectedClass)
  const dateISO = useAttendanceStore((s) => s.selectedDateISO)
  const attendance = useAttendanceStore((s) => s.attendance)
  const setStatus = useAttendanceStore((s) => s.setStatus)
  const setEntryPatch = useAttendanceStore((s) => s.setEntryPatch)

  const filtered = useMemo(() => {
    if (!selectedClass) return []
    const q = search.trim().toLowerCase()
    return selectedClass.students.filter((s) => s.name.toLowerCase().includes(q))
  }, [search, selectedClass])

  if (!selectedClass) {
    return (
      <div className="rounded-lg bg-white p-6 text-sm text-slate-600 ring-1 ring-slate-200">
        Create a class to start tracking attendance.
      </div>
    )
  }

  const byDate = attendance[selectedClass.id]?.[dateISO] ?? {}

  return (
    <div className="overflow-hidden rounded-lg bg-white ring-1 ring-slate-200">
      <div className="max-h-[60vh] overflow-auto">
        <table className="w-full text-left">
          <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-3 py-2 font-medium">Worker</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Check-in</th>
              <th className="px-3 py-2 font-medium">Check-out</th>
              <th className="px-3 py-2 font-medium">Note</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {filtered.map((s) => (
              <StudentRow
                key={s.id}
                id={s.id}
                name={s.name}
                entry={byDate[s.id]}
                onStatus={(st) => setStatus(selectedClass.id!, dateISO, s.id, st)}
                onPatch={(p) => setEntryPatch(selectedClass.id!, dateISO, s.id, p)}
              />
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 && (
        <div className="px-3 py-4 text-center text-sm text-slate-500">
          No workers match your search.
        </div>
      )}
      <div className="border-t bg-slate-50 px-3 py-2 text-xs text-slate-500">
        Showing {filtered.length} of {selectedClass.students.length} workers
      </div>
    </div>
  )
}
