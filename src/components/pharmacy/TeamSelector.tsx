/**
 * TeamSelector.tsx
 * Read-only team selector for workers. Lets users choose an existing team without any management controls.
 */

import React from 'react'
import { Users } from 'lucide-react'
import { useAttendanceStore } from '../../store/attendance'

/**
 * TeamSelector component
 * - Displays current teams and allows selecting the active one.
 * - Does not allow add/remove/rename operations (admin-only elsewhere).
 */
export function TeamSelector() {
  const { teams, selectedTeamId, selectTeam } = useAttendanceStore()

  return (
    <section className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-slate-500" />
        <label className="sr-only" htmlFor="team-select">
          Select team
        </label>
        <select
          id="team-select"
          value={selectedTeamId ?? ''}
          onChange={(e) => selectTeam(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500"
        >
          {teams.length === 0 ? (
            <option value="">No teams</option>
          ) : (
            teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))
          )}
        </select>
      </div>
      {teams.length === 0 && (
        <p className="mt-2 text-sm text-slate-500">
          No teams available. Please contact an administrator.
        </p>
      )}
    </section>
  )
}

export default TeamSelector
