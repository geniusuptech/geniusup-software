import React from "react";
import { Chart } from "react-google-charts";

const RISK_LABELS = ["Safe", "At Risk", "Critical"];
const RISK_COLORS = ["#17c39b", "#faa61a", "#f24e4e"];

type RiskDistributorProps = {
  data?: number[]; // [safe, at risk, critical]
};

const getChartData = (data: number[]) => [
  ["Risk", "Students"],
  ...RISK_LABELS.map((label, i) => [label, data[i] || 0]),
];

const getChartOptions = () => ({
  legend: "none",
  pieSliceText: "label",
  title: "Risk Distribution",
  slices: {
    0: { color: RISK_COLORS[0] },
    1: { color: RISK_COLORS[1] },
    2: { color: RISK_COLORS[2] },
  },
  pieStartAngle: 100,
});

const RiskDistributor: React.FC<RiskDistributorProps> = ({ data = [0, 0, 0] }) => (
  <div className="bg-white rounded-xl border border-[#e5eaf2] p-4 min-h-[300px]">
    <Chart
      chartType="PieChart"
      data={getChartData(data)}
      options={getChartOptions()}
      width={"100%"}
      height={"300px"}
    />
    <div className="flex flex-col mt-4">
      {RISK_LABELS.map((label, i) => (
        <div key={label} className="flex items-center mb-2">
          <span
            style={{
              display: "inline-block",
              width: 12,
              height: 12,
              background: RISK_COLORS[i],
              borderRadius: 2,
              marginRight: 8,
            }}
          />
          <span className="text-sm">{label}</span>
        </div>
      ))}
    </div>
  </div>
);

export default RiskDistributor;