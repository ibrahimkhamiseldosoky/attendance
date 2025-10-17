/**
 * TeamManager: Select/Rename team and manage workers (name, emp_number, role).
 * - Provides CRUD for teams and workers.
 * - Uses accessible inline Modal for add/edit actions.
 *
 * UX:
 * - Edit Team opens a popup to rename the team.
 * - Edit Worker opens a popup to edit name, employee number, and role.
 * - Add Worker uses a popup modal.
 * - Add Team now uses a popup modal (new).
 *
 * Notes:
 * - Unique constraint for (team_id, emp_number) is enforced at the DB/store level.
 * - Inputs validate for non-empty and numeric constraint for emp_number.
 */

import React, { useMemo, useState } from 'react'
import { useAttendanceStore } from '../../store/attendance'
import { Users, Plus } from 'lucide-react'
import type { WorkerRole } from '../../types/attendance'

/**
 * Modal: Minimal inline modal primitive used by TeamManager for add/edit flows.
 * Semantic: role="dialog" and aria-modal for accessibility.
 */
function Modal({
  open,
  onClose,
  title,
  children,
  onSubmit,
  submitLabel = 'Save',
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  onSubmit: () => void
  submitLabel?: string
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-lg bg-white p-4 shadow-lg ring-1 ring-slate-200">
        <div className="mb-3">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        </div>
        <div className="mb-4">{children}</div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
            Cancel
          </button>
          <button onClick={onSubmit} className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800">
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * TeamManager component
 * - Manages teams and workers (emp_number).
 * - Add Worker uses a modal.
 * - Edit Team and Edit Worker use modals.
 * - Add Team now uses a modal instead of window.prompt.
 */
export function TeamManager() {
  const {
    teams,
    selectedTeamId,
    selectTeam,
    addTeam,
    renameTeam,
    removeTeam,
    addWorker,
    updateWorker,
    removeWorker,
  } = useAttendanceStore()

  // Add Worker state
  const [showAddWorker, setShowAddWorker] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmpNumber, setNewEmpNumber] = useState('')
  const [newRole, setNewRole] = useState<WorkerRole>('DR')

  // Add Team state (popup)
  const [showAddTeam, setShowAddTeam] = useState(false)
  const [addTeamName, setAddTeamName] = useState('')

  // Edit Team state (popup)
  const [showEditTeam, setShowEditTeam] = useState(false)
  const [editTeamName, setEditTeamName] = useState('')

  // Edit Worker state (popup)
  const [showEditWorker, setShowEditWorker] = useState(false)
  const [editingWorkerId, setEditingWorkerId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editEmpNumber, setEditEmpNumber] = useState('')
  const [editRole, setEditRole] = useState<WorkerRole>('DR')

  const current = useMemo(() => teams.find((t) => t.id === selectedTeamId) ?? null, [teams, selectedTeamId])

  /**
   * Open Edit Team modal with current name.
   */
  const startEditTeam = () => {
    if (!current) return
    setEditTeamName(current.name)
    setShowEditTeam(true)
  }

  /**
   * Save team rename from modal.
   */
  const saveTeam = () => {
    if (!current) return
    const v = editTeamName.trim()
    if (!v) return
    renameTeam(current.id, v)
    setShowEditTeam(false)
  }

  /**
   * Add a new worker from modal.
   */
  const onAddWorker = () => {
    if (!current) return
    const name = newName.trim()
    const emp_number = newEmpNumber.trim()
    if (!name || !emp_number) return
    addWorker(current.id, { name, emp_number, role: newRole })
    setNewName('')
    setNewEmpNumber('')
    setNewRole('DR')
    setShowAddWorker(false)
  }

  /**
   * Add a new team from modal.
   * - Trims whitespace, prevents empty submissions.
   */
  const submitAddTeam = () => {
    const v = addTeamName.trim()
    if (!v) return
    addTeam(v)
    setAddTeamName('')
    setShowAddTeam(false)
  }

  /**
   * Delete current team with confirm guard.
   */
  const delTeam = () => {
    if (!current) return
    if (confirm(`Delete team "${current.name}"? This cannot be undone.`)) {
      removeTeam(current.id)
    }
  }

  /**
   * Open Edit Worker modal with prefilled fields.
   */
  const openEditWorker = (workerId: string) => {
    if (!current) return
    const w = current.workers.find((x) => x.id === workerId)
    if (!w) return
    setEditingWorkerId(w.id)
    setEditName(w.name)
    setEditEmpNumber(w.emp_number)
    setEditRole(w.role as WorkerRole)
    setShowEditWorker(true)
  }

  /**
   * Save worker updates from modal.
   */
  const saveEditWorker = () => {
    if (!current || !editingWorkerId) return
    const name = editName.trim()
    const emp_number = editEmpNumber.trim()
    if (!name || !emp_number) return
    updateWorker(current.id, editingWorkerId, { name, emp_number, role: editRole })
    setShowEditWorker(false)
    setEditingWorkerId(null)
  }

  return (
    <section className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
      {/* Header: team selector and actions */}
      <div className="flex flex-wrap items-center gap-3">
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
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {/* Edit Team (popup) */}
          <button
            onClick={startEditTeam}
            className="rounded-md px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            disabled={!current}
            title="Edit team name"
          >
            Edit team
          </button>

          <button onClick={delTeam} className="rounded-md px-2.5 py-1.5 text-sm text-rose-700 hover:bg-rose-50" disabled={!current}>
            Delete
          </button>

          <button
            onClick={() => setShowAddWorker(true)}
            className="inline-flex items-center gap-2 rounded-md bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
            title="Add worker"
          >
            <Plus className="h-4 w-4" />
            Worker
          </button>

          {/* Add Team (popup) */}
          <button
            onClick={() => setShowAddTeam(true)}
            className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
            title="Add team"
          >
            <Plus className="h-4 w-4" />
            Team
          </button>
        </div>
      </div>

      {/* Workers table */}
      <div className="mt-4 overflow-hidden rounded-md ring-1 ring-slate-200">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Emp #</th>
              <th className="px-3 py-2 font-medium">Role</th>
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {current?.workers.map((w) => (
              <tr key={w.id} className="border-t">
                <td className="px-3 py-2">{w.name}</td>
                <td className="px-3 py-2">{w.emp_number}</td>
                <td className="px-3 py-2">{w.role}</td>
                <td className="px-3 py-2">
                  <button
                    className="mr-2 rounded-md px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                    onClick={() => openEditWorker(w.id)}
                    title="Edit worker"
                  >
                    Edit
                  </button>
                  <button
                    className="rounded-md px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"
                    onClick={() => {
                      if (current && confirm('Remove worker?')) removeWorker(current.id, w.id)
                    }}
                    title="Remove worker"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {current && current.workers.length === 0 && (
              <tr>
                <td className="px-3 py-3 text-center text-slate-500" colSpan={4}>
                  No workers yet. Add one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Worker Modal */}
      <Modal open={showAddWorker} onClose={() => setShowAddWorker(false)} title="Add new worker" onSubmit={onAddWorker} submitLabel="Add">
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Name</label>
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Worker name"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Employee number</label>
            <input
              value={newEmpNumber}
              onChange={(e) => setNewEmpNumber(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Numbers only"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Role</label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as WorkerRole)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
            >
              <option value="DR">DR</option>
              <option value="Assistant">Assistant</option>
              <option value="Delivery">Delivery</option>
            </select>
          </div>
        </div>
      </Modal>

      {/* Add Team Modal */}
      <Modal open={showAddTeam} onClose={() => setShowAddTeam(false)} title="Add team" onSubmit={submitAddTeam} submitLabel="Add">
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Team name</label>
            <input
              autoFocus
              value={addTeamName}
              onChange={(e) => setAddTeamName(e.target.value)}
              placeholder="Team name"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </Modal>

      {/* Edit Team Modal */}
      <Modal open={showEditTeam} onClose={() => setShowEditTeam(false)} title="Edit team" onSubmit={saveTeam} submitLabel="Save">
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Team name</label>
            <input
              autoFocus
              value={editTeamName}
              onChange={(e) => setEditTeamName(e.target.value)}
              placeholder="Team name"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </Modal>

      {/* Edit Worker Modal */}
      <Modal
        open={showEditWorker}
        onClose={() => {
          setShowEditWorker(false)
          setEditingWorkerId(null)
        }}
        title="Edit worker"
        onSubmit={saveEditWorker}
        submitLabel="Save"
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Name</label>
            <input
              autoFocus
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Worker name"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Employee number</label>
            <input
              value={editEmpNumber}
              onChange={(e) => setEditEmpNumber(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Numbers only"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Role</label>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as WorkerRole)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
            >
              <option value="DR">DR</option>
              <option value="Assistant">Assistant</option>
              <option value="Delivery">Delivery</option>
            </select>
          </div>
        </div>
      </Modal>
    </section>
  )
}
