import type {
  CountryCode,
  CustomerSegmentsResult,
  DashboardChart,
  DashboardMetric,
  DashboardTable,
  DrilldownResult,
  MetricTriple,
  OperationalMetricsResult,
  PersonalBankingDepositNimResult,
  PersonalBankingMetricFactRow,
  PersonalBankingScopedMetricsResult,
  PerformanceVsPlanResult,
  PricingInsightsResult,
  RootCauseAnalysisResult,
  Provenance,
} from "@/lib/data/types";
import { formatMetricKeys, getFreshnessLabel } from "@/lib/audit/report-catalog";
import { humanizeKey } from "@/lib/data/labels";

const BRAND_BLUE = "#1D4E89";
const BRAND_RED = "#D1495B";
const BRAND_GREY = "#8B9DAF";

export type DashboardSection = {
  metrics?: DashboardMetric[];
  charts?: DashboardChart[];
  tables?: DashboardTable[];
};

function sectionSubtitle(params: {
  period?: string;
  scope: string;
  provenance?: Provenance[];
}): string {
  const entries = params.provenance ?? [];
  const metricKeys = formatMetricKeys(
    [...new Set(entries.flatMap((entry) => entry.metricKeys))],
  );
  const freshness = [...new Set(entries.map((entry) => entry.freshness))];
  const asOf = [...new Set(entries.map((entry) => entry.asOf))];
  return [
    params.period ? `period=${params.period}` : undefined,
    `scope=${params.scope}`,
    metricKeys.length ? `metrics=${metricKeys.slice(0, 8).join(", ")}` : "metrics=n/a",
    freshness.length
      ? `freshness=${freshness.map((value) => getFreshnessLabel(value)).join(" / ")}`
      : "freshness=n/a",
    asOf.length ? `as-of=${asOf.join("/")}` : "as-of=n/a",
  ]
    .filter(Boolean)
    .join(" · ");
}

function withSectionSubtitle(section: DashboardSection, subtitle: string): DashboardSection {
  return {
    metrics: section.metrics,
    charts: section.charts?.map((chart) => ({ ...chart, subtitle })),
    tables: section.tables?.map((table) => ({ ...table, subtitle })),
  };
}

function variancePct(triple: MetricTriple): number {
  if (triple.plan === 0) return 0;
  return ((triple.actual - triple.plan) / triple.plan) * 100;
}

function formatMetricValue(value: number, decimals = 1): string {
  if (Math.abs(value) >= 1000) {
    return value.toLocaleString("en-SG", { maximumFractionDigits: 0 });
  }
  return value.toFixed(decimals);
}

function budgetVariancePct(row: PersonalBankingMetricFactRow): number | undefined {
  if (typeof row.budget !== "number" || row.budget === 0) return undefined;
  return ((row.value - row.budget) / row.budget) * 100;
}

function isGroupRollup(countryCode: CountryCode): boolean {
  return countryCode === "GROUP";
}

const COUNTRY_SCOPE_LABELS: Record<CountryCode, string> = {
  SG: "Singapore",
  MY: "Malaysia",
  TH: "Thailand",
  ID: "Indonesia",
  VN: "Vietnam",
  GROUP: "ASEAN Group rollup",
};

function segmentCoverageNote(
  countryCode: CountryCode,
  clientGroup?: string,
): string {
  if (!clientGroup || clientGroup === "all") return "";
  if (countryCode === "MY") return " — authoritative";
  if (countryCode === "GROUP") return " — SGD consolidated rollup";
  return " — limited coverage (stub)";
}

function personalBankingScopeLabel(
  countryCode: CountryCode,
  clientGroup?: string,
  domain?: string,
): string {
  const market = COUNTRY_SCOPE_LABELS[countryCode] ?? countryCode;
  const segment =
    clientGroup && clientGroup !== "all" ? ` ${humanizeKey(clientGroup)}` : "";
  const topic = domain ? ` ${domain}` : "";
  const coverage = segmentCoverageNote(countryCode, clientGroup);
  return `${market}${segment}${topic}${coverage}`.trim();
}

function currencyContextLabel(countryCode: CountryCode, currency?: string): string {
  if (isGroupRollup(countryCode)) return "SGD (ASEAN Group rollup)";
  return `${currency ?? "LCY"} (${COUNTRY_SCOPE_LABELS[countryCode] ?? countryCode})`;
}

