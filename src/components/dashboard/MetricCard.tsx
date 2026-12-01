import type { DashboardMetric } from "@/lib/data/types";

function formatVariance(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

export default function MetricCard({
  label,
  value,
  varianceVsPlan,
}: DashboardMetric) {
  const hasVariance = varianceVsPlan !== undefined && varianceVsPlan !== null;
  const varianceTone = !hasVariance
    ? "text-muted"
    : varianceVsPlan >= 0
      ? "text-brand-blue"
      : "text-brand-red";

  return (
    <article className="pulse-card flex flex-col gap-2 p-5 sm:p-6">
      <p className="text-sm font-medium uppercase tracking-wide text-muted">
        {label}
      </p>
      <p className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        {value}
      </p>
      {hasVariance && (
        <p className={`text-sm font-semibold ${varianceTone}`}>
          {formatVariance(varianceVsPlan)}
          <span className="ml-1 font-normal text-muted">vs plan</span>
        </p>
      )}
    </article>
  );
}
