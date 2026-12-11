import { query, withTransaction } from "./db.js";

export const MAX_PER_TIER = 12;

type BookingError = Error & { status: number };

// Makes an error that also carries an HTTP status code
const bookingError = (status: number, message: string): BookingError =>
  Object.assign(new Error(message), { status });

export const isBookingError = (error: unknown): error is BookingError =>
  error instanceof Error && "status" in error;

// Fake payment, succeeds 80% of the time
const simulatePayment = async (): Promise<boolean> => {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  return Math.random() > 0.2;
};

export const getBooking = async (id: string) => {
  const result = await query(`SELECT * FROM bookings WHERE id = $1`, [id]);
  return result.rows[0];
};

const getBookingByKey = async (key: string) => {
  const result = await query(
    `SELECT * FROM bookings WHERE idempotency_key = $1`,
    [key],
  );
  return result.rows[0];
};

export const createBooking = async (params: {
  user_id: string;
  idempotency_key: string;
  tier_id: string;
  quantity: number;
}) => {
  const { user_id, idempotency_key, tier_id, quantity } = params;

  if (quantity > MAX_PER_TIER) {
    throw bookingError(400, `Max ${MAX_PER_TIER} tickets per order`);
  }

  // Same key, return the same booking.
  const existing = await getBookingByKey(idempotency_key);
  if (existing) return { booking: existing, repeated: true };

  // Start db transaction. Check availability and create the booking.
  let booking_id: string;
  try {
    booking_id = await withTransaction(async (client) => {
      // DOUBLE-BOOKING GUARD.
      const updated = await client.query(
        `UPDATE ticket_tiers
         SET available = available - $2
         WHERE id = $1 AND available >= $2
         RETURNING price_cents`,
        [tier_id, quantity],
      );
      if (updated.rowCount === 0) {
        throw bookingError(409, `Not enough ${tier_id} tickets left`);
      }

      const price_cents: number = updated.rows[0].price_cents;

      const inserted = await client.query(
        `INSERT INTO bookings
           (user_id, idempotency_key, tier_id, quantity, unit_price_cents, total_cents, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')
         RETURNING id`,
        [
          user_id,
          idempotency_key,
          tier_id,
          quantity,
          price_cents,
          price_cents * quantity,
        ],
      );
      return inserted.rows[0].id;
    });
  } catch (error) {
    // transaction is rolled back (booking restored), so we return the winner's booking
    if ((error as { code?: string }).code === "23505") {
      return {
        booking: await getBookingByKey(idempotency_key),
        repeated: true,
      };
    }
    throw error;
  }

  // PAYMENT SIMULATION, where you'd call Stripe
  const paid = await simulatePayment();

  // confirm or rollback
  if (paid) {
    await query(`UPDATE bookings SET status = 'CONFIRMED' WHERE id = $1`, [
      booking_id,
    ]);
  } else {
    await releaseBooking(booking_id);
  }

  return { booking: await getBooking(booking_id), repeated: false };
};

// marks a pending booking as FAILED and rolls back the ticket back to available state
const releaseBooking = async (booking_id: string) => {
  await withTransaction(async (client) => {
    const updated = await client.query(
      `UPDATE bookings SET status = 'FAILED'
       WHERE id = $1 AND status = 'PENDING'
       RETURNING tier_id, quantity`,
      [booking_id],
    );
    if (updated.rowCount === 0) return;

    const { tier_id, quantity } = updated.rows[0];
    await client.query(
      `UPDATE ticket_tiers SET available = available + $2 WHERE id = $1`,
      [tier_id, quantity],
    );
  });
};

export const listBookings = async (user_id: string) => {
  const result = await query(
    `SELECT id, tier_id, quantity, total_cents, status, created_at
     FROM bookings
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 20`,
    [user_id],
  );
  return result.rows;
};
