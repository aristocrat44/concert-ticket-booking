import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB, query } from "./db.js";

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

const PORT = Number(process.env.PORT ?? 3000);

await connectDB();
app.listen(PORT, () =>
  console.info(`Check API health at http://localhost:${PORT}/api/health`),
);