function formatPersonalBankingValue(row: PersonalBankingMetricFactRow): string {
  switch (row.unit) {
    case "pct":
      return `${row.value.toFixed(2)}%`;
    case "bps":
      return `${row.value.toFixed(0)} bps`;
    case "count":
      return row.value.toLocaleString("en-SG", { maximumFractionDigits: 0 });
    case "ratio":
      return row.value.toFixed(2);
    case "lcy_b":
    case "sgd_b":
      return `${row.value.toFixed(1)} B`;
    case "lcy_m":
    case "sgd_m":
      return `${row.value.toFixed(1)} M`;
    default:
      return row.value.toFixed(1);
  }
}

function pickMetricRow(
  rows: PersonalBankingMetricFactRow[],
  metricKeys: string[],
): PersonalBankingMetricFactRow | undefined {
  return rows.find((row) => metricKeys.includes(row.metricKey));
}

export function performanceToDashboardSection(
  result: PerformanceVsPlanResult,
): DashboardSection {
  const countries = result.countries.filter((row) => row.country !== "GROUP");
  const group = result.countries.find((row) => row.country === "GROUP");

  const metrics: DashboardMetric[] = [];

  const headline = group ?? countries[0];
  if (headline) {
    const revenue = headline.metrics.revenue_sgd_m;
    const nii = headline.metrics.nii_sgd_m;
    const labelPrefix = group ? "Group" : headline.country;

    metrics.push({
      label: `${labelPrefix} Revenue (SGD M)`,
      value: formatMetricValue(revenue.actual),
      varianceVsPlan: variancePct(revenue),
    });
    metrics.push({
      label: `${labelPrefix} NII (SGD M)`,
      value: formatMetricValue(nii.actual),
      varianceVsPlan: variancePct(nii),
    });
    metrics.push({
      label: `${labelPrefix} CASA Growth`,
      value: `${headline.metrics.casa_growth_pct.actual.toFixed(1)}%`,
      varianceVsPlan: variancePct(headline.metrics.casa_growth_pct),
    });
  }

  const chartData = (countries.length ? countries : result.countries).filter(
    (row) => row.country !== "GROUP",
  );

  const charts: DashboardChart[] = [
    {
      title: "Revenue vs Plan by Country (SGD M)",
      type: "bar",
      xKey: "country",
      data: chartData.map((row) => ({
        country: row.country,
        actual: row.metrics.revenue_sgd_m.actual,
        plan: row.metrics.revenue_sgd_m.plan,
      })),
      series: [
        { key: "actual", label: "Actual", color: BRAND_BLUE },
        { key: "plan", label: "Plan", color: BRAND_GREY },
      ],
    },
    {
      title: "NII vs Plan by Country (SGD M)",
      type: "bar",
      xKey: "country",
      data: chartData.map((row) => ({
        country: row.country,
        actual: row.metrics.nii_sgd_m.actual,
        plan: row.metrics.nii_sgd_m.plan,
      })),
      series: [
        { key: "actual", label: "Actual", color: BRAND_BLUE },
        { key: "plan", label: "Plan", color: BRAND_GREY },
      ],
    },
  ];

  const table: DashboardTable = {
    title: "ASEAN Country Performance vs Plan",
    columns: [
      { key: "country", label: "Market" },
      { key: "revenue", label: "Revenue (SGD M)" },
      { key: "revVar", label: "Rev vs Plan" },
      { key: "nii", label: "NII (SGD M)" },
      { key: "casa", label: "CASA Growth" },
      { key: "loans", label: "Loan Book Growth" },
    ],
    rows: chartData.map((row) => {
      const rev = row.metrics.revenue_sgd_m;
      return {
        country: row.country,
        revenue: rev.actual.toFixed(1),
        revVar: `${variancePct(rev) >= 0 ? "+" : ""}${variancePct(rev).toFixed(1)}%`,
        nii: row.metrics.nii_sgd_m.actual.toFixed(1),
        casa: `${row.metrics.casa_growth_pct.actual.toFixed(1)}%`,
        loans: `${row.metrics.loan_book_growth_pct.actual.toFixed(1)}%`,
      };
    }),
  };

  return withSectionSubtitle(
    { metrics, charts, tables: [table] },
    sectionSubtitle({
      period: result.period,
      scope: "ASEAN performance",
      provenance: result.provenance,
    }),
  );
}

