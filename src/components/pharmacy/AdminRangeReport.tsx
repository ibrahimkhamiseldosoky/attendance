/**
 * AdminRangeReport: List and edit sessions between two dates; compute totals.
 * - Filters by worker (optional)
 * - Inline edit for in/out datetime
 * - Print to PDF via browser print dialog
 * - Download PDF summary (all workers or selected worker) using jsPDF
 */

import React, { useMemo, useState, useEffect } from 'react'
import { useAttendanceStore } from '../../store/attendance'
import { formatMinutes, localValueToISO, toLocalDatetimeValue } from '../../types/attendance'
import type { Session } from '../../types/attendance'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

/**
 * One normalized row for rendering.
 */
interface Row {
  dateISO: string
  workerId: string
  workerName: string
  empNumber: string
  role: string
  index: number
  session: Session
}

/**
 * SessionRow component - separate component to properly use hooks
 */
function SessionRow({
  row,
  teamId,
  update,
  remove,
}: {
  row: Row
  teamId: string
  update: (teamId: string, dateISO: string, workerId: string, index: number, patch: Partial<Session>) => void
  remove: (teamId: string, dateISO: string, workerId: string, index: number) => void
}) {
  const [editing, setEditing] = useState(false)
  
  const minutes =
    row.session.in && row.session.out
      ? Math.max(0, Math.round((new Date(row.session.out).getTime() - new Date(row.session.in).getTime()) / 60000))
      : 0
  const { hhmm } = formatMinutes(minutes)

  return (
    <tr className="border-t">
      <td className="px-3 py-2">{row.dateISO}</td>
      <td className="px-3 py-2">{row.workerName}</td>
      <td className="px-3 py-2">{row.empNumber}</td>
      <td className="px-3 py-2">{row.role}</td>
      <td className="px-3 py-2">
        {editing ? (
          <input
            type="datetime-local"
            defaultValue={toLocalDatetimeValue(row.session.in)}
            onChange={(e) =>
              update(teamId, row.dateISO, row.workerId, row.index, { in: localValueToISO(e.target.value) })
            }
            className="rounded-md border border-slate-300 px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500"
          />
        ) : (
          new Date(row.session.in).toLocaleString()
        )}
      </td>
      <td className="px-3 py-2">
        {editing ? (
          <input
            type="datetime-local"
            defaultValue={row.session.out ? toLocalDatetimeValue(row.session.out) : ''}
            onChange={(e) =>
              update(teamId, row.dateISO, row.workerId, row.index, {
                out: e.target.value ? localValueToISO(e.target.value) : undefined,
              })
            }
            className="rounded-md border border-slate-300 px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500"
          />
        ) : row.session.out ? (
          new Date(row.session.out).toLocaleString()
        ) : (
          <span className="text-slate-500">—</span>
        )}
      </td>
      <td className="px-3 py-2">{hhmm}</td>
      <td className="px-3 py-2 print:hidden">
        <button
          onClick={() => setEditing(!editing)}
          className="mr-2 rounded-md px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
        >
          {editing ? 'Done' : 'Edit'}
        </button>
        <button
          onClick={() => {
            if (confirm('Delete this session?')) remove(teamId, row.dateISO, row.workerId, row.index)
          }}
          className="rounded-md px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"
        >
          Delete
        </button>
      </td>
    </tr>
  )
}

