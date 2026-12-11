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