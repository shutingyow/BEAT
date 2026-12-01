import ChartPanel from "@/components/dashboard/ChartPanel";
import DataTable from "@/components/dashboard/DataTable";
import MetricCard from "@/components/dashboard/MetricCard";
import BeatHeader from "@/components/dashboard/BeatHeader";
import { PERSONAS } from "@/config/personas";
import { formatMetricKeys, getFreshnessLabel } from "@/lib/audit/report-catalog";
import type { DashboardPayload } from "@/lib/data/types";
import Link from "next/link";

interface DashboardViewProps {
  payload: DashboardPayload;
}

export function DashboardExpiredView() {
  return (
    <div className="flex min-h-full flex-col">
      <BeatHeader />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="beat-card w-full p-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-red">
            Link unavailable
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">
            This dashboard has expired or does not exist
          </h1>
          <p className="mt-3 text-muted">
            Dashboard links are valid for 24 hours. Request a fresh view from
            BEAT on Telegram.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-md bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:opacity-90"
          >
            Return to BEAT
          </Link>
        </div>
      </main>
    </div>
  );
}

export default function DashboardView({ payload }: DashboardViewProps) {
  const persona = PERSONAS[payload.persona];
  const generatedAt = new Date(payload.generatedAt).toLocaleString("en-SG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const hasSections =
    Boolean(payload.metrics?.length) ||
    Boolean(payload.charts?.length) ||
    Boolean(payload.tables?.length);
  const headerMetricKeys = payload.provenance
    ? formatMetricKeys([...new Set(payload.provenance.flatMap((entry) => entry.metricKeys))])
    : [];
  const headerFreshness = payload.provenance
    ? [...new Set(payload.provenance.map((entry) => getFreshnessLabel(entry.freshness)))]
    : [];
  const headerAsOf = payload.provenance
    ? [...new Set(payload.provenance.map((entry) => entry.asOf))]
    : [];

  return (
    <div className="flex min-h-full flex-col">
      <BeatHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-8">
          <p className="text-sm font-medium text-muted">
            {persona.title} · {persona.name}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground sm:text-3xl">
            {payload.title}
          </h1>
          {payload.subtitle && (
            <p className="mt-2 max-w-3xl text-base text-muted">
              {payload.subtitle}
            </p>
          )}
          <p className="mt-3 text-xs text-muted">Generated {generatedAt}</p>
          {payload.provenance && payload.provenance.length > 0 && (
            <p className="mt-2 text-xs text-muted">
              Data lineage: metrics {headerMetricKeys.slice(0, 8).join(", ")}
              {headerMetricKeys.length > 8 ? ` (+${headerMetricKeys.length - 8} more)` : ""} ·
              freshness {headerFreshness.join("/")} · as-of {headerAsOf.join("/")}
            </p>
          )}
        </div>

        {payload.metrics && payload.metrics.length > 0 && (
          <section className="mb-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {payload.metrics.map((metric) => (
                <MetricCard key={metric.label} {...metric} />
              ))}
            </div>
          </section>
        )}

        {payload.charts && payload.charts.length > 0 && (
          <section className="mb-8 grid gap-6 lg:grid-cols-2">
            {payload.charts.map((chart) => (
              <ChartPanel key={chart.title} {...chart} />
            ))}
          </section>
        )}

        {payload.tables && payload.tables.length > 0 && (
          <section className="grid gap-6">
            {payload.tables.map((table) => (
              <DataTable key={table.title} {...table} />
            ))}
          </section>
        )}

        {!hasSections && (
          <section className="beat-card p-6 text-sm text-muted">
            This dashboard link is valid, but no sections were generated. Request a
            refreshed dashboard with a clearer scope (for example: &quot;Singapore Personal Banking
            performance dashboard&quot;).
          </section>
        )}
      </main>
    </div>
  );
}
