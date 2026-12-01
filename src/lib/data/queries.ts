import { api } from "../../../convex/_generated/api";
import { getConvexClient } from "@/lib/data/convex-client";
import type {
  Provenance,
  CountryCode,
  CountryPerformance,
  CustomerSegment,
  CustomerSegmentsResult,
  DrilldownResult,
  PrivateWealthMetricsResult,
  DrilldownTopic,
  MetricTriple,
  NarrativeEvidence,
  OperationalMetricsResult,
  PerformanceMetricKey,
  PerformanceVsPlanResult,
  Period,
  PersonaLens,
  PlanVarianceAnalysisResult,
  PlanVarianceDriver,
  PricingInsight,
  PricingInsightsResult,
  PersonalBankingDepositNimResult,
  PersonalBankingScopedMetricsResult,
  ProductCode,
  ProductPerformance,
  RecommendedAction,
  RecommendedActionsResult,
  RootCauseAnalysisResult,
  SegmentCode,
  VarianceSummary,
  WeeklyNarrative,
  WeeklyNarrativesResult,
} from "@/lib/data/types";

const PERSONAL_BANKING_PRODUCTS: ProductCode[] = [
  "deposits",
  "mortgages",
  "cards",
  "personal_loans",
];

const CREDIT_PRODUCTS: ProductCode[] = [
  "mortgages",
  "personal_loans",
  "cards",
];

const DEFAULT_MY_PERSONAL_BANKING_SCOPE = {
  countryCode: "MY" as const,
  segment: "personal_banking" as const,
  periodKey: "2026-04",
  periodType: "ytd" as const,
  scenario: "actual" as const,
};

const DEFAULT_PRIVATE_WEALTH_SCOPE = {
  periodKey: "2026-03",
  periodType: "ytd" as const,
  scenario: "actual" as const,
};

function defaultPersonalBankingCountryCode(params?: {
  countryCode?: CountryCode;
  clientGroup?: "all" | "affluent" | "emerging_affluent" | "hnw";
}): CountryCode {
  if (params?.countryCode) return params.countryCode;
  // Fallback when callers omit country; agent tools route segment asks to ASEAN bundle first.
  return DEFAULT_MY_PERSONAL_BANKING_SCOPE.countryCode;
}

function buildFreshness(countryCode?: CountryCode): "authoritative" | "stub" | "derived" {
  if (countryCode === "GROUP") return "derived";
  if (countryCode === "MY") return "authoritative";
  return "stub";
}

function buildProvenance(params: {
  toolName: string;
  asOf: string;
  metricKeys: string[];
  source?: string;
  currency?: string;
  scope?: Provenance["scope"];
}): Provenance {
  return {
    source: params.source ?? "convex",
    toolName: params.toolName,
    scope: params.scope ?? {},
    asOf: params.asOf,
    currency: params.currency,
    freshness: buildFreshness(params.scope?.countryCode),
    metricKeys: params.metricKeys,
  };
}

function filterCountries<T extends { country: CountryCode }>(
  rows: T[],
  countries?: CountryCode[],
): T[] {
  if (!countries?.length) return rows;
  const allowed = new Set(countries);
  return rows.filter((row) => allowed.has(row.country));
}

function filterProducts<T extends { product: ProductCode }>(
  rows: T[],
  products?: ProductCode[],
): T[] {
  if (!products?.length) return rows;
  const allowed = new Set(products);
  return rows.filter((row) => allowed.has(row.product));
}

function productsForLens(lens: PersonaLens): ProductCode[] | null {
  switch (lens) {
    case "group":
    case "marketing":
    case "operations":
      return null;
    case "personal_banking":
      return PERSONAL_BANKING_PRODUCTS;
    case "private_banking":
      return ["wealth"];
    case "credit":
      return CREDIT_PRODUCTS;
    default:
      return null;
  }
}

function segmentsForLens(lens: PersonaLens): SegmentCode[] | null {
  switch (lens) {
    case "private_banking":
      return ["privilege"];
    case "marketing":
    case "group":
      return null;
    case "personal_banking":
    case "credit":
    case "operations":
      return null;
    default:
      return null;
  }
}

async function getAseanPerformance(params: {
  countries?: CountryCode[];
  products?: ProductCode[];
}) {
  const convex = requireConvexClient();
  return await convex.query(api.aseanProxy.getPerformanceVsPlan, {
    countries: params.countries,
    products: params.products,
  });
}

async function getAseanSegments(params: {
  countries?: CountryCode[];
  segments?: SegmentCode[];
}) {
  const convex = requireConvexClient();
  return await convex.query(api.aseanProxy.getCustomerSegments, {
    countries: params.countries,
    segments: params.segments,
  });
}

async function getAseanPricing(params: {
  countries?: CountryCode[];
  products?: ProductCode[];
}) {
  const convex = requireConvexClient();
  return await convex.query(api.aseanProxy.getPricingInsights, {
    countries: params.countries,
    products: params.products,
  });
}

async function getAseanOperations(params: { countries?: CountryCode[] }) {
  const convex = requireConvexClient();
  return await convex.query(api.aseanProxy.getOperationalMetrics, {
    countries: params.countries,
  });
}

