import { apiGet, apiSend } from './supabaseClient'

export interface DbTeam {
  id: string
  name: string
}

export interface DbWorker {
  id: string
  team_id: string
  name: string
  emp_number: string
  role: 'DR' | 'Assistant' | 'Delivery'
}

export interface DbSession {
  id: string
  team_id: string
  worker_id: string
  date_iso: string
  check_in: string
  check_out?: string | null
}

export async function upsertTeam(team: DbTeam): Promise<DbTeam> {
  return apiSend<DbTeam>('/api/teams', 'POST', team)
}

export async function deleteTeam(teamId: string): Promise<void> {
  await apiSend<{ ok: true }>(`/api/teams/${teamId}`, 'DELETE')
}

export async function upsertWorker(worker: DbWorker): Promise<DbWorker> {
  return apiSend<DbWorker>('/api/workers', 'POST', worker)
}

export async function deleteWorker(workerId: string): Promise<void> {
  await apiSend<{ ok: true }>(`/api/workers/${workerId}`, 'DELETE')
}

export async function fetchTeams(): Promise<DbTeam[]> {
  return apiGet<DbTeam[]>('/api/teams')
}

export async function fetchWorkersByTeam(teamId: string): Promise<DbWorker[]> {
  return apiGet<DbWorker[]>(`/api/teams/${teamId}/workers`)
}

export async function findWorkerByEmpNumber(
  teamId: string,
  empNumber: string
): Promise<DbWorker | null> {
  const res = await apiGet<{ worker: DbWorker | null }>(
    `/api/workers/by-emp?teamId=${encodeURIComponent(teamId)}&emp=${encodeURIComponent(empNumber)}`
  )
  return res.worker
}

export async function insertSession(params: {
  teamId: string
  workerId: string
  dateISO: string
  checkIn: string
}): Promise<DbSession> {
  return apiSend<DbSession>('/api/sessions', 'POST', {
    teamId: params.teamId,
    workerId: params.workerId,
    dateISO: params.dateISO,
    checkIn: params.checkIn,
  })
}

export async function completeOpenSession(params: {
  teamId: string
  workerId: string
  dateISO: string
  checkOut: string
}): Promise<DbSession | null> {
  const res = await apiSend<{ session: DbSession | null }>(
    '/api/sessions/complete-open',
    'POST',
    params
  )
  return res.session
}

export async function updateSessionById(
  id: string,
  patch: Partial<Pick<DbSession, 'check_in' | 'check_out' | 'date_iso'>>
): Promise<DbSession> {
  return apiSend<DbSession>(`/api/sessions/${id}`, 'PATCH', patch)
}

export async function removeSessionById(id: string): Promise<void> {
  await apiSend<{ ok: true }>(`/api/sessions/${id}`, 'DELETE')
}

export async function fetchSessionsRange(
  teamId: string,
  startISO: string,
  endISO: string
): Promise<DbSession[]> {
  return apiGet<DbSession[]>(
    `/api/sessions?teamId=${encodeURIComponent(teamId)}&startISO=${encodeURIComponent(
      startISO
    )}&endISO=${encodeURIComponent(endISO)}`
  )
}
