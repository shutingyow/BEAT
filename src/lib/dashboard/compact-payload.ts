import type { DashboardPayload } from "@/lib/data/types";

interface CompactOptions {
  maxMetrics?: number;
  maxCharts?: number;
  maxChartPoints?: number;
  maxTables?: number;
  maxTableRows?: number;
}

export function compactDashboardPayload(
  payload: DashboardPayload,
  options: CompactOptions = {},
): DashboardPayload {
  const {
    maxMetrics = 6,
    maxCharts = 2,
    maxChartPoints = 10,
    maxTables = 1,
    maxTableRows = 10,
  } = options;

  return {
    title: payload.title.slice(0, 120),
    subtitle: payload.subtitle?.slice(0, 200),
    persona: payload.persona,
    generatedAt: payload.generatedAt,
    provenance: payload.provenance,
    metrics: payload.metrics?.slice(0, maxMetrics),
    charts: payload.charts?.slice(0, maxCharts).map((chart) => ({
      title: chart.title.slice(0, 80),
      type: chart.type,
      xKey: chart.xKey,
      data: chart.data.slice(0, maxChartPoints),
      series: chart.series.map((s) => ({
        key: s.key,
        label: s.label.slice(0, 24),
        color: s.color,
      })),
    })),
    tables: payload.tables?.slice(0, maxTables).map((table) => ({
      title: table.title.slice(0, 80),
      columns: table.columns,
      rows: table.rows.slice(0, maxTableRows),
    })),
  };
}