export function segmentsToDashboardSection(
  result: CustomerSegmentsResult,
): DashboardSection {
  const headlineRows = result.segments.slice(0, 3);
  const metrics: DashboardMetric[] = headlineRows.map((row) => ({
    label: `${row.country} ${row.segment.charAt(0).toUpperCase()}${row.segment.slice(1)} Churn Risk`,
    value: `${row.churnRiskPct.toFixed(1)}%`,
    varianceVsPlan: row.vsPriorPeriodPct,
  }));

  const charts: DashboardChart[] = [
    {
      title: "Digital Adoption by Segment (%)",
      type: "bar",
      xKey: "label",
      data: result.segments.map((row) => ({
        label: `${row.country} ${row.segment}`,
        adoption: row.digitalAdoptionPct,
      })),
      series: [{ key: "adoption", label: "Digital adoption %", color: BRAND_BLUE }],
    },
    {
      title: "NPS by Segment",
      type: "bar",
      xKey: "label",
      data: result.segments.map((row) => ({
        label: `${row.country} ${row.segment}`,
        nps: row.nps,
      })),
      series: [{ key: "nps", label: "NPS", color: BRAND_RED }],
    },
  ];

  const table: DashboardTable = {
    title: "Customer Segment Overview",
    columns: [
      { key: "country", label: "Market" },
      { key: "segment", label: "Segment" },
      { key: "customers", label: "Active Customers" },
      { key: "churn", label: "Churn Risk" },
      { key: "digital", label: "Digital Adoption" },
      { key: "nps", label: "NPS" },
    ],
    rows: result.segments.map((row) => ({
      country: row.country,
      segment: row.segment,
      customers: row.activeCustomers.toLocaleString("en-SG"),
      churn: `${row.churnRiskPct.toFixed(1)}%`,
      digital: `${row.digitalAdoptionPct.toFixed(1)}%`,
      nps: row.nps.toFixed(0),
    })),
  };

  return withSectionSubtitle(
    {
    metrics: metrics.length ? metrics : undefined,
    charts,
    tables: [table],
    },
    sectionSubtitle({
      scope: "Customer segments",
      provenance: result.provenance,
    }),
  );
}

export function pricingToDashboardSection(
  result: PricingInsightsResult,
): DashboardSection {
  const topMargins = [...result.insights]
    .sort((a, b) => b.marginBps - a.marginBps)
    .slice(0, 3);

  const metrics: DashboardMetric[] = topMargins.map((row) => ({
    label: `${row.country} ${row.product.replace(/_/g, " ")} margin`,
    value: `${row.marginBps} bps`,
    varianceVsPlan: row.volumeChangePct,
  }));

  const charts: DashboardChart[] = [
    {
      title: "Our Rate vs Competitor (selected products)",
      type: "bar",
      xKey: "label",
      data: result.insights.slice(0, 10).map((row) => ({
        label: `${row.country} ${row.product.replace(/_/g, " ")}`,
        ourRate: row.ourRate,
        competitor: row.competitorAvg,
      })),
      series: [
        { key: "ourRate", label: "Apex", color: BRAND_BLUE },
        { key: "competitor", label: "Competitor avg", color: BRAND_GREY },
      ],
    },
  ];

  const table: DashboardTable = {
    title: "Dynamic Pricing Insights",
    columns: [
      { key: "country", label: "Market" },
      { key: "product", label: "Product" },
      { key: "ourRate", label: "Our Rate %" },
      { key: "competitor", label: "Competitor %" },
      { key: "margin", label: "Margin (bps)" },
      { key: "volume", label: "Volume Δ%" },
      { key: "recommendation", label: "Recommendation" },
    ],
    rows: result.insights.map((row) => ({
      country: row.country,
      product: row.product.replace(/_/g, " "),
      ourRate: row.ourRate.toFixed(2),
      competitor: row.competitorAvg.toFixed(2),
      margin: row.marginBps,
      volume: `${row.volumeChangePct >= 0 ? "+" : ""}${row.volumeChangePct.toFixed(1)}%`,
      recommendation: row.recommendation,
    })),
  };

  return withSectionSubtitle(
    { metrics, charts, tables: [table] },
    sectionSubtitle({
      scope: "Pricing insights",
      provenance: result.provenance,
    }),
  );
}

