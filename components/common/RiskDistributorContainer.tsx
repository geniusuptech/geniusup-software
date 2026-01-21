import React from "react";
import RiskDistributor from "./RiskDistributor";

export const RiskDistributorContainer: React.FC = () => {
  const [data, setData] = React.useState<number[] | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setLoading(true);
    fetch("/api/risk-distribution")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch risk data");
        return res.json();
      })
      .then((result) => {
        // Expecting: { data: [low, medium, high] }
        setData(result.data);
        setError(null);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-4">Loading risk distribution...</div>;
  if (error) return <div className="p-4 text-red-500">{error}</div>;

  return <RiskDistributor data={data ?? [0, 0, 0]} />;
};

export default RiskDistributorContainer;