async function getAseanNarratives(params: { countries?: CountryCode[] }) {
  const convex = requireConvexClient();
  return await convex.query(api.aseanProxy.getWeeklyNarratives, {
    countries: params.countries,
  });
}

export async function getPerformanceVsPlan(params: {
  lens: PersonaLens;
  countries?: CountryCode[];
  products?: ProductCode[];
  period?: Period;
}): Promise<PerformanceVsPlanResult> {
  const { lens, countries, products, period = "mtd" } = params;
  const performance = await getAseanPerformance({ countries, products });
  const lensProducts = productsForLens(lens);
  const effectiveProducts = products?.length
    ? products.filter((p) => !lensProducts || lensProducts.includes(p))
    : lensProducts ?? undefined;

  let countryRows = filterCountries(performance.countries, countries);

  if (lens === "private_banking") {
    countryRows = countryRows.filter((row) => row.country !== "GROUP");
  }

  let productRows = filterCountries(performance.products, countries);
  productRows = filterProducts(productRows, effectiveProducts);

  if (lens === "marketing") {
    productRows = productRows.filter(
      (row) => row.product === "deposits" || row.product === "cards",
    );
  }

  return {
    lens,
    period,
    asOf: performance.asOf,
    dataSource: "convex_personal_banking_facts",
    datasetLabel: "ASEAN retail performance (Convex facts, SGD)",
    metricDefinition:
      "revenue_sgd_m is derived from Convex income_total facts, normalized to SGD for cross-country comparison.",
    countries: countryRows,
    products: productRows,
    provenance: [
      buildProvenance({
        toolName: "get_performance_vs_plan",
        asOf: performance.asOf,
        source: "convex_personal_banking_facts",
        metricKeys: [
          "revenue_sgd_m",
          "nii_sgd_m",
          "casa_growth_pct",
          "loan_book_growth_pct",
          "net_new_customers",
          "cost_to_income_pct",
        ],
        scope: {
          countryCode: countries?.length === 1 ? countries[0] : undefined,
          periodKey: period,
        },
        currency: "SGD",
      }),
    ],
  };
}

export async function getCustomerSegments(params: {
  lens: PersonaLens;
  countries?: CountryCode[];
  segments?: SegmentCode[];
}): Promise<CustomerSegmentsResult> {
  const { lens, countries, segments: segmentFilter } = params;
  const segments = await getAseanSegments({
    countries,
    segments: segmentFilter,
  });

  const lensSegments = segmentsForLens(lens);
  const effectiveSegments = segmentFilter?.length
    ? segmentFilter.filter((s) => !lensSegments || lensSegments.includes(s))
    : lensSegments ?? undefined;

  let rows = filterCountries(segments.segments, countries);
  if (effectiveSegments?.length) {
    const allowed = new Set(effectiveSegments);
    rows = rows.filter((row) => allowed.has(row.segment));
  }

  const result: CustomerSegmentsResult = {
    lens,
    asOf: segments.asOf,
    segments: rows,
    provenance: [
      buildProvenance({
        toolName: "get_customer_segments",
        asOf: segments.asOf,
        source: "convex_asean_proxy",
        metricKeys: [
          "activeCustomers",
          "churnRiskPct",
          "digitalAdoptionPct",
          "nps",
          "crossSellRate",
        ],
        scope: { countryCode: countries?.length === 1 ? countries[0] : undefined },
      }),
    ],
  };

  if (lens === "marketing" || lens === "group") {
    const operationsData = await getAseanOperations({ countries });
    const opsCountries = filterCountries(operationsData.countries, countries);
    result.digitalHighlights = rows.map((segment) => {
      const ops = opsCountries.find((o) => o.country === segment.country);
      return {
        country: segment.country,
        digitalAdoptionPct: segment.digitalAdoptionPct,
        digitalTxnShare: ops?.digitalTxnShare ?? 0,
      };
    });
  }

  return result;
}

export async function getPricingInsights(params: {
  lens: PersonaLens;
  countries?: CountryCode[];
  products?: ProductCode[];
}): Promise<PricingInsightsResult> {
  const { lens, countries, products } = params;
  const pricingData = await getAseanPricing({ countries, products });

  const lensProducts = productsForLens(lens);
  const effectiveProducts = products?.length
    ? products.filter((p) => !lensProducts || lensProducts.includes(p))
    : lensProducts ?? undefined;

  let rows: PricingInsight[] = filterCountries(
    pricingData.insights,
    countries,
  );
  rows = filterProducts(rows, effectiveProducts);

  if (lens === "credit") {
    rows = rows.map((row) => ({
      ...row,
      recommendation: `${row.recommendation} | Delinquency proxy: margin ${row.marginBps}bps, volume ${row.volumeChangePct > 0 ? "+" : ""}${row.volumeChangePct}%`,
    }));
  }

  return {
    lens,
    asOf: pricingData.asOf,
    insights: rows,
    provenance: [
      buildProvenance({
        toolName: "get_pricing_insights",
        asOf: pricingData.asOf,
        source: "convex_asean_proxy",
        metricKeys: ["ourRate", "competitorAvg", "marginBps", "volumeChangePct"],
        scope: { countryCode: countries?.length === 1 ? countries[0] : undefined },
      }),
    ],
  };
}

