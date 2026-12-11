import { usdFormatter, type Booking, type Tier } from "../api";

const STATUS_LABEL = {
  PENDING: "Processing...",
  CONFIRMED: "Confirmed",
  FAILED: "Failed",
};

type Props = {
  bookings: Booking[];
  tiers: Tier[];
};

export function BookingList({ bookings, tiers }: Props) {
  if (bookings.length === 0) return null;

  const tierName = (id: string) => tiers.find((t) => t.id === id)?.name ?? id;

  return (
    <div className="bookings">
      <h2>Your bookings</h2>
      <table>
        <thead>
          <tr>
            <th>Booking</th>
            <th>Items</th>
            <th>Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>{b.id.slice(0, 8)}</td>
              <td>
                {b.quantity}x {tierName(b.tier_id)}
              </td>
              <td>{usdFormatter(b.total_cents)}</td>
              <td className={`status ${b.status.toLowerCase()}`}>
                <small>
                  <b> {STATUS_LABEL[b.status]}</b>
                </small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
