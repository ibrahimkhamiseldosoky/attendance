import pg from 'pg'
const { Pool } = pg

function getConfig() {
  return {
    host: process.env.PGHOST || '127.0.0.1',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'attendance',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '12345',
    max: 10,
    idleTimeoutMillis: 30_000,
  }
}

export const pool = new Pool(getConfig())
