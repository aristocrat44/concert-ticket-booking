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

## Trade-offs and known gaps

**Tickets are reserved when payment is in progress.**
When the 'Book tickets' button is clicked, the transaction begins and the tickets are reserved while processing. If the payment fails, they go back. This means another user can briefly see "sold out" if the first user's payment later fails.Rather than making other people pay for same reserved tickets, it is a better option to show sold out briefly because we don't know if payment might pass or fail. If it passes, The UI explains it in the error message. The availability refreshes on its own, so the card flips back once payment has failed and the tickets are available again.

**Stuck `PENDING` bookings are not expired yet.**
If the server crashed in the middle of a payment, that booking would stay `PENDING`, show "Processing..." in the UI and keep its tickets held. We can write a cron job to clear these pending tickets to be cleared every 10 minutes or so. QFX Cinemas also does this. Once you reserved a ticket and someone didn't manage to finish the payment. The seats you booked are held reserved for 10-15 minutes and a process runs and clears them out to be available again.

**Availability can be a few seconds out of date.**
The page refreshes every 5 seconds instead of using live updates (websockets or server-sent events would be fair choice). The final check always happens on the server when you book, so a stale number can never cause a double-booking. At worst, the user gets "not enough tickets" message.

**One tier per booking, max 12 tickets.**
This keeps each booking to a single row lock, so there's no multi-row locking and no deadlock handling. Someone who wants VIP and GA makes two orders. The cap of 12 is a constant in the backend and one in the frontend. I would not row lock as it restricts people from buying multiple tier tickets as real world scenario demands it. But i wouldn't remove the limitation of max tickets because no buys dozen of tickets at one. If they want it, they can buy it multiple times. Giving too much privilege for a rare scenario is not a good engineering. Mainly in this case because our tickets are reserved and depends payment result: one can abuse and reserve 100 of tickets and frustrate other buyers.

**Tickets are a counter and not numbered seats.**
Tickets within a tier are interchangeable, so a tier is a number that counts down. If the venue needed seat selection, I'd switch to one row per seat. Again QFX Cinemas does this but in our comparison of thousands of seat, its going to take quite some time to engineer this. I would have a better UI to select the seats as well.

**No real user identity.**
A random id kept in the browser's local storage, as the assignment allows. The consequence is that `GET /api/bookings?user_id=...` trusts whatever id it's given, so anyone who knows an id could read that user's bookings.

**No Refund**
Some buyers might want to refund; they might have miss clicked x number of tickets. To prevent this firstly, I would add a confirmation dialog in the UI. This would prevent 99% of the problem. Now if they really want to refund, which a lot of concert ticket booking systems actually don't, I would have to engineer it through the app because manually refund via payment provider would be a hassle and would cause problem in keeping track of tickets and amount since we need to update the db.

**Price conversion according to geography**
All prices are in USD but some buyers might want to see the actual price in their currency. And they would also want to see the tax, vat and other conversion fees with the payment provider as well. I would add this as well.

**Email notification**
Simply send the user their ticket copy or a QR which we don't have it yet.

## Non-functional requirements

## Availability: how I'd get to 99.99%

Four nines is about 4 minutes of downtime a month.

Right now it's one server and one database on one machine, so either one dying takes everything down. That's maybe one or two nines. To counter this I would:

**Run more than one of everything.** Three backend servers behind a load balancer instead of one. The load balancer already has `/api/health` to check against, which tells it whether a server can reach the database and it stops sending traffic to any server that fails. For Postgres, a primary plus a standby clone with automatic switch if the primary dies. I haven't looked into this but I read that Postgres does this out of the box.

**Rolling deploys through CI/CD.** Deploys are a common cause of downtime. Instead of restarting everything at once, replace servers one at a time: take one out of the load balancer -> update it -> wait for its health check to pass -> put it back and repeat. If the new version fails its health check, stop and the old servers keep serving.

**Alerting.** Knowing something broke is half of it. Say we are using AWS; CloudWatch alarms on error rate, p95 latency and database connections which we can send to a Slack channel through a webhook. "The process is running" isn't enough, since a server returning 500s is still an outage. For every minor issue, we can catch it via alert.

**Multi-region.** Reads are easy: a CDN for the frontend and read replicas elsewhere. Writes are not, because stock is a single counter and two regions both selling tickets causes double-booking. Keeping both in sync and updated all the time, I'd keep one main write region and fail over to another, accepting a few minutes of downtime although the downtime might be minutes.

## Scale: 1M daily users, 50k at peak

**Fix the polling first.** Right now every open page asks for the tiers and its bookings every 5 seconds. At 50k users that's roughly 20,000 requests a second and almost all of them asking the same question and getting the same answer. So:

- Cache the tiers API for a few seconds in Redis, so 20,000 people refreshing don't become 20,000 database queries. A slightly stale number on screen is harmless, because the database checks the real count when you book, not the cached one. Worst case you click Book and are told the tickets just went.
- Only poll (revalidate) the bookings list while a booking is actually pending and stop once it's settled and push updates instead of polling (server-sent events), so the server talks only when a number changes.

**Add servers.** The backend keeps nothing in memory, so scaling it is just running more copies behind the load balancer and adding more when traffic rises. Reads can go to Postgres read replicas and bookings to the primary. A connection pooler (PgBouncer) will do the trick.

**One row to write.** It is the single source of truth and helps double-booking. But during peak hour the problem is we can support few hundred booking a second. If 10,000 users try to book it at once, we must have something like a waiting room where we show time and their wait number. A lot of manual offices do this and there is no harm but it is going to annoy few crazy fans.

## Performance: p95 under 500ms

**CDN**

- We can keep copies of our React Bundle and Files in CDN and help reduce latency to globally far buyers.

**Background payment processing.** Right now the booking request waits the full 2 seconds for the simulated payment before responding, which blows the 500ms target. The fix is to respond as soon as the tickets are reserved, which takes a few ms and let the payment finish in the background. The user gets an immediate "tickets reserved, payment processing" and the booking sits in `PENDING`. When it resolves, the row turns Confirmed or Failed with a "payment didn't go through" message and the tickets go back into the count. The UI already works this way, since the bookings list polls and updates the status on its own, so this is just moving the payment call out of the request.
