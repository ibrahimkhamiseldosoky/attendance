/**
 * StatsBar: Shows counts for each attendance status.
 * Uses clear color tokens for quick at-a-glance understanding.
 */

import React, { useMemo } from 'react'
import { STATUS_META, AttendanceEntry } from '../../types/attendance'
import { useAttendanceStore } from '../../store/attendance'

/**
 * Small stat card for a status.
 */
function StatCard({
  title,
  value,
  color,
}: {
  title: string
  value: number
  color: keyof typeof STATUS_META
}) {
  const meta = STATUS_META[color]
  return (
    <div
      className={`flex flex-1 items-center justify-between rounded-lg ${meta.bg} px-3 py-2 ring-1 ${meta.ring}`}
    >
      <span className={`text-sm font-medium ${meta.text}`}>{title}</span>
      <span className={`text-base font-semibold ${meta.text}`}>{value}</span>
    </div>
  )
}

/**
 * Main StatsBar component.
 */
export function StatsBar() {
  const selectedClass = useAttendanceStore((s) => s.selectedClass)
  const dateISO = useAttendanceStore((s) => s.selectedDateISO)
  const attendance = useAttendanceStore((s) => s.attendance)

  const counts = useMemo(() => {
    const c = { present: 0, absent: 0, late: 0, excused: 0 }
    if (!selectedClass) return c
    const byDate = attendance[selectedClass.id]?.[dateISO] ?? {}
    for (const s of selectedClass.students) {
      const entry = byDate[s.id] as AttendanceEntry | undefined
      const st = entry?.status ?? 'absent'
      if (st in c) (c as any)[st]++
    }
    return c
  }, [attendance, dateISO, selectedClass])

  return (
    <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <StatCard title="Present" value={counts.present} color="present" />
      <StatCard title="Absent" value={counts.absent} color="absent" />
      <StatCard title="Late" value={counts.late} color="late" />
      <StatCard title="Excused" value={counts.excused} color="excused" />
    </section>
  )
}
