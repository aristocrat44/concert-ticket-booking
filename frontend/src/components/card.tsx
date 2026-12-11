import { usdFormatter, type Tier } from "../api";

type Props = {
  tier: Tier;
  selected: boolean;
  onSelect: (tier: Tier) => void;
};

export function Card({ tier, selected, onSelect }: Props) {
  const soldOut = tier.available === 0;

  return (
    <div
      className={`card ${selected ? "selected" : ""} ${soldOut ? "soldout" : ""}`}
      onClick={() => onSelect(tier)}
    >
      <h2>{tier.name}</h2>
      <p className="price">{usdFormatter(tier.price_cents)}</p>
      <p className="left">
        {soldOut ? "Sold out" : `${tier.available} of ${tier.total} left`}
      </p>
    </div>
  );
}