export async function getOperationalMetrics(params: {
  lens: PersonaLens;
  countries?: CountryCode[];
}): Promise<OperationalMetricsResult> {
  const { lens, countries } = params;
  const operationsData = await getAseanOperations({ countries });

  if (lens !== "group" && lens !== "operations") {
    return {
      lens,
      asOf: operationsData.asOf,
      countries: [],
      provenance: [
        buildProvenance({
          toolName: "get_operational_metrics",
          asOf: operationsData.asOf,
          source: "convex_asean_proxy",
          metricKeys: ["costToIncome", "costToIncomePlan", "digitalTxnShare", "productivityIndex"],
        }),
      ],
    };
  }

  return {
    lens,
    asOf: operationsData.asOf,
    countries: filterCountries(operationsData.countries, countries),
    provenance: [
      buildProvenance({
        toolName: "get_operational_metrics",
        asOf: operationsData.asOf,
        source: "convex_asean_proxy",
        metricKeys: ["costToIncome", "costToIncomePlan", "digitalTxnShare", "productivityIndex"],
        scope: { countryCode: countries?.length === 1 ? countries[0] : undefined },
      }),
    ],
  };
}

export async function getDrilldown(params: {
  lens: PersonaLens;
  topic: DrilldownTopic;
  country?: CountryCode;
  product?: ProductCode;
}): Promise<DrilldownResult> {
  const { lens, topic, country, product } = params;
  const result: DrilldownResult = { lens, topic, country, product, provenance: [] };

  switch (topic) {
    case "performance": {
      const perf = await getPerformanceVsPlan({
        lens,
        countries: country ? [country] : undefined,
        products: product ? [product] : undefined,
      });
      if (product) {
        result.performance = perf.products[0];
      } else if (country) {
        result.performance = perf.countries.find((c) => c.country === country);
      }
      result.provenance = perf.provenance;
      break;
    }
    case "segments": {
      const seg = await getCustomerSegments({
        lens,
        countries: country ? [country] : undefined,
      });
      result.segment = seg.segments[0];
      result.provenance = seg.provenance;
      break;
    }
    case "pricing": {
      const pricing = await getPricingInsights({
        lens,
        countries: country ? [country] : undefined,
        products: product ? [product] : undefined,
      });
      result.pricing = pricing.insights[0];
      result.provenance = pricing.provenance;
      break;
    }
    case "operations": {
      const ops = await getOperationalMetrics({
        lens,
        countries: country ? [country] : undefined,
      });
      result.operations = ops.countries[0];
      result.provenance = ops.provenance;
      break;
    }
    case "narrative": {
      const narratives = await getWeeklyNarratives({
        countries: country ? [country] : undefined,
      });
      result.narrative = narratives.narratives[0];
      result.provenance = narratives.provenance;
      break;
    }
  }

  return result;
}

export async function getWeeklyNarratives(params: {
  countries?: CountryCode[];
}): Promise<WeeklyNarrativesResult> {
  const narrativesData = await getAseanNarratives({ countries: params.countries });
  return {
    weekOf: narrativesData.weekOf,
    narratives: filterCountries(narrativesData.narratives, params.countries),
    provenance: [
      buildProvenance({
        toolName: "get_weekly_narratives",
        asOf: narrativesData.weekOf,
        source: "convex_asean_proxy",
        metricKeys: ["headline", "detail", "severity"],
        scope: { countryCode: params.countries?.length === 1 ? params.countries[0] : undefined },
      }),
    ],
  };
}

function varianceSummary(
  triple: MetricTriple,
  metric: PerformanceMetricKey,
): VarianceSummary {
  const variancePct =
    triple.plan === 0 ? 0 : ((triple.actual - triple.plan) / triple.plan) * 100;
  const gap = triple.actual - triple.plan;
  const direction =
    Math.abs(variancePct) < 0.05
      ? "on_plan"
      : variancePct < 0
        ? "below"
        : "above";
  return { metric, actual: triple.actual, plan: triple.plan, variancePct, gap, direction };
}

const PRODUCT_NARRATIVE_KEYWORDS: Record<ProductCode, string[]> = {
  deposits: ["casa", "deposit"],
  mortgages: ["mortgage", "home loan"],
  cards: ["card"],
  personal_loans: ["personal loan", "pl "],
  wealth: ["wealth", "aum", "privilege"],
  fx: ["fx", "remittance", "cross-border"],
};

function narrativeMatchesProduct(
  narrative: WeeklyNarrative,
  product?: ProductCode,
): boolean {
  if (!product) return true;
  const text = `${narrative.headline} ${narrative.detail}`.toLowerCase();
  return PRODUCT_NARRATIVE_KEYWORDS[product].some((kw) => text.includes(kw));
}

function narrativeRelevance(
  narrative: WeeklyNarrative,
  product?: ProductCode,
): string {
  if (product && narrativeMatchesProduct(narrative, product)) {
    return `Supports ${product.replace(/_/g, " ")} driver analysis`;
  }
  if (narrative.severity === "alert") return "High-priority market signal";
  if (narrative.severity === "watch") return "Explains plan variance context";
  return "Supporting market context";
}

