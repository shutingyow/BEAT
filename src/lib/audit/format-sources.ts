import type { Provenance, ToolCallAudit } from "@/lib/data/types";
import {
  formatMetricKeys,
  formatScope,
  getFreshnessLabel,
  getReportDescriptor,
  getSourceLabel,
} from "@/lib/audit/report-catalog";

export function formatSourcesForExecutive(
  provenance: Provenance[],
  _toolCalls?: ToolCallAudit[],
): string {
  if (!provenance.length) {
    return "No prior-turn sources yet. Ask a question first, then run /sources.";
  }

  const acronymState = { gpbExpanded: false, gpfsExpanded: false };
  const blocks = provenance.slice(0, 8).map((entry, index) => {
    const report = getReportDescriptor(entry.toolName);
    const metricLabels = formatMetricKeys(entry.metricKeys);
    const metricsLine =
      metricLabels.length > 8
        ? `${metricLabels.slice(0, 8).join(", ")} (+${metricLabels.length - 8} more)`
        : metricLabels.join(", ");

    return [
      `${index + 1}. ${report.reportTitle}`,
      `   Scope: ${formatScope(entry.scope, { currency: entry.currency, acronymState })}`,
      `   Metrics: ${metricsLine || "Not specified"}`,
      `   Data origin: ${getSourceLabel(entry.source)}`,
      `   Freshness: ${getFreshnessLabel(entry.freshness)} · As-of ${entry.asOf}`,
      `   Why it was used: ${report.description}`,
    ].join("\n");
  });

  return `Sources for your last answer:\n\n${blocks.join("\n\n")}`;
}
