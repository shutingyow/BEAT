import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { provenanceValidator } from "./lib/provenance";

const countryCode = v.union(
  v.literal("MY"),
  v.literal("SG"),
  v.literal("TH"),
  v.literal("ID"),
  v.literal("VN"),
  v.literal("GROUP"),
);

const segment = v.union(
  v.literal("personal_banking"),
  v.literal("private_banking"),
  v.literal("group"),
);

const clientGroup = v.union(
  v.literal("all"),
  v.literal("affluent"),
  v.literal("emerging_affluent"),
  v.literal("hnw"),
);

const periodType = v.union(v.literal("month"), v.literal("ytd"));
const scenario = v.union(
  v.literal("actual"),
  v.literal("budget"),
  v.literal("prior_ytd"),
);

const domain = v.union(
  v.literal("business_shape"),
  v.literal("business_momentum"),
  v.literal("wealth"),
  v.literal("deposit_nim"),
  v.literal("casa_product_rates"),
  v.literal("loan_nim"),
  v.literal("credit_costs"),
);

const wealthChannel = v.union(v.literal("private_wealth"), v.literal("retail_wealth"));
const wealthUnit = v.union(
  v.literal("private_bank"),
  v.literal("private_client"),
  v.literal("affluent"),
  v.literal("emerging_affluent"),
  v.literal("all"),
);
const unit = v.union(
  v.literal("lcy_m"),
  v.literal("lcy_b"),
  v.literal("sgd_m"),
  v.literal("sgd_b"),
  v.literal("pct"),
  v.literal("bps"),
  v.literal("count"),
  v.literal("ratio"),
);

const currencyCode = v.union(
  v.literal("MYR"),
  v.literal("SGD"),
  v.literal("THB"),
  v.literal("IDR"),
  v.literal("VND"),
);

const productCode = v.union(
  v.literal("deposits"),
  v.literal("mortgages"),
  v.literal("cards"),
  v.literal("personal_loans"),
  v.literal("wealth"),
  v.literal("fx"),
);

const segmentCode = v.union(
  v.literal("mass"),
  v.literal("affluent"),
  v.literal("privilege"),
);

const narrativeSeverity = v.union(
  v.literal("info"),
  v.literal("watch"),
  v.literal("alert"),
);