function followUpsForVariance(scope: {
  country?: CountryCode;
  product?: ProductCode;
}): string[] {
  const { country, product } = scope;
  if (country && product) {
    return [
      `What is causing ${country} ${product.replace(/_/g, " ")} to miss plan?`,
      `How do we solve the ${country} ${product.replace(/_/g, " ")} gap?`,
      `Create a root-cause dashboard for ${country} ${product.replace(/_/g, " ")}`,
    ];
  }
  if (country) {
    return [
      `What is causing ${country} to miss plan?`,
      `Which ${country} products are dragging revenue?`,
      `How do we solve the ${country} gap?`,
    ];
  }
  return [
    "What is it caused by?",
    "Which country or product is dragging group revenue?",
    "How do we solve it?",
  ];
}

const METRIC_ALIASES: Record<string, PerformanceMetricKey> = {
  revenue: "revenue_sgd_m",
  revenue_sgd_m: "revenue_sgd_m",
  nii: "nii_sgd_m",
  nii_sgd_m: "nii_sgd_m",
  casa: "casa_growth_pct",
  casa_growth_pct: "casa_growth_pct",
  loans: "loan_book_growth_pct",
  loan_book_growth_pct: "loan_book_growth_pct",
  customers: "net_new_customers",
  net_new_customers: "net_new_customers",
  cti: "cost_to_income_pct",
  cost_to_income_pct: "cost_to_income_pct",
};

function resolveMetric(metric?: string): PerformanceMetricKey {
  if (!metric) return "revenue_sgd_m";
  const normalized = metric.trim().toLowerCase().replace(/\s+/g, "_");
  return METRIC_ALIASES[normalized] ?? "revenue_sgd_m";
}

export async function analyzePlanVariance(params: {
  lens: PersonaLens;
  countries?: CountryCode[];
  products?: ProductCode[];
  period?: Period;
  country?: CountryCode;
  product?: ProductCode;
  metric?: string;
}): Promise<PlanVarianceAnalysisResult> {
  const {
    lens,
    countries,
    products,
    period = "mtd",
    country,
    product,
    metric: metricParam,
  } = params;
  const metricKey = resolveMetric(metricParam);

  const perf = await getPerformanceVsPlan({
    lens,
    countries: country ? [country] : countries,
    products: product ? [product] : products,
    period,
  });

  const scope = product && country ? "product" : country ? "country" : "group";

  let headlineRow: CountryPerformance | ProductPerformance | undefined;
  if (product && country) {
    headlineRow = perf.products.find(
      (row) => row.country === country && row.product === product,
    );
  } else if (country) {
    headlineRow = perf.countries.find((row) => row.country === country);
  } else {
    headlineRow =
      perf.countries.find((row) => row.country === "GROUP") ?? perf.countries[0];
  }

  const headlineMetric = headlineRow?.metrics[metricKey] ?? {
    actual: 0,
    plan: 0,
    priorPeriod: 0,
  };
  const headline = varianceSummary(headlineMetric, metricKey);

  const laggingCountries = perf.countries
    .filter((row) => row.country !== "GROUP")
    .map((row) => ({
      country: row.country,
      revenueVariance: varianceSummary(row.metrics[metricKey], metricKey),
    }))
    .filter((row) => row.revenueVariance.direction === "below")
    .sort((a, b) => a.revenueVariance.gap - b.revenueVariance.gap)
    .slice(0, 5);

  const laggingProducts = perf.products
    .map((row) => ({
      country: row.country,
      product: row.product,
      revenueVariance: varianceSummary(row.metrics[metricKey], metricKey),
    }))
    .filter((row) => row.revenueVariance.direction === "below")
    .sort((a, b) => a.revenueVariance.gap - b.revenueVariance.gap)
    .slice(0, 6);

  return {
    lens,
    period,
    asOf: perf.asOf,
    dataSource: "convex_personal_banking_facts",
    datasetLabel: "ASEAN retail variance view (Convex facts)",
    metricDefinition:
      "Headline variance is computed from Convex-derived revenue_sgd_m and aligned to income_total semantics.",
    scope,
    country,
    product,
    headline,
    laggingCountries,
    laggingProducts,
    suggestedFollowUps: followUpsForVariance({ country, product }),
    provenance: perf.provenance,
  };
}