export function operationsToDashboardSection(
  result: OperationalMetricsResult,
): DashboardSection {
  const metrics: DashboardMetric[] = result.countries.slice(0, 3).map((row) => ({
    label: `${row.country} Cost-to-Income`,
    value: `${row.costToIncome.toFixed(1)}%`,
    varianceVsPlan:
      row.costToIncomePlan === 0
        ? 0
        : ((row.costToIncome - row.costToIncomePlan) / row.costToIncomePlan) *
          100,
  }));

  const charts: DashboardChart[] = [
    {
      title: "Digital vs Branch Transaction Share",
      type: "bar",
      xKey: "country",
      data: result.countries.map((row) => ({
        country: row.country,
        digital: row.digitalTxnShare,
        branch: row.branchTxnShare,
      })),
      series: [
        { key: "digital", label: "Digital %", color: BRAND_BLUE },
        { key: "branch", label: "Branch %", color: BRAND_GREY },
      ],
    },
  ];

  const table: DashboardTable = {
    title: "Operational Efficiency by Market",
    columns: [
      { key: "country", label: "Market" },
      { key: "cti", label: "Cost-to-Income" },
      { key: "ctiPlan", label: "CTI Plan" },
      { key: "digital", label: "Digital Share" },
      { key: "productivity", label: "Productivity Index" },
    ],
    rows: result.countries.map((row) => ({
      country: row.country,
      cti: `${row.costToIncome.toFixed(1)}%`,
      ctiPlan: `${row.costToIncomePlan.toFixed(1)}%`,
      digital: `${row.digitalTxnShare.toFixed(1)}%`,
      productivity: row.productivityIndex.toFixed(1),
    })),
  };

  return withSectionSubtitle(
    { metrics, charts, tables: [table] },
    sectionSubtitle({
      scope: "Operational efficiency",
      provenance: result.provenance,
    }),
  );
}

export function businessShapeToDashboardSection(
  result: PersonalBankingScopedMetricsResult,
): DashboardSection {
  const incomeKeys = [
    "income_mortgage",
    "income_unsecured_cards",
    "income_deposits",
    "income_wealth",
  ];
  const incomeRows = result.rows.filter((row) => incomeKeys.includes(row.metricKey));
  const totalIncome = pickMetricRow(result.rows, ["income_total"]);
  const netProfit = pickMetricRow(result.rows, ["net_profit"]);
  const cir = pickMetricRow(result.rows, ["cir_pct"]);
  const currencyContext = currencyContextLabel(
    result.countryCode,
    result.rows[0]?.currency,
  );

  const metrics: DashboardMetric[] = [];
  if (totalIncome) {
    metrics.push({
      label: `Total Income (${currencyContext})`,
      value: formatPersonalBankingValue(totalIncome),
      varianceVsPlan: budgetVariancePct(totalIncome),
    });
  }
  if (netProfit) {
    metrics.push({
      label: `Net Profit (${currencyContext})`,
      value: formatPersonalBankingValue(netProfit),
      varianceVsPlan: budgetVariancePct(netProfit),
    });
  }
  if (cir) {
    metrics.push({
      label: "Cost-to-Income Ratio",
      value: formatPersonalBankingValue(cir),
      varianceVsPlan: budgetVariancePct(cir),
    });
  }

  const charts: DashboardChart[] = [];
  if (incomeRows.length) {
    charts.push({
      title: `Business Shape Income Lines (${currencyContext})`,
      type: "bar",
      xKey: "line",
      data: incomeRows.map((row) => ({
        line: row.label,
        actual: row.value,
        budget: row.budget ?? 0,
      })),
      series: [
        { key: "actual", label: "Actual", color: BRAND_BLUE },
        { key: "budget", label: "Budget", color: BRAND_GREY },
      ],
    });
  }

  const tables: DashboardTable[] = [
    {
      title: "Business Shape P&L Snapshot",
      columns: [
        { key: "metric", label: "Metric" },
        { key: "actual", label: "Actual" },
        { key: "budget", label: "Budget" },
        { key: "variance", label: "vs Budget" },
      ],
      rows: result.rows.map((row) => ({
        metric: row.label,
        actual: formatPersonalBankingValue(row),
        budget:
          typeof row.budget === "number"
            ? formatPersonalBankingValue({ ...row, value: row.budget })
            : "-",
        variance:
          typeof budgetVariancePct(row) === "number"
            ? `${budgetVariancePct(row)! >= 0 ? "+" : ""}${budgetVariancePct(row)!.toFixed(1)}%`
            : "-",
      })),
    },
  ];

  return withSectionSubtitle(
    {
    metrics: metrics.length ? metrics : undefined,
    charts: charts.length ? charts : undefined,
    tables,
    },
    sectionSubtitle({
      period: result.periodKey,
      scope: personalBankingScopeLabel(
        result.countryCode,
        result.rows[0]?.clientGroup,
        "business shape",
      ),
      provenance: result.provenance,
    }),
  );
}

