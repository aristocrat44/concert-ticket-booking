import { useRef, useState } from "react";
import { createBooking, usdFormatter, type Tier } from "./api";
import toast, { Toaster } from "react-hot-toast";
import { Card } from "./components/card";
import { Checkout } from "./components/checkout";
import { useTiers } from "./hooks/useTiers";
import { useBookings } from "./hooks/useBookings";
import { BookingList } from "./components/booking-list";

const MAX_PER_ORDER = 12;

const getUserId = () => {
  let id = localStorage.getItem("user_id");
  if (!id) {
    id = `user-${crypto.randomUUID().slice(0, 8)}`;
    localStorage.setItem("user_id", id);
  }
  return id;
};

function App() {
  const [user_id] = useState(getUserId);

  const { tiers, loading, error, refresh } = useTiers();

  const { bookings, refresh: refreshBookings } = useBookings(user_id);

  const [selectedId, setSelectedId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // one key per booking attempt
  const idempotencyKey = useRef<string | null>(null);

  const selected = tiers.find((t) => t.id === selectedId);
  const max = selected ? Math.min(MAX_PER_ORDER, selected.available) : 0;
  const qty = Math.min(quantity, max);

  const selectTier = (tier: Tier) => {
    if (tier.available === 0 || submitting) return;
    idempotencyKey.current = null; // a different booking needs a new key
    setSelectedId(tier.id);
    setQuantity(0);
  };

  const changeQuantity = (next: number) => {
    idempotencyKey.current = null;
    setQuantity(Math.max(0, Math.min(max, next)));
  };

  const handleBook = async () => {
    if (!selected || qty < 1 || submitting) return;
    setSubmitting(true);
    idempotencyKey.current ??= crypto.randomUUID();

    try {
      const result = await createBooking(
        user_id,
        selected.id,
        qty,
        idempotencyKey.current,
      );
      idempotencyKey.current = null; // the next click is a new booking

      if (result.ok) {
        toast.success(
          `Booked! ${qty} × ${selected.name} for ${usdFormatter(result.booking.total_cents)}.`,
        );
        setQuantity(1);
      } else if (result.status === 409) {
        toast.error(
          `${result.error}. Already booked, pending payment, so try again in a moment.`,
          { duration: 6000 },
        );
      } else if (result.status === 402) {
        toast.error("Payment failed, you weren't charged. Please try again.", {
          duration: 5000,
        });
      } else {
        toast.error(result.error);
      }
    } catch {
      // network dropped: retrying is safe.
      toast.error(
        "We couldn't confirm your booking. Press Book again to retry, you won't be charged twice.",
        { duration: 6000 },
      );
    } finally {
      setSubmitting(false);
      refresh(); // show the new stock straight away
      refreshBookings();
    }
  };

  return (
    <div className="page">
      <Toaster position="top-center" />

      <h1>O2 Academy Brixton, London</h1>
      <p className="subtitle">Prices in USD</p>

      {loading && <p>Loading tickets...</p>}
      {error && <p className="error">{error}</p>}

      <div className="tiers">
        {tiers.map((tier) => (
          <Card
            key={tier.id}
            tier={tier}
            selected={tier.id === selectedId}
            onSelect={selectTier}
          />
        ))}
      </div>

      {selected && (
        <Checkout
          tier={selected}
          quantity={qty}
          max={max}
          submitting={submitting}
          onChangeQuantity={changeQuantity}
          onBook={handleBook}
        />
      )}
      <BookingList bookings={bookings} tiers={tiers} />
    </div>
  );
}

export default App;