export async function getRootCauseAnalysis(params: {
  lens: PersonaLens;
  countries?: CountryCode[];
  products?: ProductCode[];
  period?: Period;
  country?: CountryCode;
  product?: ProductCode;
  metric?: string;
}): Promise<RootCauseAnalysisResult> {
  const {
    lens,
    countries,
    products,
    period = "mtd",
    country,
    product,
    metric,
  } = params;

  const variance = await analyzePlanVariance({
    lens,
    countries,
    products,
    period,
    country,
    product,
    metric,
  });
  const metricKey = resolveMetric(metric);

  const perf = await getPerformanceVsPlan({
    lens,
    countries: country ? [country] : countries,
    products: product ? [product] : products,
    period,
  });

  const scope = variance.scope;
  const drivers: PlanVarianceDriver[] = [];

  const metricLabel = metricKey.replace(/_/g, " ");

  if (scope === "group") {
    for (const row of variance.laggingCountries) {
      drivers.push({
        type: "country",
        country: row.country,
        metric: metricKey,
        variance: row.revenueVariance,
        contributionNote: `${row.country} ${metricLabel} ${row.revenueVariance.variancePct.toFixed(1)}% vs plan`,
      });
    }
    for (const row of variance.laggingProducts.slice(0, 4)) {
      drivers.push({
        type: "product",
        country: row.country,
        product: row.product,
        metric: metricKey,
        variance: row.revenueVariance,
        contributionNote: `${row.country} ${row.product.replace(/_/g, " ")} ${metricLabel} ${row.revenueVariance.variancePct.toFixed(1)}% vs plan`,
      });
    }
  } else if (scope === "country" && country) {
    const countryProducts = perf.products
      .filter((row) => row.country === country)
      .map((row) => ({
        row,
        rev: varianceSummary(row.metrics[metricKey], metricKey),
      }))
      .filter(({ rev }) => rev.direction === "below" && rev.plan !== 0)
      .sort((a, b) => a.rev.gap - b.rev.gap);

    for (const { row, rev } of countryProducts) {
      drivers.push({
        type: "product",
        country: row.country,
        product: row.product,
        metric: metricKey,
        variance: rev,
        contributionNote: `${row.product.replace(/_/g, " ")} ${metricLabel} ${rev.variancePct.toFixed(1)}% vs plan`,
      });
    }

    const countryRow = perf.countries.find((row) => row.country === country);
    if (countryRow && metricKey !== "casa_growth_pct") {
      const casa = varianceSummary(countryRow.metrics.casa_growth_pct, "casa_growth_pct");
      if (casa.direction === "below") {
        drivers.push({
          type: "country",
          country,
          metric: "casa_growth_pct",
          variance: casa,
          contributionNote: `CASA growth ${casa.actual.toFixed(1)}% vs ${casa.plan.toFixed(1)}% plan`,
        });
      }
    }
    if (countryRow && metricKey !== "nii_sgd_m") {
      const nii = varianceSummary(countryRow.metrics.nii_sgd_m, "nii_sgd_m");
      if (nii.direction === "below") {
        drivers.push({
          type: "country",
          country,
          metric: "nii_sgd_m",
          variance: nii,
          contributionNote: `NII SGD ${nii.actual.toFixed(1)}M vs SGD ${nii.plan.toFixed(1)}M plan`,
        });
      }
    }
  } else if (scope === "product" && country && product) {
    const productRow = perf.products.find(
      (row) => row.country === country && row.product === product,
    );
    if (productRow) {
      for (const [key, triple] of Object.entries(productRow.metrics) as Array<
        [PerformanceMetricKey, MetricTriple]
      >) {
        const summary = varianceSummary(triple, key);
        if (summary.direction === "below" && summary.plan !== 0) {
          drivers.push({
            type: "product",
            country,
            product,
            metric: key,
            variance: summary,
            contributionNote: `${key.replace(/_/g, " ")} ${summary.actual.toFixed(1)} vs plan ${summary.plan.toFixed(1)}`,
          });
        }
      }
    }
  }

  const narrativeCountries = country
    ? [country]
    : countries?.length
      ? countries
      : variance.laggingCountries.map((row) => row.country);

  const narratives = await getWeeklyNarratives({ countries: narrativeCountries });
  const narrativeEvidence: NarrativeEvidence[] = narratives.narratives
    .filter(
      (n) =>
        n.severity !== "info" &&
        narrativeMatchesProduct(n, product) &&
        (country ? n.country === country || n.country === "GROUP" : true),
    )
    .slice(0, 4)
    .map((n) => ({
      country: n.country,
      headline: n.headline,
      detail: n.detail,
      severity: n.severity,
      relevance: narrativeRelevance(n, product),
    }));

  const pricing = await getPricingInsights({
    lens,
    countries: country ? [country] : countries,
    products: product ? [product] : products,
  });
  const pricingDrivers = pricing.insights
    .filter(
      (row) =>
        row.volumeChangePct < 0 ||
        row.recommendation.toLowerCase().startsWith("review") ||
        row.recommendation.toLowerCase().startsWith("ease"),
    )
    .slice(0, 4);

  const segments = await getCustomerSegments({
    lens,
    countries: country ? [country] : countries,
  });
  const segmentDrivers = segments.segments
    .filter((row) => row.churnRiskPct >= 4.0 || row.digitalAdoptionPct < 70)
    .sort((a, b) => b.churnRiskPct - a.churnRiskPct)
    .slice(0, 3);

  for (const segment of segmentDrivers) {
    drivers.push({
      type: "segment",
      country: segment.country,
      segment: segment.segment,
      metric: "revenue_sgd_m",
      variance: {
        metric: "revenue_sgd_m",
        actual: segment.churnRiskPct,
        plan: 3.5,
        variancePct: segment.churnRiskPct - 3.5,
        gap: segment.churnRiskPct - 3.5,
        direction: segment.churnRiskPct > 3.5 ? "below" : "on_plan",
      },
      contributionNote: `${segment.segment} churn risk ${segment.churnRiskPct.toFixed(1)}%; digital adoption ${segment.digitalAdoptionPct.toFixed(1)}%`,
    });
  }

  return {
    lens,
    period,
    asOf: perf.asOf,
    scope,
    country,
    product,
    headline: variance.headline,
    drivers: drivers.slice(0, 8),
    narrativeEvidence,
    pricingDrivers,
    segmentDrivers,
    suggestedFollowUps: [
      ...followUpsForVariance({ country, product }).slice(1),
      "Create a root-cause dashboard",
    ],
    provenance: [
      ...(variance.provenance ?? []),
      ...(narratives.provenance ?? []),
      ...(pricing.provenance ?? []),
      ...(segments.provenance ?? []),
    ],
  };
}