export function wealthMomentumToDashboardSection(params: {
  momentum: PersonalBankingScopedMetricsResult;
  wealth: PersonalBankingScopedMetricsResult;
}): DashboardSection {
  const { momentum, wealth } = params;
  const allRows = [...momentum.rows, ...wealth.rows];
  const fees = pickMetricRow(allRows, [
    "affluent_fees_total",
    "emerging_affluent_fees_total",
    "fees_total",
  ]);
  const aum = pickMetricRow(allRows, ["affluent_aum", "aum_total", "affluent_invested_aum"]);
  const rmProductivity = pickMetricRow(allRows, [
    "affluent_revenue_per_rm_tr_k",
    "affluent_revenue_per_rm_txn_k",
  ]);
  const rowClientGroup = wealth.rows[0]?.clientGroup;
  const groupLabel = rowClientGroup ? humanizeKey(rowClientGroup) : "All";
  const currencyContext = currencyContextLabel(
    wealth.countryCode,
    wealth.rows[0]?.currency,
  );

  const metrics: DashboardMetric[] = [];
  if (fees) {
    metrics.push({
      label: `${groupLabel} Wealth Fees (${currencyContext})`,
      value: formatPersonalBankingValue(fees),
      varianceVsPlan: budgetVariancePct(fees),
    });
  }
  if (aum) {
    metrics.push({
      label: `${groupLabel} AUM (${currencyContext})`,
      value: formatPersonalBankingValue(aum),
      varianceVsPlan: budgetVariancePct(aum),
    });
  }
  if (rmProductivity) {
    metrics.push({
      label: `${groupLabel} RM Productivity`,
      value: formatPersonalBankingValue(rmProductivity),
      varianceVsPlan: budgetVariancePct(rmProductivity),
    });
  }

  const feeBreakdown = wealth.rows.filter((row) =>
    /fees|transactional|recurring/i.test(row.metricKey),
  );
  const charts: DashboardChart[] = feeBreakdown.length
    ? [
        {
          title: `Wealth Fees Momentum (${groupLabel})`,
          type: "bar",
          xKey: "metric",
          data: feeBreakdown.map((row) => ({
            metric: row.label,
            actual: row.value,
            budget: row.budget ?? 0,
          })),
          series: [
            { key: "actual", label: "Actual", color: BRAND_BLUE },
            { key: "budget", label: "Budget", color: BRAND_GREY },
          ],
        },
      ]
    : [];

  const table: DashboardTable = {
    title: `Wealth Momentum Detail (${groupLabel})`,
    columns: [
      { key: "metric", label: "Metric" },
      { key: "actual", label: "Actual" },
      { key: "budget", label: "Budget" },
      { key: "variance", label: "vs Budget" },
    ],
    rows: wealth.rows.map((row) => ({
      metric: row.label,
      actual: formatPersonalBankingValue(row),
      budget:
        typeof row.budget === "number"
          ? formatPersonalBankingValue({ ...row, value: row.budget })
          : "-",
      variance:
        typeof budgetVariancePct(row) === "number"
          ? `${budgetVariancePct(row)! >= 0 ? "+" : ""}${budgetVariancePct(row)!.toFixed(1)}%`
          : "-",
    })),
  };

  return withSectionSubtitle(
    {
    metrics: metrics.length ? metrics : undefined,
    charts: charts.length ? charts : undefined,
    tables: [table],
    },
    sectionSubtitle({
      period: wealth.periodKey,
      scope: personalBankingScopeLabel(
        wealth.countryCode,
        wealth.rows[0]?.clientGroup ?? momentum.rows[0]?.clientGroup,
        "wealth momentum",
      ),
      provenance: [...(momentum.provenance ?? []), ...(wealth.provenance ?? [])],
    }),
  );
}

