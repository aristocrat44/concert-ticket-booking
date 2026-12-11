import { useEffect, useState } from "react";
import { getBookings, type Booking } from "../api";

export function useBookings(user_id: string, intervalMs = 5000) {
  const [bookings, setBookings] = useState<Booking[]>([]);

  const refresh = () =>
    getBookings(user_id)
      .then((data) => setBookings(data))
      .catch(() => {}); // keep showing the old list if one refresh fails

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, intervalMs);
    return () => clearInterval(timer);
  }, []);

  return { bookings, refresh };
}
