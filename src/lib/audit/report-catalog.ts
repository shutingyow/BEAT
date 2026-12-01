import type { AuditFreshness, CountryCode, Provenance } from "@/lib/data/types";
import { METRIC_GLOSSARY } from "@/lib/audit/metric-glossary";

type AcronymState = {
  gpbExpanded: boolean;
  gpfsExpanded: boolean;
};

type ReportDescriptor = {
  reportTitle: string;
  description: string;
};

const REPORT_CATALOG: Record<string, ReportDescriptor> = {
  get_business_shape: {
    reportTitle: "Business shape (P&L)",
    description: "PFS income, profit, and cost shape.",
  },
  get_performance_vs_plan: {
    reportTitle: "Performance vs plan",
    description: "ASEAN retail performance against plan.",
  },
  get_wealth_momentum: {
    reportTitle: "Wealth momentum (GPFS)",
    description: "GPFS fees, AUM, and RM productivity trend.",
  },
  get_gpb_wealth: {
    reportTitle: "Wealth performance (GPB)",
    description: "GPB PB and PCG wealth performance.",
  },
  get_deposit_nim: {
    reportTitle: "Deposit NIM",
    description: "Deposit margin and CASA product rates.",
  },
  get_loan_nim: {
    reportTitle: "Loan NIM",
    description: "Loan margin stack by product.",
  },
  get_credit_costs: {
    reportTitle: "Credit costs",
    description: "Credit cost stack and budget variance.",
  },
  get_customer_segments: {
    reportTitle: "Customer segments",
    description: "Segment health, churn, and engagement.",
  },
  get_pricing_insights: {
    reportTitle: "Pricing insights",
    description: "Rate competitiveness, margins, and actions.",
  },
  get_operational_metrics: {
    reportTitle: "Operational efficiency",
    description: "Cost-to-income, channel mix, productivity.",
  },
  get_drilldown: {
    reportTitle: "Focused drill-down",
    description: "Detailed view for a specific topic or market.",
  },
  analyze_plan_variance: {
    reportTitle: "Variance analysis",
    description: "Gap vs plan and lagging contributors.",
  },
  get_root_causes: {
    reportTitle: "Root-cause analysis",
    description: "Drivers behind plan over/under-performance.",
  },
  get_recommended_actions: {
    reportTitle: "Recommended actions",
    description: "Prioritized actions to close performance gaps.",
  },
  get_weekly_narratives: {
    reportTitle: "Market narratives",
    description: "Weekly market context and signals.",
  },
};

const SOURCE_LABELS: Record<string, string> = {
  convex: "PULSE metrics store",
  convex_pfs_facts: "PULSE metrics store",
  convex_asean_proxy: "PULSE metrics store",
};

const FRESHNESS_LABELS: Record<AuditFreshness, string> = {
  authoritative: "Seeded demo data (MY)",
  stub: "Indicative demo data",
  derived: "Computed group rollup",
};

const COUNTRY_LABELS: Record<CountryCode, string> = {
  SG: "Singapore",
  MY: "Malaysia",
  TH: "Thailand",
  ID: "Indonesia",
  VN: "Vietnam",
  GROUP: "Group",
};

function titleCaseWords(input: string): string {
  return input
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((token) =>
      token.length <= 3
        ? token.toUpperCase()
        : token.charAt(0).toUpperCase() + token.slice(1).toLowerCase(),
    )
    .join(" ");
}

function formatPeriod(scope: Provenance["scope"]): string | undefined {
  if (!scope.periodKey && !scope.periodType && !scope.scenario) return undefined;
  const periodBits: string[] = [];
  if (scope.periodType === "ytd") periodBits.push("YTD");
  if (scope.periodType === "month") periodBits.push("Monthly");
  if (scope.periodKey) {
    const [year, month] = scope.periodKey.split("-");
    if (year && month) {
      const date = new Date(Number(year), Number(month) - 1, 1);
      periodBits.push(
        date.toLocaleDateString("en-SG", {
          month: "short",
          year: "numeric",
        }),
      );
    } else {
      periodBits.push(scope.periodKey);
    }
  }
  if (scope.scenario) periodBits.push(scope.scenario);
  return periodBits.join(" ");
}

function formatWealthChannel(scope: Provenance["scope"], state?: AcronymState): string | undefined {
  const channel = scope.wealthChannel;
  if (channel === "gpb") {
    if (state && !state.gpbExpanded) {
      state.gpbExpanded = true;
      return "Global Private Banking (GPB)";
    }
    return "GPB";
  }
  if (channel === "gpfs") {
    if (state && !state.gpfsExpanded) {
      state.gpfsExpanded = true;
      return "Group Personal Financial Services (GPFS)";
    }
    return "GPFS";
  }
  return undefined;
}

function formatSegment(scope: Provenance["scope"]): string | undefined {
  if (!scope.segment) return undefined;
  if (scope.segment === "pfs") return "PFS";
  if (scope.segment === "private_banking") return "Private Banking";
  return "Apex Retail";
}

export function getReportDescriptor(toolName: string): ReportDescriptor {
  return (
    REPORT_CATALOG[toolName] ?? {
      reportTitle: titleCaseWords(toolName.replace(/^get_/, "")),
      description: "Executive report output.",
    }
  );
}

export function getSourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? "PULSE metrics store";
}

export function getFreshnessLabel(freshness: AuditFreshness): string {
  return FRESHNESS_LABELS[freshness];
}

export function formatScope(
  scope: Provenance["scope"],
  options?: { currency?: string; acronymState?: AcronymState },
): string {
  const pieces: string[] = [];
  if (scope.countryCode) pieces.push(COUNTRY_LABELS[scope.countryCode]);
  const segment = formatSegment(scope);
  if (segment) pieces.push(segment);
  const wealth = formatWealthChannel(scope, options?.acronymState);
  if (wealth) pieces.push(wealth);
  if (scope.clientGroup && scope.clientGroup !== "all") {
    pieces.push(scope.clientGroup.toUpperCase());
  }
  const period = formatPeriod(scope);
  if (period) pieces.push(period);
  if (options?.currency) pieces.push(`Currency ${options.currency}`);
  return pieces.length ? pieces.join(" · ") : "Group-wide scope";
}

export function formatMetricKeys(keys: string[]): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const key of keys) {
    if (seen.has(key)) continue;
    seen.add(key);
    labels.push(METRIC_GLOSSARY[key] ?? titleCaseWords(key));
  }
  return labels;
}
