import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Team, Worker, WorkerRole, SessionsData, Session } from '../types/attendance'
import { getTodayISO, nowISO } from '../types/attendance'
import { isSupabaseReady } from '../services/supabaseClient'
import * as pdb from '../services/pharmacyDb'

interface AttendanceState {
  teams: Team[]
  selectedTeamId: string | null
  sessions: SessionsData
  selectedTeam?: Team | null

  selectTeam: (id: string) => void
  addTeam: (name: string) => void
  renameTeam: (id: string, name: string) => void
  removeTeam: (id: string) => void
  addWorker: (teamId: string, worker: { name: string; emp_number: string; role: WorkerRole }) => void
  updateWorker: (teamId: string, workerId: string, patch: Partial<Worker>) => void
  removeWorker: (teamId: string, workerId: string) => void
  checkInByEmpNumber: (teamId: string, empNumber: string) => { ok: boolean; message: string }
  checkOutByEmpNumber: (teamId: string, empNumber: string) => { ok: boolean; message: string }
  adminAddSession: (teamId: string, dateISO: string, workerId: string, session: Session) => void
  adminUpdateSession: (
    teamId: string,
    dateISO: string,
    workerId: string,
    index: number,
    patch: Partial<Session>
  ) => void
  adminRemoveSession: (teamId: string, dateISO: string, workerId: string, index: number) => void
  initSupabase: () => Promise<void>
  fetchSessionsForRange: (teamId: string, startISO: string, endISO: string) => Promise<void>
}

function rid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

function ensureSessionsArray(
  sessions: SessionsData,
  teamId: string,
  dateISO: string,
  workerId: string
): Session[] {
  if (!sessions[teamId]) sessions[teamId] = {}
  if (!sessions[teamId][dateISO]) sessions[teamId][dateISO] = {}
  if (!sessions[teamId][dateISO][workerId]) sessions[teamId][dateISO][workerId] = []
  return sessions[teamId][dateISO][workerId]
}

