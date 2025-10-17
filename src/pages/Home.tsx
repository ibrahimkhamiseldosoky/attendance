/**
 * Home.tsx
 * Worker-first home page:
 * - Read-only TeamSelector
 * - Centered WorkerKiosk for the selected team
 * - Admin login button opens admin portal for team management and attendance reports
 */

import React, { useState } from 'react'
import { Shield } from 'lucide-react'
import { useAttendanceStore } from '../store/attendance'
import { WorkerKiosk } from '../components/pharmacy/WorkerKiosk'
import { TeamSelector } from '../components/pharmacy/TeamSelector'
import { AdminLoginModal } from '../components/admin/AdminLoginModal'
import { AdminPortal } from '../components/admin/AdminPortal'

/**
 * Home component
 * - Shows only worker-facing UI (selector + kiosk)
 * - Admin actions available after login via portal overlay
 */
export default function Home() {
  const teams = useAttendanceStore((s) => s.teams)
  const selectedTeamId = useAttendanceStore((s) => s.selectedTeamId)
  const selectedTeam = teams.find((t) => t.id === selectedTeamId) ?? null
  const [showLogin, setShowLogin] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)

  return (
    <div className="mx-auto max-w-6xl p-4">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Pharmacy Attendance</h1>

        <button
          onClick={() => setShowLogin(true)}
          className="ml-auto inline-flex items-center gap-2 rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
          title="Admin Login"
        >
          <Shield className="h-4 w-4" />
          Admin
        </button>
      </header>

      {/* Centered worker area */}
      <div className="mt-4 flex justify-center">
        <div className="w-full max-w-xl space-y-4">
          <TeamSelector />
          {selectedTeam ? (
            <WorkerKiosk teamId={selectedTeam.id} />
          ) : (
            <div className="rounded-lg bg-white p-6 text-sm text-slate-600 ring-1 ring-slate-200">
              Select a team to use the kiosk. If none exists, please contact an administrator.
            </div>
          )}
        </div>
      </div>

      {/* Admin auth + portal */}
      <AdminLoginModal
        open={showLogin}
        onClose={() => setShowLogin(false)}
        onSuccess={() => {
          setShowLogin(false)
          setAdminOpen(true)
        }}
      />
      <AdminPortal open={adminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  )
}
