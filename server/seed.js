/**
 * Seed the database with sample data for testing.
 * Run: node server/seed.js
 */

import { pool } from './db.js'
import { randomUUID } from 'crypto'

async function seed() {
  console.log('Seeding database with sample data...\n')

  try {
    // Create a sample team
    const teamId = randomUUID()
    await pool.query(
      'INSERT INTO teams (id, name) VALUES ($1, $2)',
      [teamId, 'Pharmacy Staff']
    )
    console.log('✓ Created team: Pharmacy Staff')

    // Create sample workers
    const workers = [
      { name: 'Dr. Ahmed', emp_number: '1001', role: 'DR' },
      { name: 'Sara (Assistant)', emp_number: '1002', role: 'Assistant' },
      { name: 'Omar (Delivery)', emp_number: '1003', role: 'Delivery' },
    ]

    for (const worker of workers) {
      const workerId = randomUUID()
      await pool.query(
        'INSERT INTO workers (id, team_id, name, emp_number, role) VALUES ($1, $2, $3, $4, $5)',
        [workerId, teamId, worker.name, worker.emp_number, worker.role]
      )
      console.log(`✓ Created worker: ${worker.name} (${worker.emp_number})`)
    }

    console.log('\n✓ Seeding completed successfully!')
    console.log('\nYou can now start the application:')
    console.log('  npm run server    (in one terminal)')
    console.log('  npm run dev       (in another terminal)')

    await pool.end()
    process.exit(0)
  } catch (error) {
    console.error('✗ Seeding failed:', error.message)
    
    if (error.code === '23505') {
      console.error('\nData already exists. To re-seed, first clear the database:')
      console.error('  psql -U postgres -d attendance -c "TRUNCATE teams, workers, sessions CASCADE"')
    }
    
    await pool.end()
    process.exit(1)
  }
}

seed()
