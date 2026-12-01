"use client";

import type { DashboardChart } from "@/lib/data/types";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const BRAND_BLUE = "#1D4E89";
const BRAND_RED = "#D1495B";
const SERIES_COLORS = [BRAND_BLUE, BRAND_RED, "#4A90A4", "#8B9DAF"];

type ChartPanelProps = DashboardChart;

function chartAxisProps(dataLength: number, xKey: string) {
  return {
    xKey,
    tick: { fontSize: 11, fill: "#5c6b7a" },
    interval: "preserveStartEnd" as const,
    angle: dataLength > 5 ? -25 : 0,
    textAnchor: (dataLength > 5 ? "end" : "middle") as "end" | "middle",
    height: dataLength > 5 ? 50 : 30,
  };
}

export default function ChartPanel({
  title,
  subtitle,
  type,
  data,
  xKey,
  series,
}: ChartPanelProps) {
  const axisProps = chartAxisProps(data.length, xKey);

  return (
    <section className="pulse-card p-4 sm:p-6">
      <h3 className="pulse-section-title mb-4 text-base sm:text-lg">{title}</h3>
      {subtitle && <p className="-mt-2 mb-4 text-xs text-muted">{subtitle}</p>}
      <div className="h-64 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          {type === "line" ? (
            <LineChart
              data={data}
              margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey={axisProps.xKey} {...axisProps} />
              <YAxis tick={{ fontSize: 11, fill: "#5c6b7a" }} width={48} />
              <Tooltip
                contentStyle={{
                  borderRadius: "0.5rem",
                  border: "1px solid #d9e2ec",
                  fontSize: "0.875rem",
                }}
              />
              {series.length > 1 && (
                <Legend wrapperStyle={{ fontSize: "0.8125rem" }} />
              )}
              {series.map((item, index) => (
                <Line
                  key={item.key}
                  type="monotone"
                  dataKey={item.key}
                  name={item.label}
                  stroke={
                    item.color ?? SERIES_COLORS[index % SERIES_COLORS.length]
                  }
                  strokeWidth={2}
                />
              ))}
            </LineChart>
          ) : (
            <BarChart
              data={data}
              margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey={axisProps.xKey} {...axisProps} />
              <YAxis tick={{ fontSize: 11, fill: "#5c6b7a" }} width={48} />
              <Tooltip
                contentStyle={{
                  borderRadius: "0.5rem",
                  border: "1px solid #d9e2ec",
                  fontSize: "0.875rem",
                }}
              />
              {series.length > 1 && (
                <Legend wrapperStyle={{ fontSize: "0.8125rem" }} />
              )}
              {series.map((item, index) => (
                <Bar
                  key={item.key}
                  dataKey={item.key}
                  name={item.label}
                  fill={item.color ?? SERIES_COLORS[index % SERIES_COLORS.length]}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  );
}