export function casaGrowthToDashboardSection(params: {
  momentum: PersonalBankingScopedMetricsResult;
  performance?: PerformanceVsPlanResult;
}): DashboardSection {
  const { momentum, performance } = params;
  const rows = momentum.rows;
  const depositsTotal = pickMetricRow(rows, ["deposits_total"]);
  const depositsCasa = pickMetricRow(rows, ["deposits_casa"]);
  const depositsCasaPct = pickMetricRow(rows, ["deposits_casa_pct"]);
  const currencyContext = currencyContextLabel(
    momentum.countryCode,
    momentum.rows[0]?.currency,
  );

  const metrics: DashboardMetric[] = [];
  if (depositsTotal) {
    metrics.push({
      label: `Total Deposits (${currencyContext})`,
      value: formatPersonalBankingValue(depositsTotal),
      varianceVsPlan: budgetVariancePct(depositsTotal),
    });
  }
  if (depositsCasa) {
    metrics.push({
      label: `CASA Deposits (${currencyContext})`,
      value: formatPersonalBankingValue(depositsCasa),
      varianceVsPlan: budgetVariancePct(depositsCasa),
    });
  }
  if (depositsCasaPct) {
    metrics.push({
      label: "CASA Mix",
      value: formatPersonalBankingValue(depositsCasaPct),
      varianceVsPlan: budgetVariancePct(depositsCasaPct),
    });
  }
  if (performance) {
    const group = performance.countries.find((country) => country.country === "GROUP");
    const scoped = group ?? performance.countries[0];
    if (scoped) {
      metrics.push({
        label: "CASA Growth vs Plan (performance view)",
        value: `${scoped.metrics.casa_growth_pct.actual.toFixed(1)}%`,
        varianceVsPlan: variancePct(scoped.metrics.casa_growth_pct),
      });
    }
  }

  const casaRows = rows.filter((row) =>
    ["deposits_total", "deposits_casa", "deposits_casa_pct"].includes(row.metricKey),
  );
  const charts: DashboardChart[] = casaRows.length
    ? [
        {
          title: `CASA Momentum Stack (${currencyContext})`,
          type: "bar",
          xKey: "metric",
          data: casaRows.map((row) => ({
            metric: row.label,
            actual: row.value,
            budget: row.budget ?? 0,
          })),
          series: [
            { key: "actual", label: "Actual", color: BRAND_BLUE },
            { key: "budget", label: "Budget", color: BRAND_GREY },
          ],
        },
      ]
    : [];

  const tables: DashboardTable[] = casaRows.length
    ? [
        {
          title: "CASA Growth Detail",
          columns: [
            { key: "metric", label: "Metric" },
            { key: "actual", label: "Actual" },
            { key: "budget", label: "Budget" },
            { key: "variance", label: "vs Budget" },
          ],
          rows: casaRows.map((row) => ({
            metric: row.label,
            actual: formatPersonalBankingValue(row),
            budget:
              typeof row.budget === "number"
                ? formatPersonalBankingValue({ ...row, value: row.budget })
                : "-",
            variance:
              typeof budgetVariancePct(row) === "number"
                ? `${budgetVariancePct(row)! >= 0 ? "+" : ""}${budgetVariancePct(row)!.toFixed(1)}%`
                : "-",
          })),
        },
      ]
    : [];

  return withSectionSubtitle(
    {
      metrics: metrics.length ? metrics : undefined,
      charts: charts.length ? charts : undefined,
      tables: tables.length ? tables : undefined,
    },
    sectionSubtitle({
      period: momentum.periodKey,
      scope: personalBankingScopeLabel(
        momentum.countryCode,
        momentum.rows[0]?.clientGroup,
        "CASA growth",
      ),
      provenance: momentum.provenance,
    }),
  );
}

export function depositNimToDashboardSection(
  result: PersonalBankingDepositNimResult,
): DashboardSection {
  const currencyContext = currencyContextLabel(
    result.countryCode,
    result.headline[0]?.currency,
  );
  const charts: DashboardChart[] = result.headline.length
    ? [
        {
          title: `Deposit NIM Stack (${currencyContext})`,
          type: "bar",
          xKey: "metric",
          data: result.headline.map((row) => ({
            metric: row.label,
            value: row.value,
          })),
          series: [{ key: "value", label: "Rate %", color: BRAND_BLUE }],
        },
      ]
    : [];

  const tables: DashboardTable[] = [];
  if (result.casaProductRates.length) {
    tables.push({
      title: "CASA Product Rate Detail",
      columns: [
        { key: "product", label: "Product" },
        { key: "rate", label: "Rate" },
      ],
      rows: result.casaProductRates.map((row) => ({
        product: row.label,
        rate: formatPersonalBankingValue(row),
      })),
    });
  }

  return withSectionSubtitle(
    {
    metrics: result.headline.slice(0, 3).map((row) => ({
      label: row.label,
      value: formatPersonalBankingValue(row),
      varianceVsPlan: budgetVariancePct(row),
    })),
    charts: charts.length ? charts : undefined,
    tables: tables.length ? tables : undefined,
    },
    sectionSubtitle({
      period: result.periodKey,
      scope: personalBankingScopeLabel(
        result.countryCode,
        result.headline[0]?.clientGroup,
        "deposit NIM",
      ),
      provenance: result.provenance,
    }),
  );
}

