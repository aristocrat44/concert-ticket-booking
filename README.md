# concert-ticket-booking

## TechKraft Assignment

### Architecture Summary

- I took Brixton Academy concert venue as reference and made architecture decision accordingly. The total seating capacity is true but the tiers are just an assumption.
- Max 12 tickets per tier order and all prices are in USD stored in cents to avoid rounding issue.

## Techstack (Monolithic)

- `frontend/` – React Vite
- `backend/` – Node with ExpressJS
- the DB is Postgres.

## Before you start

you'll need these installed:

- Node.js (20 or newer)
- PostgreSQL (14 or newer)
- create DB

```bash
createdb ticket_booking_db
```

- connect DB. Set this in your backend/.env.

```
DB_URL=postgres://YOUR_USERNAME@localhost:5432/ticket_booking_db
PORT=3000
```

## How you start

- go into each folder in separate terminals and run **npm run dev**.
- you should see this in backend terminal

```bash
Database connected!
Check API health at http://localhost:3000/api/health
```

AND

- **Local: http://localhost:5173/** in frontend terminal

then create the table and add the 3 ticket types:

```bash
psql ticket_booking_db -f backend/src/schema.sql
```