function actionFromPricing(insight: PricingInsight): RecommendedAction {
  return {
    priority: insight.volumeChangePct < -3 ? 1 : 2,
    action: insight.recommendation,
    rationale: `${insight.country} ${insight.product.replace(/_/g, " ")}: margin ${insight.marginBps}bps, volume ${insight.volumeChangePct > 0 ? "+" : ""}${insight.volumeChangePct}%`,
    source: "pricing",
    country: insight.country,
    product: insight.product,
  };
}

function actionFromNarrative(
  narrative: NarrativeEvidence,
  product?: ProductCode,
): RecommendedAction {
  const actionMatch = narrative.detail.match(
    /(?:consider|review|launch|test|expand|tighten|maintain|hold)[^.]+/i,
  );
  return {
    priority: narrative.severity === "alert" ? 1 : 2,
    action: actionMatch?.[0] ?? `Address: ${narrative.headline}`,
    rationale: narrative.detail,
    source: "narrative",
    country: narrative.country === "GROUP" ? "SG" : narrative.country,
    product,
  };
}

function actionFromSegment(segment: CustomerSegment): RecommendedAction {
  return {
    priority: segment.churnRiskPct >= 5 ? 1 : 3,
    action:
      segment.digitalAdoptionPct < 70
        ? `Accelerate digital adoption for ${segment.segment} segment in ${segment.country} (currently ${segment.digitalAdoptionPct.toFixed(1)}%)`
        : `Launch retention campaign for ${segment.segment} in ${segment.country} (churn risk ${segment.churnRiskPct.toFixed(1)}%)`,
    rationale: `NPS ${segment.nps}, cross-sell ${segment.crossSellRate.toFixed(1)} products/customer`,
    source: "segment",
    country: segment.country,
  };
}

export async function getRecommendedActions(params: {
  lens: PersonaLens;
  countries?: CountryCode[];
  products?: ProductCode[];
  country?: CountryCode;
  product?: ProductCode;
  metric?: string;
}): Promise<RecommendedActionsResult> {
  const { lens, countries, products, country, product, metric } = params;

  const rootCause = await getRootCauseAnalysis({
    lens,
    countries,
    products,
    country,
    product,
    metric,
  });

  const actions: RecommendedAction[] = [];

  for (const insight of rootCause.pricingDrivers) {
    actions.push(actionFromPricing(insight));
  }
  for (const narrative of rootCause.narrativeEvidence) {
    actions.push(actionFromNarrative(narrative, product));
  }
  for (const segment of rootCause.segmentDrivers) {
    actions.push(actionFromSegment(segment));
  }

  const unique = new Map<string, RecommendedAction>();
  for (const action of actions) {
    const key = `${action.country}:${action.product ?? ""}:${action.action.slice(0, 40)}`;
    if (!unique.has(key)) unique.set(key, action);
  }

  const ranked = [...unique.values()]
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 3)
    .map((action, index) => ({
      ...action,
      priority: (index + 1) as 1 | 2 | 3,
    }));

  const asOf = rootCause.asOf;
  const label = country
    ? product
      ? `${country} ${product.replace(/_/g, " ")}`
      : country
    : "ASEAN group";

  return {
    lens,
    asOf,
    country,
    product,
    actions: ranked,
    suggestedFollowUps: [
      `Show performance dashboard for ${label}`,
      country
        ? `Drill into another ${country} product`
        : "Which market is ahead of plan?",
    ],
    provenance: rootCause.provenance,
  };
}

function requireConvexClient() {
  const convex = getConvexClient();
  if (!convex) {
    throw new Error(
      "Convex URL is not configured. Set CONVEX_URL or NEXT_PUBLIC_CONVEX_URL.",
    );
  }
  return convex;
}

