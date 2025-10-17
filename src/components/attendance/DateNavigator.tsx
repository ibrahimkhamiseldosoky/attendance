/**
 * DateNavigator: Select and move between dates (previous/next/today).
 * Uses native input[type="date"] for reliability.
 */

import React from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { useAttendanceStore } from '../../store/attendance'

/**
 * Add days to an ISO date (yyyy-mm-dd).
 */
function addDays(iso: string, offset: number): string {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

export function DateNavigator() {
  const dateISO = useAttendanceStore((s) => s.selectedDateISO)
  const setDate = useAttendanceStore((s) => s.setDate)

  return (
    <section className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 ring-1 ring-slate-200">
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-slate-500" />
        <input
          type="date"
          value={dateISO}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={() => setDate(addDays(dateISO, -1))}
          className="rounded-md px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          title="Previous day"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => setDate(addDays(dateISO, 1))}
          className="rounded-md px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          title="Next day"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          onClick={() => setDate(new Date().toISOString().slice(0, 10))}
          className="rounded-md bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          Today
        </button>
      </div>
    </section>
  )
}
