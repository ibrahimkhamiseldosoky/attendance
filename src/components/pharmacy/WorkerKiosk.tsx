/**
 * WorkerKiosk: Self-service panel for workers to check in/out using employee number (emp_number).
 * - Auto time stamping
 * - Enforces open session must be closed before next check-in
 */

import React, { useMemo, useState } from 'react'
import { CheckCircle2, LogIn, LogOut, Hash } from 'lucide-react'
import { useAttendanceStore } from '../../store/attendance'
import { getTodayISO } from '../../types/attendance'

/**
 * Props for WorkerKiosk.
 */
interface WorkerKioskProps {
  teamId: string
}

/**
 * WorkerKiosk component: numeric-only employee number input. No manual time entry.
 */
export function WorkerKiosk({ teamId }: WorkerKioskProps) {
  const team = useAttendanceStore((s) => s.teams.find((t) => t.id === teamId) ?? null)
  const sessions = useAttendanceStore((s) => s.sessions)
  const checkInByEmpNumber = useAttendanceStore((s) => s.checkInByEmpNumber)
  const checkOutByEmpNumber = useAttendanceStore((s) => s.checkOutByEmpNumber)

  const [empNumber, setEmpNumber] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [success, setSuccess] = useState<boolean | null>(null)

  const worker = useMemo(
    () => team?.workers.find((w) => w.emp_number === empNumber.trim()) ?? null,
    [team, empNumber]
  )

  const hasOpenSession = useMemo(() => {
    if (!worker) return false
    const today = getTodayISO()
    const byDate = sessions[teamId]?.[today]?.[worker.id] ?? []
    const last = byDate[byDate.length - 1]
    return !!(last && !last.out)
  }, [sessions, teamId, worker])

  const doAction = (type: 'in' | 'out') => {
    if (!team || !empNumber.trim()) {
      setSuccess(false)
      setMessage('Enter your employee number')
      return
    }
    const res =
      type === 'in'
        ? checkInByEmpNumber(team.id, empNumber)
        : checkOutByEmpNumber(team.id, empNumber)
    setSuccess(res.ok)
    setMessage(res.message)
    if (res.ok) setEmpNumber('') // clear after success
  }

  return (
    <section className="rounded-lg bg-white p-4 ring-1 ring-slate-200">
      <h2 className="mb-2 text-lg font-semibold text-slate-900">Worker Kiosk</h2>
      <p className="mb-4 text-sm text-slate-500">
        Enter your employee number to check in or out.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="relative w-full sm:w-64">
          <input
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            value={empNumber}
            onChange={(e) => setEmpNumber(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="Employee number"
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500"
            aria-label="Employee number"
          />
          <Hash className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => doAction('in')}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            disabled={!empNumber || hasOpenSession}
            title={hasOpenSession ? 'Already checked in' : 'Check In'}
          >
            <LogIn className="h-4 w-4" />
            Check In
          </button>
          <button
            onClick={() => doAction('out')}
            className="inline-flex items-center gap-2 rounded-md bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
            disabled={!empNumber || !hasOpenSession}
            title={!hasOpenSession ? 'No active session' : 'Check Out'}
          >
            <LogOut className="h-4 w-4" />
            Check Out
          </button>
        </div>
      </div>

      {worker && (
        <div className="mt-3 rounded-md bg-slate-50 p-3 text-sm text-slate-600">
          <div className="font-medium text-slate-900">{worker.name}</div>
          <div className="text-xs">Emp #: {worker.emp_number}</div>
          <div className="text-xs">Role: {worker.role}</div>
          <div className="text-xs">Status: {hasOpenSession ? 'Checked in' : 'Not checked in'}</div>
        </div>
      )}

      {message && (
        <div
          className={`mt-3 inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
            success ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {message}
        </div>
      )}
    </section>
  )
}
