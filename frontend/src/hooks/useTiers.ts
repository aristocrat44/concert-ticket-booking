import { useEffect, useState } from "react";
import { getTiers, type Tier } from "../api";

// refresh every 5 seconds
export function useTiers(intervalMs = 5000) {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = () =>
    getTiers()
      .then((data) => {
        setTiers(data);
        setError("");
      })
      .catch((err) => setError(err.message));

  useEffect(() => {
    refresh().finally(() => setLoading(false));
    const timer = setInterval(refresh, intervalMs);
    return () => clearInterval(timer);
  }, []);

  return { tiers, loading, error, refresh };
}