export default defineSchema({
  metricDefinitions: defineTable({
    metricKey: v.string(),
    label: v.string(),
    domain,
    unit,
    sortOrder: v.optional(v.number()),
    metadata: v.optional(v.record(v.string(), v.string())),
  })
    .index("by_metric_key", ["metricKey"])
    .index("by_domain_sort", ["domain", "sortOrder"]),

  facts: defineTable({
    countryCode,
    segment,
    clientGroup,
    periodKey: v.string(),
    periodType,
    scenario,
    metricKey: v.string(),
    value: v.number(),
    wealthChannel: v.optional(wealthChannel),
    wealthUnit: v.optional(wealthUnit),
    feeType: v.optional(v.string()),
    productLine: v.optional(v.string()),
    currency: currencyCode,
    asOf: v.string(),
    updatedAt: v.number(),
  })
    .index("by_country_segment", ["countryCode", "segment"])
    .index("by_scope_period_group", [
      "countryCode",
      "segment",
      "periodKey",
      "periodType",
      "clientGroup",
    ])
    .index("by_scope_metric", [
      "countryCode",
      "segment",
      "periodKey",
      "periodType",
      "clientGroup",
      "metricKey",
    ])
    .index("by_wealth_scope", [
      "wealthChannel",
      "countryCode",
      "periodKey",
      "periodType",
      "wealthUnit",
    ])
    .index("by_wealth_scope_metric", [
      "wealthChannel",
      "countryCode",
      "periodKey",
      "periodType",
      "wealthUnit",
      "metricKey",
      "scenario",
    ]),

  performanceCountryMetrics: defineTable({
    asOf: v.string(),
    country: countryCode,
    revenue_sgd_m_actual: v.number(),
    revenue_sgd_m_plan: v.number(),
    revenue_sgd_m_prior: v.number(),
    nii_sgd_m_actual: v.number(),
    nii_sgd_m_plan: v.number(),
    nii_sgd_m_prior: v.number(),
    casa_growth_pct_actual: v.number(),
    casa_growth_pct_plan: v.number(),
    casa_growth_pct_prior: v.number(),
    loan_book_growth_pct_actual: v.number(),
    loan_book_growth_pct_plan: v.number(),
    loan_book_growth_pct_prior: v.number(),
    net_new_customers_actual: v.number(),
    net_new_customers_plan: v.number(),
    net_new_customers_prior: v.number(),
    cost_to_income_pct_actual: v.number(),
    cost_to_income_pct_plan: v.number(),
    cost_to_income_pct_prior: v.number(),
    updatedAt: v.number(),
  }).index("by_country", ["country"]),

  performanceProductMetrics: defineTable({
    asOf: v.string(),
    country: countryCode,
    product: productCode,
    revenue_sgd_m_actual: v.number(),
    revenue_sgd_m_plan: v.number(),
    revenue_sgd_m_prior: v.number(),
    nii_sgd_m_actual: v.number(),
    nii_sgd_m_plan: v.number(),
    nii_sgd_m_prior: v.number(),
    casa_growth_pct_actual: v.number(),
    casa_growth_pct_plan: v.number(),
    casa_growth_pct_prior: v.number(),
    loan_book_growth_pct_actual: v.number(),
    loan_book_growth_pct_plan: v.number(),
    loan_book_growth_pct_prior: v.number(),
    net_new_customers_actual: v.number(),
    net_new_customers_plan: v.number(),
    net_new_customers_prior: v.number(),
    cost_to_income_pct_actual: v.number(),
    cost_to_income_pct_plan: v.number(),
    cost_to_income_pct_prior: v.number(),
    updatedAt: v.number(),
  })
    .index("by_country", ["country"])
    .index("by_country_product", ["country", "product"]),

  customerSegments: defineTable({
    asOf: v.string(),
    country: countryCode,
    segment: segmentCode,
    activeCustomers: v.number(),
    churnRiskPct: v.number(),
    digitalAdoptionPct: v.number(),
    nps: v.number(),
    crossSellRate: v.number(),
    vsPriorPeriodPct: v.number(),
    updatedAt: v.number(),
  })
    .index("by_country", ["country"])
    .index("by_country_segment", ["country", "segment"]),

  pricingInsights: defineTable({
    asOf: v.string(),
    country: countryCode,
    product: productCode,
    ourRate: v.number(),
    competitorAvg: v.number(),
    marginBps: v.number(),
    volumeChangePct: v.number(),
    recentMoveBps: v.number(),
    recommendation: v.string(),
    updatedAt: v.number(),
  })
    .index("by_country", ["country"])
    .index("by_country_product", ["country", "product"]),

  operationalMetrics: defineTable({
    asOf: v.string(),
    country: countryCode,
    costToIncome: v.number(),
    costToIncomePlan: v.number(),
    digitalTxnShare: v.number(),
    branchTxnShare: v.number(),
    productivityIndex: v.number(),
    updatedAt: v.number(),
  }).index("by_country", ["country"]),

  narratives: defineTable({
    weekOf: v.string(),
    country: countryCode,
    headline: v.string(),
    detail: v.string(),
    severity: narrativeSeverity,
    updatedAt: v.number(),
  })
    .index("by_country", ["country"])
    .index("by_week_country", ["weekOf", "country"]),

  dashboardLinks: defineTable({
    tokenId: v.string(),
    payloadJson: v.string(),
    expiresAt: v.number(),
    createdAt: v.number(),
  })
    .index("by_token_id", ["tokenId"])
    .index("by_expires_at", ["expiresAt"]),

  auditEvents: defineTable({
    chatId: v.string(),
    userMessage: v.string(),
    persona: v.string(),
    assistantSummary: v.optional(v.string()),
    toolCalls: v.array(
      v.object({
        toolName: v.string(),
        argsJson: v.optional(v.string()),
      }),
    ),
    provenance: v.array(provenanceValidator),
    timestamp: v.number(),
    createdAt: v.number(),
  })
    .index("by_chat_id", ["chatId"])
    .index("by_created_at", ["createdAt"])
    .index("by_timestamp", ["timestamp"]),
});
