# Attendance Tracking System

A full-stack attendance tracking application for pharmacy staff with real-time check-in/check-out functionality, built with React, TypeScript, Zustand, Express, and PostgreSQL.

## Features

- **Team Management**: Create and manage multiple teams/branches
- **Worker Management**: Add workers with employee numbers and roles (Doctor, Assistant, Delivery)
- **Self-Service Check-In/Out**: Workers can check in/out using their employee number
- **Admin Dashboard**: View and manage attendance records
- **Multi-Session Support**: Track multiple check-in/out sessions per day
- **Real-Time Sync**: All data syncs with PostgreSQL database
- **Responsive UI**: Built with Tailwind CSS and Radix UI components

## Tech Stack

### Frontend
- React 18 with TypeScript
- Zustand for state management
- React Router for navigation
- Tailwind CSS + Radix UI for styling
- date-fns for date handling
- Recharts for data visualization

### Backend
- Node.js with Express
- PostgreSQL with pg driver
- RESTful API architecture
- CORS enabled for cross-origin requests

## Quick Start

### 1. Prerequisites

- Node.js v18+
- PostgreSQL v12+
- npm or yarn

### 2. Database Setup

```bash
# Create database
psql -U postgres -c "CREATE DATABASE attendance"

# Apply schema
psql -U postgres -d attendance -f server/schema.sql

# (Optional) Seed with sample data
npm run seed
```

### 3. Configuration

Copy `.env.example` to `.env` and configure:

```env
PGHOST=127.0.0.1
PGPORT=5432
PGDATABASE=attendance
PGUSER=postgres
PGPASSWORD=your_password
PORT=4000
VITE_API_BASE=http://127.0.0.1:4000
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Run the Application

**Terminal 1 - Backend:**
```bash
npm run server
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

Open your browser to the URL shown (typically `http://localhost:8000`).

## Project Structure

```
├── server/
│   ├── index.js          # Express API server
│   ├── db.js             # PostgreSQL connection pool
│   ├── schema.sql        # Database schema
│   ├── testdb.js         # Database connection test
│   └── seed.js           # Sample data seeder
├── src/
│   ├── components/       # React components
│   ├── pages/            # Page components
│   ├── store/            # Zustand stores
│   │   └── attendance.ts # Main attendance store
│   ├── services/         # API client services
│   │   ├── supabaseClient.ts  # HTTP client
│   │   └── pharmacyDb.ts      # Database operations
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utility functions
│   ├── App.tsx           # Root component
│   └── main.tsx          # Entry point
├── .env.example          # Environment variables template
├── package.json          # Dependencies and scripts
├── SETUP.md              # Detailed setup guide
└── README.md             # This file
```

## API Endpoints

### Teams
- `GET /api/teams` - List all teams
- `POST /api/teams` - Create/update team
- `DELETE /api/teams/:id` - Delete team

### Workers
- `GET /api/teams/:teamId/workers` - List workers in team
- `GET /api/workers/by-emp?teamId=&emp=` - Find worker by employee number
- `POST /api/workers` - Create/update worker
- `DELETE /api/workers/:id` - Delete worker

### Sessions
- `GET /api/sessions?teamId=&startISO=&endISO=` - Get sessions in date range
- `POST /api/sessions` - Create new session (check-in)
- `POST /api/sessions/complete-open` - Complete open session (check-out)
- `PATCH /api/sessions/:id` - Update session
- `DELETE /api/sessions/:id` - Delete session

### Health
- `GET /api/health` - API health check

## Database Schema

### teams
- `id` (UUID, PK)
- `name` (TEXT)

### workers
- `id` (UUID, PK)
- `team_id` (UUID, FK → teams)
- `name` (TEXT)
- `emp_number` (TEXT)
- `role` (TEXT: 'DR', 'Assistant', 'Delivery')
- UNIQUE constraint on (team_id, emp_number)

### sessions
- `id` (UUID, PK)
- `team_id` (UUID, FK → teams)
- `worker_id` (UUID, FK → workers)
- `date_iso` (DATE)
- `check_in` (TIMESTAMPTZ)
- `check_out` (TIMESTAMPTZ, nullable)
- `created_at` (TIMESTAMPTZ)

## Scripts

- `npm run dev` - Start frontend dev server
- `npm run build` - Build for production
- `npm run server` - Start backend API server
- `npm run test:db` - Test database connection
- `npm run seed` - Seed database with sample data

## Development

### Adding a New Feature

1. **Backend**: Add endpoint in `server/index.js`
2. **Service**: Add API call in `src/services/pharmacyDb.ts`
3. **Store**: Add action in `src/store/attendance.ts`
4. **UI**: Create/update component in `src/components/` or `src/pages/`

### State Management

The app uses Zustand with persistence. The store automatically:
- Syncs local state with PostgreSQL
- Handles optimistic updates
- Falls back to local-only mode if API is unavailable

### Database Migrations

When modifying the schema:
1. Update `server/schema.sql`
2. Create a migration script if needed
3. Test with a fresh database
4. Update seed script if necessary

## Troubleshooting

### Database Connection Issues

```bash
# Test connection
npm run test:db

# Check PostgreSQL is running
pg_isready

# Verify database exists
psql -U postgres -l
```

### API Not Responding

1. Check backend is running: `npm run server`
2. Verify port 4000 is not in use
3. Check `.env` configuration
4. Look for errors in backend terminal

### Frontend Not Loading Data

1. Open browser console (F12)
2. Check for CORS errors
3. Verify `VITE_API_BASE` in `.env`
4. Ensure backend is running and healthy

### "Relation does not exist" Error

Run the schema:
```bash
psql -U postgres -d attendance -f server/schema.sql
```

## Production Deployment

### Backend

1. Set environment variables on your server
2. Use a process manager (PM2, systemd)
3. Enable SSL/TLS
4. Configure connection pooling
5. Set up database backups

### Frontend

1. Build: `npm run build`
2. Serve `dist/` folder with nginx/Apache
3. Configure reverse proxy to backend
4. Enable HTTPS

### Database

1. Use managed PostgreSQL (AWS RDS, DigitalOcean, etc.)
2. Enable automated backups
3. Set up monitoring
4. Configure connection limits

## Security Considerations

- Use strong PostgreSQL passwords
- Enable SSL for database connections in production
- Implement authentication/authorization
- Validate all user inputs
- Use prepared statements (already implemented)
- Enable HTTPS in production
- Set up rate limiting

## License

MIT

## Support

For issues and questions:
1. Check `SETUP.md` for detailed setup instructions
2. Run `npm run test:db` to diagnose database issues
3. Check browser console and backend logs for errors

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

Built with ❤️ for pharmacy staff management
