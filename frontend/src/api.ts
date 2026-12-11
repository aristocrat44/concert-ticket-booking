export type Tier = {
  id: string;
  name: string;
  price_cents: number;
  total: number;
  available: number;
};

export type Booking = {
  id: string;
  tier_id: string;
  quantity: number;
  total_cents: number;
  status: "PENDING" | "CONFIRMED" | "FAILED";
  created_at: string;
};

export type BookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; status: number; error: string };

export async function getTiers(): Promise<Tier[]> {
  const res = await fetch("/api/tiers");
  if (!res.ok) throw new Error("Could not fetch ticket tiers");
  return res.json();
}

export async function getBookings(user_id: string): Promise<Booking[]> {
  const res = await fetch(
    `/api/bookings?user_id=${encodeURIComponent(user_id)}`,
  );
  if (!res.ok) throw new Error("Could not load your bookings");
  return res.json();
}

export async function createBooking(
  user_id: string,
  tier_id: string,
  quantity: number,
  idempotency_key: string,
): Promise<BookingResult> {
  const res = await fetch("/api/bookings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotency_key,
    },
    body: JSON.stringify({ user_id, tier_id, quantity }),
  });
  const data = await res.json();
  if (res.ok) return { ok: true, booking: data.booking };
  return {
    ok: false,
    status: res.status,
    error: data.error ?? "Something went wrong while booking the tickets",
  };
}

export const usdFormatter = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100,
  );
