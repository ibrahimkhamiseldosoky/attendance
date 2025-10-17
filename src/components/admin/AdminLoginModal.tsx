/**
 * AdminLoginModal.tsx
 * Protected login modal for admin actions. Simple local password gate for demo purposes.
 *
 * Security note: Replace the hardcoded password with a server-side auth mechanism in production.
 */

import React, { useState } from 'react'

/**
 * Props for AdminLoginModal.
 */
interface AdminLoginModalProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

/**
 * AdminLoginModal component
 * - Shows a password field
 * - Calls onSuccess when the password is correct
 */
export function AdminLoginModal({ open, onClose, onSuccess }: AdminLoginModalProps) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Demo-only password. Replace via API-based auth later.
  const ADMIN_PASS = 'admin123'

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (password === ADMIN_PASS) {
      setError(null)
      onSuccess()
      setPassword('')
    } else {
      setError('Incorrect password')
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-lg ring-1 ring-slate-200">
        <h3 className="mb-3 text-base font-semibold text-slate-900">Admin Login</h3>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Password</label>
            <input
              autoFocus
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
              placeholder="Enter admin password"
            />
            {error && <div className="mt-2 text-sm text-rose-600">{error}</div>}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Login
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AdminLoginModal
