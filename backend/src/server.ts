import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB, query } from "./db.js";
import { createBooking, isBookingError, listBookings } from "./booking.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", async (_req, res) => {
  try {
    await query("SELECT 1");
    res.json({ status: "ok", db: "connected" });
  } catch {
    res.status(503).json({ status: "error", db: "unreachable" });
  }
});

// get all ticket tiers
app.get("/api/tiers", async (_req, res) => {
  try {
    const result = await query(
      `SELECT *
       FROM ticket_tiers
       ORDER BY price_cents DESC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Failed to fetch ticket tiers:", error);
    res.status(500).json({ error: "Could not get ticket tiers" });
  }
});

app.post("/api/bookings", async (req, res) => {
  const idempotency_key = req.header("Idempotency-Key");
  const { user_id, tier_id, quantity } = req.body ?? {};

  if (!idempotency_key) {
    return res.status(400).json({ error: "Idempotency-Key header is missing" });
  }
  if (
    !user_id ||
    typeof tier_id !== "string" ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    return res.status(400).json({
      error: "user_id, tier_id and a quantity of 1 or more are required",
    });
  }

  try {
    const { booking, repeated } = await createBooking({
      user_id,
      idempotency_key,
      tier_id,
      quantity,
    });
    if (booking.status === "FAILED") {
      return res.status(402).json({ error: "Payment failed", booking });
    }
    res.status(repeated ? 200 : 201).json({ booking });
  } catch (error) {
    if (isBookingError(error)) {
      return res.status(error.status).json({ error: error.message });
    }
    console.error("Booking failed:", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.get("/api/bookings", async (req, res) => {
  const user_id = req.query.user_id;
  if (typeof user_id !== "string" || !user_id) {
    return res.status(400).json({ error: "user_id is required" });
  }

  try {
    res.json(await listBookings(user_id));
  } catch (error) {
    console.error("Failed to fetch bookings:", error);
    res.status(500).json({ error: "Could not load your bookings" });
  }
});

const PORT = Number(process.env.PORT ?? 3000);

await connectDB();
app.listen(PORT, () =>
  console.info(`Check API health at http://localhost:${PORT}/api/health`),
);
