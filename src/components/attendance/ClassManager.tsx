/**
 * ClassManager: Select/Manage class and add new workers.
 * Keeps UI simple with inline controls and a small dialog for adding entities.
 */

import React, { useState } from 'react'
import { Plus, Users } from 'lucide-react'
import { useAttendanceStore } from '../../store/attendance'

/**
 * Simple modal using the native dialog element.
 */
function Modal({
  open,
  onClose,
  title,
  children,
  onSubmit,
  submitLabel = 'Add',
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-lg bg-white p-4 shadow-lg ring-1 ring-slate-200">
        <div className="mb-3">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        </div>
        <div className="mb-4">{children}</div>
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Main ClassManager component
 */
export function ClassManager() {
  const {
    classes,
    selectedClassId,
    selectClass,
    addClass,
    addStudent,
    renameClass,
    removeClass,
  } = useAttendanceStore()

  const [showAddClass, setShowAddClass] = useState(false)
  const [showAddWorker, setShowAddWorker] = useState(false)
  const [newClassName, setNewClassName] = useState('')
  const [newWorkerName, setNewWorkerName] = useState('')
  const [editingName, setEditingName] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const current = classes.find((c) => c.id === selectedClassId) ?? null

  const handleCreateClass = () => {
    const v = newClassName.trim()
    if (!v) return
    addClass(v)
    setShowAddClass(false)
    setNewClassName('')
  }

  const handleAddWorker = () => {
    const v = newWorkerName.trim()
    if (!v || !current) return
    // Store API still uses "student" naming internally.
    addStudent(current.id, v)
    setShowAddWorker(false)
    setNewWorkerName('')
  }

  const startEdit = () => {
    if (!current) return
    setEditingName(current.id)
    setEditValue(current.name)
  }

  const saveEdit = () => {
    if (!editingName) return
    const v = editValue.trim()
    if (!v) return
    renameClass(editingName, v)
    setEditingName(null)
    setEditValue('')
  }

  const deleteClass = () => {
    if (!current) return
    if (confirm(`Delete class "${current.name}"? This cannot be undone.`)) {
      removeClass(current.id)
    }
  }

  return (
    <section className="flex flex-wrap items-center gap-3 rounded-lg bg-white p-3 ring-1 ring-slate-200">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-slate-500" />
        <label className="sr-only" htmlFor="class-select">
          Select class
        </label>
        <select
          id="class-select"
          value={selectedClassId ?? ''}
          onChange={(e) => selectClass(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500"
        >
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {editingName ? (
          <>
            <input
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="w-40 rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={saveEdit}
              className="rounded-md bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              Save
            </button>
            <button
              onClick={() => setEditingName(null)}
              className="rounded-md px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              onClick={startEdit}
              className="rounded-md px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Rename
            </button>
            <button
              onClick={deleteClass}
              className="rounded-md px-2.5 py-1.5 text-sm text-rose-700 hover:bg-rose-50"
            >
              Delete
            </button>
          </>
        )}

        <button
          onClick={() => setShowAddWorker(true)}
          className="inline-flex items-center gap-2 rounded-md bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
          title="Add worker"
        >
          <Plus className="h-4 w-4" />
          Worker
        </button>

        <button
          onClick={() => setShowAddClass(true)}
          className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
          title="Add class"
        >
          <Plus className="h-4 w-4" />
          Class
        </button>
      </div>

      <Modal
        open={showAddClass}
        onClose={() => setShowAddClass(false)}
        title="Create new class"
        onSubmit={handleCreateClass}
      >
        <input
          autoFocus
          value={newClassName}
          onChange={(e) => setNewClassName(e.target.value)}
          placeholder="e.g. Cohort B"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
        />
      </Modal>

      <Modal
        open={showAddWorker}
        onClose={() => setShowAddWorker(false)}
        title="Add new worker"
        onSubmit={handleAddWorker}
      >
        <input
          autoFocus
          value={newWorkerName}
          onChange={(e) => setNewWorkerName(e.target.value)}
          placeholder="Worker name"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
        />
      </Modal>
    </section>
  )
}