export function AdminRangeReport({ teamId }: { teamId: string }) {
  const team = useAttendanceStore((s) => s.teams.find((t) => t.id === teamId) ?? null)
  const sessions = useAttendanceStore((s) => s.sessions)
  const update = useAttendanceStore((s) => s.adminUpdateSession)
  const remove = useAttendanceStore((s) => s.adminRemoveSession)
  const fetchRange = useAttendanceStore((s) => s.fetchSessionsForRange)

  const [start, setStart] = useState<string>(() => new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10))
  const [end, setEnd] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [workerId, setWorkerId] = useState<string>('')

  // Optional: auto-fetch sessions for this range if DB is connected (noop otherwise)
  useEffect(() => {
    if (team) fetchRange(team.id, start, end)
  }, [team, start, end, fetchRange])

  const rows = useMemo<Row[]>(() => {
    if (!team) return []
    const byTeam = sessions[teamId] ?? {}
    const out: Row[] = []
    // Simple string comparison for dates (yyyy-mm-dd format)
    for (const [dateISO, byWorker] of Object.entries(byTeam)) {
      if (dateISO < start || dateISO > end) continue
      for (const [wId, arr] of Object.entries(byWorker)) {
        if (workerId && wId !== workerId) continue
        const meta = team.workers.find((w) => w.id === wId)
        arr.forEach((session, index) => {
          out.push({
            dateISO,
            workerId: wId,
            workerName: meta?.name ?? 'Unknown',
            empNumber: meta?.emp_number ?? '',
            role: meta?.role ?? '',
            index,
            session,
          })
        })
      }
    }
    // sort by date then worker then index
    out.sort((a, b) => (a.dateISO === b.dateISO ? (a.workerName > b.workerName ? 1 : -1) : a.dateISO > b.dateISO ? 1 : -1))
    return out
  }, [team, sessions, teamId, start, end, workerId])

  const totalMinutes = useMemo(() => {
    return rows.reduce((acc, r) => {
      const a = r.session.in
      const b = r.session.out
      if (!a || !b) return acc
      const mins = Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000))
      return acc + mins
    }, 0)
  }, [rows])

  const totalsByWorker = useMemo(() => {
    const map = new Map<string, { mins: number; emp: string; role: string; sessions: number }>()
    for (const r of rows) {
      const a = r.session.in
      const b = r.session.out
      const mins = a && b ? Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000)) : 0
      const prev = map.get(r.workerId) ?? { mins: 0, emp: r.empNumber, role: r.role, sessions: 0 }
      map.set(r.workerId, { mins: prev.mins + mins, emp: r.empNumber, role: r.role, sessions: prev.sessions + 1 })
    }
    return [...map.entries()].map(([wId, v]) => {
      const w = team?.workers.find((w) => w.id === wId)
      return { id: wId, name: w?.name ?? 'Unknown', emp: v.emp, role: v.role, mins: v.mins, sessions: v.sessions }
    })
  }, [rows, team])

  const printReport = () => {
    window.print()
  }

  /**
   * Generate a PDF summary for all workers in the date range.
   */
  const downloadAllWorkersPDF = () => {
    if (!team) return
    const doc = new jsPDF()
    doc.setFontSize(14)
    doc.text(`Attendance Summary - ${team.name}`, 14, 16)
    doc.setFontSize(11)
    doc.text(`Range: ${start} to ${end}`, 14, 24)

    const head = [['Worker', 'Emp #', 'Role', 'Sessions', 'HH:MM', 'Hours']]
    const body = totalsByWorker.map((t) => {
      const fm = formatMinutes(t.mins)
      return [t.name, t.emp, t.role, String(t.sessions), fm.hhmm, fm.hours]
    })
    const overall = formatMinutes(totalMinutes)

    autoTable(doc, {
      head,
      body,
      startY: 30,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [30, 41, 59] }, // slate-800
    })

    const finalY = (doc as any).lastAutoTable?.finalY ?? 30
    doc.setFontSize(11)
    doc.text(`Overall: ${overall.hhmm} (${overall.hours} hours)`, 14, finalY + 8)

    doc.save(`attendance_${team.name}_${start}_to_${end}.pdf`)
  }

  /**
   * Generate a PDF summary for selected worker in the date range.
   */
  const downloadSelectedWorkerPDF = () => {
    if (!team || !workerId) return
    const target = team.workers.find((w) => w.id === workerId)
    const r = rows.filter((x) => x.workerId === workerId)
    const mins = r.reduce((acc, x) => {
      const a = x.session.in
      const b = x.session.out
      if (!a || !b) return acc
      return acc + Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000))
    }, 0)
    const fm = formatMinutes(mins)

    const doc = new jsPDF()
    doc.setFontSize(14)
    doc.text(`Attendance Summary - ${target?.name ?? 'Worker'}`, 14, 16)
    doc.setFontSize(11)
    doc.text(`Emp #: ${target?.emp_number ?? ''} | Role: ${target?.role ?? ''}`, 14, 24)
    doc.text(`Range: ${start} to ${end}`, 14, 30)

    // Just the grand total as requested (sum of hours). You can uncomment the detailed table if needed.
    autoTable(doc, {
      head: [['Total (HH:MM)', 'Total (hours)']],
      body: [[fm.hhmm, fm.hours]],
      startY: 38,
      styles: { fontSize: 11 },
      headStyles: { fillColor: [30, 41, 59] },
    })

    // Optional detailed per-day table (commented)
    // autoTable(doc, {
    //   head: [['Date', 'Check In', 'Check Out', 'HH:MM']],
    //   body: r.map((x) => {
    //     const dur = x.session.in && x.session.out
    //       ? formatMinutes(Math.max(0, Math.round((new Date(x.session.out).getTime() - new Date(x.session.in).getTime()) / 60000))).hhmm
    //       : '00:00'
    //     return [x.dateISO, new Date(x.session.in).toLocaleString(), x.session.out ? new Date(x.session.out).toLocaleString() : '—', dur]
    //   }),
    //   startY: (doc as any).lastAutoTable?.finalY + 8,
    //   styles: { fontSize: 9 },
    //   headStyles: { fillColor: [71, 85, 105] },
    // })

    doc.save(`attendance_${target?.name ?? 'worker'}_${start}_to_${end}.pdf`)
  }

  return (
    <section className="rounded-lg bg-white p-4 ring-1 ring-slate-200">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">Attendance (Date Range)</h3>
        <div className="flex gap-2 print:hidden">
          <button
            onClick={printReport}
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            title="Print (use Save as PDF to export)"
          >
            Print / PDF
          </button>
          <button
            onClick={downloadAllWorkersPDF}
            className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            title="Download PDF summary for all workers"
          >
            Download PDF (All)
          </button>
          <button
            onClick={downloadSelectedWorkerPDF}
            className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            title="Download PDF summary for selected worker"
            disabled={!workerId}
          >
            Download PDF (Selected)
          </button>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-end gap-3 print:hidden">
        <div>
          <label className="block text-xs font-medium text-slate-600">Start date</label>
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">End date</label>
          <input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">Worker</label>
          <select
            value={workerId}
            onChange={(e) => setWorkerId(e.target.value)}
            className="w-56 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All workers</option>
            {team?.workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.role})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-md ring-1 ring-slate-200">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-3 py-2 font-medium">Date</th>
              <th className="px-3 py-2 font-medium">Worker</th>
              <th className="px-3 py-2 font-medium">Emp #</th>
              <th className="px-3 py-2 font-medium">Role</th>
              <th className="px-3 py-2 font-medium">Check In</th>
              <th className="px-3 py-2 font-medium">Check Out</th>
              <th className="px-3 py-2 font-medium">Duration</th>
              <th className="px-3 py-2 font-medium print:hidden">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {rows.map((r, i) => (
              <SessionRow
                key={`${r.dateISO}_${r.workerId}_${r.index}_${i}`}
                row={r}
                teamId={teamId}
                update={update}
                remove={remove}
              />
            ))}
            {rows.length === 0 && (
              <tr>
                <td className="px-3 py-3 text-center text-slate-500" colSpan={8}>
                  No sessions in this range.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 rounded-md bg-slate-50 p-3 text-sm">
        <div className="font-medium text-slate-900">Totals</div>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          <div>
            Overall: {formatMinutes(totalMinutes).hhmm} ({formatMinutes(totalMinutes).hours} hours)
          </div>
          <div className="space-y-1">
            {totalsByWorker.map((t) => (
              <div key={t.id}>
                {t.name}: {formatMinutes(t.mins).hhmm} ({formatMinutes(t.mins).hours} hours) — {t.sessions} sessions
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