export async function getPersonalBankingBusinessShape(params?: {
  countryCode?: CountryCode;
  segment?: "personal_banking" | "private_banking" | "group";
  periodKey?: string;
  periodType?: "month" | "ytd";
  scenario?: "actual" | "budget" | "prior_ytd";
  clientGroup?: "all" | "affluent" | "emerging_affluent" | "hnw";
}): Promise<PersonalBankingScopedMetricsResult> {
  const convex = requireConvexClient();

  const periodKey = params?.periodKey ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodKey;
  const countryCode = defaultPersonalBankingCountryCode({
    countryCode: params?.countryCode,
    clientGroup: params?.clientGroup,
  });

  const result = await convex.query(api.personalBankingMetrics.getBusinessShape, {
    countryCode,
    segment: params?.segment ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.segment,
    periodKey,
    periodType: params?.periodType ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodType,
    scenario: params?.scenario ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.scenario,
    clientGroup: params?.clientGroup,
  });
  return {
    ...result,
    provenance: [
      buildProvenance({
        toolName: "get_business_shape",
        asOf: result.asOf,
        source: "convex_personal_banking_facts",
        metricKeys: result.rows.map((row) => row.metricKey),
        currency: result.rows[0]?.currency,
        scope: {
          countryCode: result.countryCode,
          segment: result.segment,
          periodKey: result.periodKey,
          periodType: result.periodType,
          scenario: result.scenario,
          clientGroup: result.rows[0]?.clientGroup,
        },
      }),
    ],
  };
}

export async function getPersonalBankingMomentum(params?: {
  countryCode?: CountryCode;
  segment?: "personal_banking" | "private_banking" | "group";
  periodKey?: string;
  periodType?: "month" | "ytd";
  scenario?: "actual" | "budget" | "prior_ytd";
  clientGroup?: "all" | "affluent" | "emerging_affluent" | "hnw";
}): Promise<PersonalBankingScopedMetricsResult> {
  const convex = requireConvexClient();

  const periodKey = params?.periodKey ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodKey;
  const countryCode = defaultPersonalBankingCountryCode({
    countryCode: params?.countryCode,
    clientGroup: params?.clientGroup,
  });

  const result = await convex.query(api.personalBankingMetrics.getMomentum, {
    countryCode,
    segment: params?.segment ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.segment,
    periodKey,
    periodType: params?.periodType ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodType,
    scenario: params?.scenario ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.scenario,
    clientGroup: params?.clientGroup,
  });
  return {
    ...result,
    provenance: [
      buildProvenance({
        toolName: "get_wealth_momentum",
        asOf: result.asOf,
        source: "convex_personal_banking_facts",
        metricKeys: result.rows.map((row) => row.metricKey),
        currency: result.rows[0]?.currency,
        scope: {
          countryCode: result.countryCode,
          segment: result.segment,
          periodKey: result.periodKey,
          periodType: result.periodType,
          scenario: result.scenario,
          clientGroup: result.rows[0]?.clientGroup,
        },
      }),
    ],
  };
}

export async function getPersonalBankingWealthMetrics(params?: {
  countryCode?: CountryCode;
  segment?: "personal_banking" | "private_banking" | "group";
  periodKey?: string;
  periodType?: "month" | "ytd";
  scenario?: "actual" | "budget" | "prior_ytd";
  clientGroup?: "all" | "affluent" | "emerging_affluent" | "hnw";
}): Promise<PersonalBankingScopedMetricsResult> {
  const convex = requireConvexClient();

  const periodKey = params?.periodKey ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodKey;
  const countryCode = defaultPersonalBankingCountryCode({
    countryCode: params?.countryCode,
    clientGroup: params?.clientGroup,
  });

  const result = await convex.query(api.personalBankingMetrics.getWealthMetrics, {
    countryCode,
    segment: params?.segment ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.segment,
    periodKey,
    periodType: params?.periodType ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodType,
    scenario: params?.scenario ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.scenario,
    clientGroup: params?.clientGroup,
  });
  return {
    ...result,
    provenance: [
      buildProvenance({
        toolName: "get_wealth_momentum",
        asOf: result.asOf,
        source: "convex_personal_banking_facts",
        metricKeys: result.rows.map((row) => row.metricKey),
        currency: result.rows[0]?.currency,
        scope: {
          countryCode: result.countryCode,
          segment: result.segment,
          periodKey: result.periodKey,
          periodType: result.periodType,
          scenario: result.scenario,
          clientGroup: result.rows[0]?.clientGroup,
          wealthChannel: "retail_wealth",
        },
      }),
    ],
  };
}

export async function getPrivateWealthMetrics(params?: {
  countryCode?: CountryCode;
  periodKey?: string;
  periodType?: "month" | "ytd";
  scenario?: "actual" | "budget" | "prior_ytd";
  wealthUnit?: "private_bank" | "private_client" | "all";
}): Promise<PrivateWealthMetricsResult> {
  const convex = requireConvexClient();
  const periodKey = params?.periodKey ?? DEFAULT_PRIVATE_WEALTH_SCOPE.periodKey;

  const result = await convex.query(api.personalBankingMetrics.getPrivateWealthMetrics, {
    countryCode: params?.countryCode,
    periodKey,
    periodType: params?.periodType ?? DEFAULT_PRIVATE_WEALTH_SCOPE.periodType,
    scenario: params?.scenario ?? DEFAULT_PRIVATE_WEALTH_SCOPE.scenario,
    wealthUnit: params?.wealthUnit,
  });
  return {
    ...result,
    provenance: [
      buildProvenance({
        toolName: "get_private_wealth",
        asOf: result.asOf,
        source: "convex_personal_banking_facts",
        metricKeys: result.rows.map((row) => row.metricKey),
        currency: result.rows[0]?.currency,
        scope: {
          countryCode: result.countryCode,
          segment: result.segment,
          periodKey: result.periodKey,
          periodType: result.periodType,
          scenario: result.scenario,
          wealthChannel: result.wealthChannel,
          wealthUnit: result.wealthUnit,
        },
      }),
    ],
  };
}

