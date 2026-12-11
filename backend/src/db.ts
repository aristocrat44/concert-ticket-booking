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

// Rollback if any issue occurs during a transaction.
export const withTransaction = async <T>(
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
