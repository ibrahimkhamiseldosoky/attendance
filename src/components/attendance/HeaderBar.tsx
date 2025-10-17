/**
 * HeaderBar component: App title, search input, and import/export controls.
 * Optimized for simplicity and clarity, high-contrast UI. Uses "worker" terminology in the UI.
 */

import React from 'react'
import { Download, Upload, Search } from 'lucide-react'

/**
 * Props for HeaderBar.
 */
interface HeaderBarProps {
  search: string
  onSearch: (v: string) => void
  onExport: () => void
  onImport: (file: File) => void
}

/**
 * Header with search and CSV import/export.
 * - Search specifically hints "workers".
 */
export function HeaderBar({
  search,
  onSearch,
  onExport,
  onImport,
}: HeaderBarProps) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <img
          src="https://pub-cdn.sider.ai/u/U0O9H1LX6A5/web-coder/68e1796e6cd86d39750f3625/resource/2e9ae8fe-de4d-497e-804b-b5364fb38d0f.jpg"
          alt="Logo"
          className="h-9 w-9 rounded-md object-cover ring-2 ring-slate-200"
        />
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Attendance Tracker
          </h1>
          <p className="text-sm text-slate-500">
            Track daily attendance with ease
          </p>
        </div>
      </div>

      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-80">
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search workers..."
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onExport}
            className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            title="Export CSV"
          >
            <Download className="h-4 w-4" />
            Export
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-white px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-indigo-500">
            <Upload className="h-4 w-4" />
            Import
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) onImport(file)
                e.currentTarget.value = ''
              }}
            />
          </label>
        </div>
      </div>
    </header>
  )
}
