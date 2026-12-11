CREATE TABLE IF NOT EXISTS ticket_tiers (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  price_cents INTEGER NOT NULL,  
  total       INTEGER NOT NULL,
  available   INTEGER NOT NULL CHECK (available >= 0) 
);

INSERT INTO ticket_tiers (id, name, price_cents, total, available) VALUES
  ('vip',       'VIP',               10000,  100,  100),
  ('front_row', 'Front Row',          5000,  400,  400),
  ('ga',        'General Admission',  1000, 4421, 4421)
ON CONFLICT (id) DO NOTHING;


-- idempotency_key to prevent double booking
CREATE TABLE IF NOT EXISTS bookings (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          TEXT NOT NULL,
  idempotency_key  TEXT NOT NULL UNIQUE, 
  tier_id          TEXT NOT NULL REFERENCES ticket_tiers(id),
  quantity         INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL,
  total_cents      INTEGER NOT NULL,
  status           TEXT NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'FAILED')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);


CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id, created_at DESC);