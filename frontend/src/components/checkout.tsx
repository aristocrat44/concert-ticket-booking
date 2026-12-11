import { usdFormatter, type Tier } from "../api";

type Props = {
  tier: Tier;
  quantity: number;
  max: number;
  submitting: boolean;
  onChangeQuantity: (next: number) => void;
  onBook: () => void;
};

export function Checkout({
  tier,
  quantity,
  max,
  submitting,
  onChangeQuantity,
  onBook,
}: Props) {
  return (
    <div className="checkout">
      <div className="qty">
        <button
          onClick={() => onChangeQuantity(quantity - 1)}
          disabled={submitting || quantity <= 1}
        >
          -
        </button>
        <span>{quantity}</span>
        <button
          onClick={() => onChangeQuantity(quantity + 1)}
          disabled={submitting || quantity >= max}
        >
          +
        </button>
      </div>

      <p className="total">
        {quantity} × {tier.name} ={" "}
        <strong>{usdFormatter(tier.price_cents * quantity)}</strong>
      </p>

      <button
        className="book"
        onClick={onBook}
        disabled={submitting || quantity <= 0}
      >
        {submitting ? "Processing..." : "Book tickets"}
      </button>
    </div>
  );
}