export function loanNimToDashboardSection(
  result: PersonalBankingScopedMetricsResult,
): DashboardSection {
  const rows = result.rows.filter((row) => /loan_nim_/i.test(row.metricKey));
  const total = pickMetricRow(rows, ["loan_nim_total_pct"]);
  return withSectionSubtitle(
    {
    metrics: total
      ? [
          {
            label: "Loan NIM - Total",
            value: formatPersonalBankingValue(total),
            varianceVsPlan: budgetVariancePct(total),
          },
        ]
      : undefined,
    charts: rows.length
      ? [
          {
            title: "Loan NIM by Product",
            type: "bar",
            xKey: "product",
            data: rows.map((row) => ({
              product: row.label.replace(/^Loan NIM -\s*/i, ""),
              nim: row.value,
            })),
            series: [{ key: "nim", label: "NIM %", color: BRAND_BLUE }],
          },
        ]
      : undefined,
    },
    sectionSubtitle({
      period: result.periodKey,
      scope: personalBankingScopeLabel(result.countryCode, result.rows[0]?.clientGroup, "loan NIM"),
      provenance: result.provenance,
    }),
  );
}

export function creditCostsToDashboardSection(
  result: PersonalBankingScopedMetricsResult,
): DashboardSection {
  const tcc = pickMetricRow(result.rows, ["tcc_bps"]);
  const secured = pickMetricRow(result.rows, ["secured_ncl_sp_m"]);
  const unsecured = pickMetricRow(result.rows, ["unsecured_ncl_sp_m"]);
  const currencyContext = currencyContextLabel(
    result.countryCode,
    result.rows[0]?.currency,
  );

  const metrics: DashboardMetric[] = [];
  if (tcc) {
    metrics.push({
      label: "Total Credit Cost",
      value: formatPersonalBankingValue(tcc),
      varianceVsPlan: budgetVariancePct(tcc),
    });
  }
  if (secured) {
    metrics.push({
      label: `Secured NCL/SP (${currencyContext})`,
      value: formatPersonalBankingValue(secured),
      varianceVsPlan: budgetVariancePct(secured),
    });
  }
  if (unsecured) {
    metrics.push({
      label: `Unsecured NCL/SP (${currencyContext})`,
      value: formatPersonalBankingValue(unsecured),
      varianceVsPlan: budgetVariancePct(unsecured),
    });
  }

  const stackRows = [secured, unsecured].filter(
    (row): row is PersonalBankingMetricFactRow => Boolean(row),
  );
  const charts: DashboardChart[] = stackRows.length
    ? [
        {
          title: `Credit Cost Stack (${currencyContext})`,
          type: "bar",
          xKey: "type",
          data: stackRows.map((row) => ({
            type: row.label,
            amount: row.value,
            budget: row.budget ?? 0,
          })),
          series: [
            { key: "amount", label: "Actual", color: BRAND_RED },
            { key: "budget", label: "Budget", color: BRAND_GREY },
          ],
        },
      ]
    : [];

  return withSectionSubtitle(
    {
    metrics: metrics.length ? metrics : undefined,
    charts: charts.length ? charts : undefined,
    },
    sectionSubtitle({
      period: result.periodKey,
      scope: personalBankingScopeLabel(
        result.countryCode,
        result.rows[0]?.clientGroup,
        "credit costs",
      ),
      provenance: result.provenance,
    }),
  );
}

