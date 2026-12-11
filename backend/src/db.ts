import pg from "pg";

if (!process.env.DB_URL) {
  throw new Error(
    "DB_URL is missing. Please check if env is working properly.",
  );
}

const pool = new pg.Pool({ connectionString: process.env.DB_URL });

export const connectDB = async (): Promise<void> => {
  try {
    const client = await pool.connect();
    console.info("Database connected!");
    client.release();
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
};

export const query = (text: string, params?: unknown[]) => {
  return pool.query(text, params);
};