export async function getPersonalBankingDepositNim(params?: {
  countryCode?: CountryCode;
  segment?: "personal_banking" | "private_banking" | "group";
  periodKey?: string;
  periodType?: "month" | "ytd";
  scenario?: "actual" | "budget" | "prior_ytd";
  clientGroup?: "all" | "affluent" | "emerging_affluent" | "hnw";
}): Promise<PersonalBankingDepositNimResult> {
  const convex = requireConvexClient();

  const periodKey = params?.periodKey ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodKey;
  const countryCode = defaultPersonalBankingCountryCode({
    countryCode: params?.countryCode,
    clientGroup: params?.clientGroup,
  });

  const result = await convex.query(api.personalBankingMetrics.getDepositNim, {
    countryCode,
    segment: params?.segment ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.segment,
    periodKey,
    periodType: params?.periodType ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodType,
    scenario: params?.scenario ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.scenario,
    clientGroup: params?.clientGroup,
  });
  return {
    ...result,
    provenance: [
      buildProvenance({
        toolName: "get_deposit_nim",
        asOf: result.asOf,
        source: "convex_personal_banking_facts",
        metricKeys: [
          ...result.headline.map((row) => row.metricKey),
          ...result.casaProductRates.map((row) => row.metricKey),
        ],
        currency: result.headline[0]?.currency,
        scope: {
          countryCode: result.countryCode,
          segment: result.segment,
          periodKey: result.periodKey,
          periodType: result.periodType,
          scenario: result.scenario,
        },
      }),
    ],
  };
}

export async function getPersonalBankingLoanNim(params?: {
  countryCode?: CountryCode;
  segment?: "personal_banking" | "private_banking" | "group";
  periodKey?: string;
  periodType?: "month" | "ytd";
  scenario?: "actual" | "budget" | "prior_ytd";
  clientGroup?: "all" | "affluent" | "emerging_affluent" | "hnw";
}): Promise<PersonalBankingScopedMetricsResult> {
  const convex = requireConvexClient();

  const periodKey = params?.periodKey ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodKey;
  const countryCode = defaultPersonalBankingCountryCode({
    countryCode: params?.countryCode,
    clientGroup: params?.clientGroup,
  });

  const result = await convex.query(api.personalBankingMetrics.getLoanNim, {
    countryCode,
    segment: params?.segment ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.segment,
    periodKey,
    periodType: params?.periodType ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodType,
    scenario: params?.scenario ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.scenario,
    clientGroup: params?.clientGroup,
  });
  return {
    ...result,
    provenance: [
      buildProvenance({
        toolName: "get_loan_nim",
        asOf: result.asOf,
        source: "convex_personal_banking_facts",
        metricKeys: result.rows.map((row) => row.metricKey),
        currency: result.rows[0]?.currency,
        scope: {
          countryCode: result.countryCode,
          segment: result.segment,
          periodKey: result.periodKey,
          periodType: result.periodType,
          scenario: result.scenario,
          clientGroup: result.rows[0]?.clientGroup,
        },
      }),
    ],
  };
}

export async function getPersonalBankingCreditCosts(params?: {
  countryCode?: CountryCode;
  segment?: "personal_banking" | "private_banking" | "group";
  periodKey?: string;
  periodType?: "month" | "ytd";
  scenario?: "actual" | "budget" | "prior_ytd";
  clientGroup?: "all" | "affluent" | "emerging_affluent" | "hnw";
}): Promise<PersonalBankingScopedMetricsResult> {
  const convex = requireConvexClient();

  const periodKey = params?.periodKey ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodKey;
  const countryCode = defaultPersonalBankingCountryCode({
    countryCode: params?.countryCode,
    clientGroup: params?.clientGroup,
  });

  const result = await convex.query(api.personalBankingMetrics.getCreditCosts, {
    countryCode,
    segment: params?.segment ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.segment,
    periodKey,
    periodType: params?.periodType ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.periodType,
    scenario: params?.scenario ?? DEFAULT_MY_PERSONAL_BANKING_SCOPE.scenario,
    clientGroup: params?.clientGroup,
  });
  return {
    ...result,
    provenance: [
      buildProvenance({
        toolName: "get_credit_costs",
        asOf: result.asOf,
        source: "convex_personal_banking_facts",
        metricKeys: result.rows.map((row) => row.metricKey),
        currency: result.rows[0]?.currency,
        scope: {
          countryCode: result.countryCode,
          segment: result.segment,
          periodKey: result.periodKey,
          periodType: result.periodType,
          scenario: result.scenario,
          clientGroup: result.rows[0]?.clientGroup,
        },
      }),
    ],
  };
}
