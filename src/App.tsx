/**
 * App.tsx
 * - Configures routes and performs startup tasks:
 *   1) Check API health (ensureApiReady).
 *   2) If reachable, bootstraps teams/workers from DB via initSupabase().
 */

import React, { useEffect } from 'react'
import { HashRouter, Route, Routes } from 'react-router'
import HomePage from './pages/Home'
import { useAttendanceStore } from './store/attendance'
import { ensureApiReady } from './services/supabaseClient'

/**
 * App component
 * - Runs a one-time health check and, when OK, initializes data from DB.
 */
export default function App() {
  const initSupabase = useAttendanceStore((s) => s.initSupabase)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const ok = await ensureApiReady()
      if (ok && mounted) {
        // Pull teams/workers from DB so UI reflects server state
        try {
          await initSupabase()
        } catch (e) {
          console.warn('initSupabase failed:', e)
        }
      } else {
        console.warn(
          'API not reachable. Using local data only. Set VITE_API_BASE to a reachable URL or start the API server.'
        )
      }
    })()
    return () => {
      mounted = false
    }
  }, [initSupabase])

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </HashRouter>
  )
}
