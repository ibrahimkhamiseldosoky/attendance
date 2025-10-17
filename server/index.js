import express from 'express'
import cors from 'cors'
import { pool } from './db.js'
import { randomUUID } from 'crypto'

const app = express()
const PORT = process.env.PORT || 4000

app.use(cors({ origin: true, credentials: true }))
app.use(express.json())

app.get('/api/health', (_req, res) => res.json({ ok: true }))

app.get('/api/teams', async (_req, res) => {
  try {
    const { rows } = await pool.query('select id, name from teams order by name asc')
    res.json(rows)
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.post('/api/teams', async (req, res) => {
  const { id, name } = req.body || {}
  if (!name) return res.status(400).send('name is required')
  const tid = id || randomUUID()
  try {
    const { rows } = await pool.query(
      `insert into teams (id, name)
       values ($1, $2)
       on conflict (id) do update set name = excluded.name
       returning id, name`,
      [tid, name]
    )
    res.json(rows[0])
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.delete('/api/teams/:id', async (req, res) => {
  const { id } = req.params
  try {
    await pool.query('delete from teams where id = $1', [id])
    res.json({ ok: true })
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.get('/api/teams/:teamId/workers', async (req, res) => {
  const { teamId } = req.params
  try {
    const { rows } = await pool.query(
      'select id, team_id, name, emp_number, role from workers where team_id = $1 order by name asc',
      [teamId]
    )
    res.json(rows)
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.get('/api/workers/by-emp', async (req, res) => {
  const teamId = String(req.query.teamId || '')
  const emp = String(req.query.emp || '')
  try {
    const { rows } = await pool.query(
      'select id, team_id, name, emp_number, role from workers where team_id = $1 and emp_number = $2',
      [teamId, emp]
    )
    res.json({ worker: rows[0] || null })
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.post('/api/workers', async (req, res) => {
  const { id, team_id, name, emp_number, role } = req.body || {}
  if (!team_id || !name || !emp_number || !role) {
    return res.status(400).send('team_id, name, emp_number, role are required')
  }
  const wid = id || randomUUID()
  try {
    const { rows } = await pool.query(
      `insert into workers (id, team_id, name, emp_number, role)
       values ($1, $2, $3, $4, $5)
       on conflict (id) do update
         set team_id = excluded.team_id,
             name = excluded.name,
             emp_number = excluded.emp_number,
             role = excluded.role
       returning id, team_id, name, emp_number, role`,
      [wid, team_id, name, emp_number, role]
    )
    res.json(rows[0])
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.delete('/api/workers/:id', async (req, res) => {
  const { id } = req.params
  try {
    await pool.query('delete from workers where id = $1', [id])
    res.json({ ok: true })
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.post('/api/sessions', async (req, res) => {
  const { teamId, workerId, dateISO, checkIn } = req.body || {}
  if (!teamId || !workerId || !dateISO || !checkIn) return res.status(400).send('Missing fields')
  const sid = randomUUID()
  try {
    const { rows } = await pool.query(
      `insert into sessions (id, team_id, worker_id, date_iso, check_in, check_out)
       values ($1, $2, $3, $4, $5, null)
       returning id, team_id, worker_id, date_iso, check_in, check_out`,
      [sid, teamId, workerId, dateISO, checkIn]
    )
    res.json(rows[0])
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.post('/api/sessions/complete-open', async (req, res) => {
  const { teamId, workerId, dateISO, checkOut } = req.body || {}
  if (!teamId || !workerId || !dateISO || !checkOut) return res.status(400).send('Missing fields')
  try {
    const { rows } = await pool.query(
      `update sessions
         set check_out = $1
       where id in (
         select id from sessions
         where team_id = $2 and worker_id = $3 and date_iso = $4 and check_out is null
         order by check_in desc
         limit 1
       )
       returning id, team_id, worker_id, date_iso, check_in, check_out`,
      [checkOut, teamId, workerId, dateISO]
    )
    res.json({ session: rows[0] || null })
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.patch('/api/sessions/:id', async (req, res) => {
  const { id } = req.params
  const patch = req.body || {}
  const fields = []
  const values = []
  let i = 1
  for (const k of ['check_in', 'check_out', 'date_iso']) {
    if (k in patch) {
      fields.push(`${k} = $${i++}`)
      values.push(patch[k])
    }
  }
  if (fields.length === 0) return res.status(400).send('No fields to update')
  values.push(id)
  try {
    const { rows } = await pool.query(
      `update sessions set ${fields.join(', ')} where id = $${i} returning id, team_id, worker_id, date_iso, check_in, check_out`,
      values
    )
    res.json(rows[0])
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.delete('/api/sessions/:id', async (req, res) => {
  const { id } = req.params
  try {
    await pool.query('delete from sessions where id = $1', [id])
    res.json({ ok: true })
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.get('/api/sessions', async (req, res) => {
  const teamId = String(req.query.teamId || '')
  const startISO = String(req.query.startISO || '')
  const endISO = String(req.query.endISO || '')
  if (!teamId || !startISO || !endISO) return res.status(400).send('teamId, startISO, endISO are required')
  try {
    const { rows } = await pool.query(
      `select id, team_id, worker_id, date_iso, check_in, check_out
         from sessions
        where team_id = $1
          and date_iso between $2 and $3
        order by date_iso asc, check_in asc`,
      [teamId, startISO, endISO]
    )
    res.json(rows)
  } catch (e) {
    res.status(500).send(String(e))
  }
})

app.listen(PORT, () => {
  console.log(`API server running on http://127.0.0.1:${PORT}`)
})