export function drilldownToDashboardSection(
  result: DrilldownResult,
): DashboardSection {
  if (result.performance && "product" in result.performance) {
    const row = result.performance;
    const rev = row.metrics.revenue_sgd_m;
    return withSectionSubtitle(
      {
      metrics: [
        {
          label: `${row.country} ${row.product.replace(/_/g, " ")} revenue`,
          value: `${rev.actual.toFixed(1)} SGD M`,
          varianceVsPlan: variancePct(rev),
        },
      ],
      tables: [
        {
          title: `Drill-down: ${row.country} ${row.product.replace(/_/g, " ")}`,
          columns: [
            { key: "metric", label: "Metric" },
            { key: "actual", label: "Actual" },
            { key: "plan", label: "Plan" },
            { key: "variance", label: "vs Plan" },
          ],
          rows: Object.entries(row.metrics).map(([key, triple]) => ({
            metric: key.replace(/_/g, " "),
            actual: formatMetricValue(triple.actual),
            plan: formatMetricValue(triple.plan),
            variance: `${variancePct(triple) >= 0 ? "+" : ""}${variancePct(triple).toFixed(1)}%`,
          })),
        },
      ],
      },
      sectionSubtitle({
        scope: `${row.country} ${row.product}`,
        provenance: result.provenance,
      }),
    );
  }

  if (result.performance && "metrics" in result.performance) {
    return performanceToDashboardSection({
      lens: result.lens,
      period: "mtd",
      asOf: "",
      countries: [result.performance],
      products: [],
    });
  }

  if (result.pricing) {
    return pricingToDashboardSection({
      lens: result.lens,
      asOf: "",
      insights: [result.pricing],
    });
  }

  if (result.segment) {
    return segmentsToDashboardSection({
      lens: result.lens,
      asOf: "",
      segments: [result.segment],
    });
  }

  if (result.narrative) {
    return withSectionSubtitle(
      {
      tables: [
        {
          title: result.narrative.headline,
          columns: [
            { key: "field", label: "Field" },
            { key: "value", label: "Detail" },
          ],
          rows: [
            { field: "Market", value: result.narrative.country },
            { field: "Severity", value: result.narrative.severity },
            { field: "Story", value: result.narrative.detail },
          ],
        },
      ],
      },
      sectionSubtitle({
        scope: "Narrative drilldown",
        provenance: result.provenance,
      }),
    );
  }

  return withSectionSubtitle(
    { tables: [] },
    sectionSubtitle({
      scope: "Drilldown",
      provenance: result.provenance,
    }),
  );
}

export function rootCauseToDashboardSection(
  result: RootCauseAnalysisResult,
): DashboardSection {
  const scopeLabel = result.product
    ? `${result.country} ${result.product.replace(/_/g, " ")}`
    : result.country ?? "ASEAN Group";

  const metricLabel = result.headline.metric.replace(/_/g, " ");
  const valueSuffix = result.headline.metric.includes("pct") ? "%" : result.headline.metric.includes("sgd") ? "M" : "";
  const valuePrefix = result.headline.metric.includes("sgd") ? "SGD " : "";

  const metrics: DashboardMetric[] = [
    {
      label: `${scopeLabel} ${metricLabel} vs Plan`,
      value: `${valuePrefix}${result.headline.actual.toFixed(1)}${valueSuffix}`,
      varianceVsPlan: result.headline.variancePct,
    },
  ];

  const driverChartData = result.drivers
    .filter((d) => d.type === "country" || d.type === "product")
    .slice(0, 6)
    .map((driver) => ({
      label:
        driver.type === "product" && driver.product
          ? `${driver.country} ${driver.product.replace(/_/g, " ")}`
          : driver.country,
      variance: driver.variance.variancePct,
    }));

  const charts: DashboardChart[] = driverChartData.length
    ? [
        {
          title: "Revenue Variance Drivers (% vs Plan)",
          type: "bar",
          xKey: "label",
          data: driverChartData,
          series: [
            { key: "variance", label: "vs Plan %", color: BRAND_RED },
          ],
        },
      ]
    : [];

  const driverTable: DashboardTable = {
    title: "Root Cause Drivers",
    columns: [
      { key: "driver", label: "Driver" },
      { key: "type", label: "Type" },
      { key: "variance", label: "Variance" },
      { key: "note", label: "Detail" },
    ],
    rows: result.drivers.map((driver) => ({
      driver:
        driver.type === "product" && driver.product
          ? `${driver.country} ${driver.product.replace(/_/g, " ")}`
          : driver.type === "segment" && driver.segment
            ? `${driver.country} ${driver.segment}`
            : driver.country,
      type: driver.type,
      variance: `${driver.variance.variancePct >= 0 ? "+" : ""}${driver.variance.variancePct.toFixed(1)}%`,
      note: driver.contributionNote,
    })),
  };

  const narrativeTable: DashboardTable = {
    title: "Narrative Evidence",
    columns: [
      { key: "market", label: "Market" },
      { key: "severity", label: "Severity" },
      { key: "headline", label: "Headline" },
      { key: "detail", label: "Detail" },
    ],
    rows: result.narrativeEvidence.map((n) => ({
      market: n.country,
      severity: n.severity,
      headline: n.headline,
      detail: n.detail,
    })),
  };

  const tables = [driverTable];
  if (result.narrativeEvidence.length) {
    tables.push(narrativeTable);
  }

  return withSectionSubtitle(
    { metrics, charts, tables },
    sectionSubtitle({
      period: result.period,
      scope: scopeLabel,
      provenance: result.provenance,
    }),
  );
}
