/**
 * AdminPortal.tsx
 * Full-screen overlay for admin functionalities after login.
 * Contains two dedicated pages:
 * - Team & Members (manage teams and workers)
 * - Attendance (date range report)
 */

import React, { useState } from 'react'
import { X, Shield, ClipboardList, Users } from 'lucide-react'
import { TeamManager } from '../pharmacy/TeamManager'
import { AdminRangeReport } from '../pharmacy/AdminRangeReport'
import { useAttendanceStore } from '../../store/attendance'

/**
 * Props for AdminPortal.
 */
interface AdminPortalProps {
  open: boolean
  onClose: () => void
}

/**
 * AdminPortal component
 * - Sidebar navigation to switch between admin pages
 * - Hosts TeamManager and AdminRangeReport
 */
export function AdminPortal({ open, onClose }: AdminPortalProps) {
  const [tab, setTab] = useState<'team' | 'attendance'>('team')
  const { selectedTeamId } = useAttendanceStore()

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex bg-slate-900/70">
      <div className="relative m-4 flex w-full overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
        {/* Sidebar */}
        <aside className="w-60 shrink-0 border-r bg-slate-50 p-4">
          <div className="mb-4 flex items-center gap-2">
            <Shield className="h-5 w-5 text-slate-700" />
            <div className="text-sm font-semibold text-slate-800">Admin Portal</div>
          </div>
          <nav className="space-y-1">
            <button
              className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm ${
                tab === 'team' ? 'bg-white text-slate-900 ring-1 ring-slate-200' : 'text-slate-700 hover:bg-white'
              }`}
              onClick={() => setTab('team')}
            >
              <Users className="h-4 w-4" />
              Team & Members
            </button>
            <button
              className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm ${
                tab === 'attendance' ? 'bg-white text-slate-900 ring-1 ring-slate-200' : 'text-slate-700 hover:bg-white'
              }`}
              onClick={() => setTab('attendance')}
            >
              <ClipboardList className="h-4 w-4" />
              Attendance
            </button>
          </nav>
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-auto p-4">
          {tab === 'team' && <TeamManager />}
          {tab === 'attendance' && (
            selectedTeamId ? (
              <AdminRangeReport teamId={selectedTeamId} />
            ) : (
              <div className="rounded-lg bg-white p-6 text-sm text-slate-600 ring-1 ring-slate-200">
                Select or create a team in Team &amp; Members to view reports.
              </div>
            )
          )}
        </main>

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-md bg-slate-900/90 px-3 py-2 text-sm font-medium text-white hover:bg-slate-900"
          aria-label="Close admin portal"
          title="Close"
        >
          <X className="h-4 w-4" />
          Close
        </button>
      </div>
    </div>
  )
}

export default AdminPortal