export const useAttendanceStore = create<AttendanceState>()(
  persist(
    (set, get) => ({
      teams: [],
      selectedTeamId: null,
      sessions: {},

      get selectedTeam() {
        const { teams, selectedTeamId } = get()
        return teams.find((t) => t.id === selectedTeamId) ?? null
      },

      selectTeam: (id) => set({ selectedTeamId: id }),

      addTeam: (name) => {
        const id = rid()
        const newTeam: Team = { id, name, workers: [] }
        set((state) => ({ teams: [...state.teams, newTeam], selectedTeamId: id }))
        if (isSupabaseReady()) {
          pdb.upsertTeam({ id, name }).catch((e) => console.warn('upsertTeam failed:', e))
        }
      },

      renameTeam: (id, name) => {
        set((state) => ({
          teams: state.teams.map((t) => (t.id === id ? { ...t, name } : t)),
        }))
        if (isSupabaseReady()) {
          pdb
            .upsertTeam({ id, name })
            .catch((e) => console.warn('Supabase renameTeam failed:', e))
        }
      },

      removeTeam: (id) => {
        set((state) => {
          const next = state.teams.filter((t) => t.id !== id)
          let sel = state.selectedTeamId
          if (sel === id) sel = next[0]?.id ?? null
          return { teams: next, selectedTeamId: sel }
        })
        if (isSupabaseReady()) {
          pdb.deleteTeam(id).catch((e) => console.warn('Supabase deleteTeam failed:', e))
        }
      },

      addWorker: (teamId, worker) => {
        const newWorker: Worker = { id: rid(), ...worker }
        set((state) => ({
          teams: state.teams.map((t) => (t.id === teamId ? { ...t, workers: [...t.workers, newWorker] } : t)),
        }))
        if (isSupabaseReady()) {
          pdb
            .upsertWorker({
              id: newWorker.id,
              team_id: teamId,
              name: newWorker.name,
              emp_number: newWorker.emp_number,
              role: newWorker.role,
            })
            .catch((e) => console.warn('upsertWorker failed:', e))
        }
      },

      updateWorker: (teamId, workerId, patch) => {
        set((state) => ({
          teams: state.teams.map((t) =>
            t.id === teamId
              ? {
                  ...t,
                  workers: t.workers.map((w) => (w.id === workerId ? { ...w, ...patch } : w)),
                }
              : t
          ),
        }))
        if (isSupabaseReady()) {
          const t = get().teams.find((t) => t.id === teamId)
          const w = t?.workers.find((w) => w.id === workerId)
          if (w) {
            pdb
              .upsertWorker({
                id: w.id,
                team_id: teamId,
                name: w.name,
                emp_number: w.emp_number,
                role: w.role,
              })
              .catch((e) => console.warn('Supabase updateWorker failed:', e))
          }
        }
      },

      removeWorker: (teamId, workerId) => {
        set((state) => ({
          teams: state.teams.map((t) =>
            t.id === teamId ? { ...t, workers: t.workers.filter((w) => w.id !== workerId) } : t
          ),
        }))
        if (isSupabaseReady()) {
          pdb.deleteWorker(workerId).catch((e) => console.warn('Supabase deleteWorker failed:', e))
        }
      },

      checkInByEmpNumber: (teamId, empNumber) => {
        const { teams, sessions } = get()
        const team = teams.find((t) => t.id === teamId)
        if (!team) return { ok: false, message: 'Team not found' }
        const worker = team.workers.find((w) => w.emp_number === empNumber.trim())
        if (!worker) return { ok: false, message: 'Worker not found' }
        const dateISO = getTodayISO()
        const sessCopy: SessionsData = { ...sessions }
        const arr = ensureSessionsArray(sessCopy, teamId, dateISO, worker.id)
        const last = arr[arr.length - 1]
        if (last && !last.out) {
          return { ok: false, message: 'Already checked in. Please check out first.' }
        }
        const newSession: Session = { in: nowISO() }
        arr.push(newSession)

        set({
          sessions: {
            ...sessCopy,
            [teamId]: {
              ...(sessCopy[teamId] ?? {}),
              [dateISO]: { ...(sessCopy[teamId]?.[dateISO] ?? {}), [worker.id]: arr },
            },
          },
        })

        if (isSupabaseReady()) {
          pdb
            .insertSession({ teamId, workerId: worker.id, dateISO, checkIn: newSession.in })
            .then((dbRow) => {
              set((state) => {
                const ref = ensureSessionsArray({ ...state.sessions }, teamId, dateISO, worker.id)
                const idx = ref.findIndex((s) => s === newSession)
                if (idx >= 0) ref[idx] = { ...ref[idx], id: dbRow.id }
                return { sessions: { ...state.sessions } }
              })
            })
            .catch((e) => console.warn('Supabase insertSession failed:', e))
        }

        return { ok: true, message: `Checked in at ${new Date(newSession.in).toLocaleTimeString()}` }
      },

      checkOutByEmpNumber: (teamId, empNumber) => {
        const { teams, sessions } = get()
        const team = teams.find((t) => t.id === teamId)
        if (!team) return { ok: false, message: 'Team not found' }
        const worker = team.workers.find((w) => w.emp_number === empNumber.trim())
        if (!worker) return { ok: false, message: 'Worker not found' }
        const dateISO = getTodayISO()
        const sessCopy: SessionsData = { ...sessions }
        const arr = ensureSessionsArray(sessCopy, teamId, dateISO, worker.id)
        const last = arr[arr.length - 1]
        if (!last || last.out) {
          return { ok: false, message: 'No active check-in found' }
        }
        last.out = nowISO()

        set({
          sessions: {
            ...sessCopy,
            [teamId]: {
              ...(sessCopy[teamId] ?? {}),
              [dateISO]: { ...(sessCopy[teamId]?.[dateISO] ?? {}), [worker.id]: arr },
            },
          },
        })

        if (isSupabaseReady()) {
          if (last.id) {
            pdb
              .updateSessionById(last.id, { check_out: last.out })
              .catch((e) => console.warn('updateSessionById failed:', e))
          } else {
            pdb
              .completeOpenSession({ teamId, workerId: worker.id, dateISO, checkOut: last.out })
              .catch((e) => console.warn('completeOpenSession failed:', e))
          }
        }

        return { ok: true, message: `Checked out at ${new Date(last.out).toLocaleTimeString()}` }
      },

      adminAddSession: (teamId, dateISO, workerId, session) =>
        set((state) => {
          const sess = { ...state.sessions }
          const arr = ensureSessionsArray(sess, teamId, dateISO, workerId)
          arr.push(session)

          if (isSupabaseReady()) {
            pdb
              .insertSession({ teamId, workerId, dateISO, checkIn: session.in })
              .then((dbRow) => {
                session.id = dbRow.id
                if (session.out) {
                  pdb
                    .updateSessionById(dbRow.id, { check_out: session.out })
                    .catch((e) => console.warn('Supabase set check_out failed:', e))
                }
              })
              .catch((e) => console.warn('Supabase adminAddSession failed:', e))
          }

          return { sessions: sess }
        }),

      adminUpdateSession: (teamId, dateISO, workerId, index, patch) =>
        set((state) => {
          const sess = { ...state.sessions }
          const arr = ensureSessionsArray(sess, teamId, dateISO, workerId)
          if (arr[index]) {
            const next = { ...arr[index], ...patch }
            arr[index] = next

            if (isSupabaseReady()) {
              const id = next.id
              if (id) {
                pdb
                  .updateSessionById(id, {
                    ...(next.in ? { check_in: next.in } : {}),
                    ...(typeof next.out !== 'undefined' ? { check_out: next.out ?? null } : {}),
                    ...(dateISO ? { date_iso: dateISO } : {}),
                  })
                  .catch((e) => console.warn('Supabase adminUpdateSession failed:', e))
              }
            }
          }
          return { sessions: sess }
        }),

      adminRemoveSession: (teamId, dateISO, workerId, index) =>
        set((state) => {
          const sess = { ...state.sessions }
          const arr = ensureSessionsArray(sess, teamId, dateISO, workerId)
          const removed = arr.splice(index, 1)[0]
          if (isSupabaseReady() && removed?.id) {
            pdb.removeSessionById(removed.id).catch((e) => console.warn('Supabase adminRemoveSession failed:', e))
          }
          return { sessions: sess }
        }),

      initSupabase: async () => {
        if (!isSupabaseReady()) return
        try {
          const teams = await pdb.fetchTeams()
          const full: Team[] = []
          for (const t of teams) {
            const workers = await pdb.fetchWorkersByTeam(t.id)
            full.push({
              id: t.id,
              name: t.name,
              workers: workers.map((w) => ({
                id: w.id,
                name: w.name,
                emp_number: w.emp_number,
                role: w.role,
              })),
            })
          }
          set((state) => ({
            teams: full,
            selectedTeamId: full[0]?.id ?? state.selectedTeamId,
          }))
        } catch (e) {
          console.warn('Supabase initSupabase failed:', e)
        }
      },

      fetchSessionsForRange: async (teamId: string, startISO: string, endISO: string) => {
        if (!isSupabaseReady()) return
        try {
          const data = await pdb.fetchSessionsRange(teamId, startISO, endISO)
          set((state) => {
            const next = { ...state.sessions }
            for (const row of data) {
              const workerId = row.worker_id
              const dateISO = row.date_iso
              const arr = ensureSessionsArray(next, teamId, dateISO, workerId)
              const idx = arr.findIndex((s) => s.id === row.id)
              const sObj: Session = { id: row.id, in: row.check_in, out: row.check_out ?? undefined }
              if (idx >= 0) arr[idx] = sObj
              else arr.push(sObj)
            }
            return { sessions: next }
          })
        } catch (e) {
          console.warn('fetchSessionsForRange failed:', e)
        }
      },
    }),
    {
      name: 'pharmacy-attendance-v1',
      version: 3,
      /**
       * Migrate persisted data from older versions:
       * - v1: workers had "phone"; convert to "emp_number".
       */
      migrate: (persisted: any) => {
        if (!persisted) return persisted as any
        if (Array.isArray(persisted.teams)) {
          persisted.teams = persisted.teams.map((t: any) => ({
            ...t,
            workers: (t.workers || []).map((w: any) => ({
              ...w,
              emp_number: w.emp_number ?? w.phone ?? '',
            })),
          }))
        }
        return persisted as any
      },
    }
  )
)
