import type { MutationCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { v } from "convex/values";

type Country = "SG" | "TH" | "ID" | "VN";
type Currency = "SGD" | "THB" | "IDR" | "VND";

interface CountrySeed {
  countryCode: Country;
  currency: Currency;
  // Personal Banking business-shape YTD total income in local currency millions.
  // This is intentionally not the same metric as performance.json revenue_sgd_m.
  incomeTotalM: number;
  netProfitM: number;
  cirPct: number;
  depositsB: number;
  aumB: number;
  wealthFeesM: number;
  externalNimPct: number;
  loanNimPct: number;
  creditCostBps: number;
}

const AS_OF = "2026-04-30";
const NOW = Date.now();
const PERIOD_KEY = "2026-04";
/** Scaled stub share of all-book for non-MY Emerging Affluent coverage (not authoritative). */
const EMERGING_AFFLUENT_STUB_SCALE = 0.35;
const EMERGING_AFFLUENT_STUB_METADATA = {
  freshness: "stub",
  coverage: "emerging-affluent-limited",
  source: "aseanStubs-emerging-affluent",
} as const;

type FactDomain =
  | "business_shape"
  | "business_momentum"
  | "wealth"
  | "deposit_nim"
  | "casa_product_rates"
  | "loan_nim"
  | "credit_costs";

interface SeedFact {
  domain: FactDomain;
  metricKey: string;
  label: string;
  unit: "lcy_m" | "lcy_b" | "pct" | "bps" | "count";
  actual: number;
  budget?: number;
  clientGroup?: "all" | "emerging_affluent";
  wealthUnit?: "all" | "emerging_affluent";
  definitionMetadata?: Record<string, string>;
}

async function ensureMetricDefinition(
  ctx: MutationCtx,
  fact: SeedFact,
) {
  const existing = await ctx.db
    .query("metricDefinitions")
    .withIndex("by_metric_key", (q) => q.eq("metricKey", fact.metricKey))
    .first();
  if (existing) return;

  const defaultWealthMetadata =
    fact.domain === "wealth"
      ? {
          wealthChannel: "retail_wealth",
          wealthUnit: fact.wealthUnit ?? "all",
          feeType: fact.metricKey.startsWith("emerging_affluent_") ? "total" : "all",
          productLine: "all",
        }
      : undefined;

  await ctx.db.insert("metricDefinitions", {
    metricKey: fact.metricKey,
    label: fact.label,
    domain: fact.domain,
    unit: fact.unit,
    sortOrder: 999,
    metadata: fact.definitionMetadata ?? defaultWealthMetadata,
  });
}

async function insertScopedFacts(
  ctx: MutationCtx,
  row: CountrySeed,
  facts: SeedFact[],
  scope: {
    clientGroup: "all" | "emerging_affluent";
    wealthUnit: "all" | "emerging_affluent";
  },
): Promise<number> {
  let inserted = 0;
  const common = {
    countryCode: row.countryCode,
    segment: "personal_banking" as const,
    clientGroup: scope.clientGroup,
    periodKey: PERIOD_KEY,
    periodType: "ytd" as const,
    asOf: AS_OF,
    updatedAt: NOW,
    wealthChannel: "retail_wealth" as const,
    wealthUnit: scope.wealthUnit,
  };

  for (const fact of facts) {
    await ensureMetricDefinition(ctx, fact);

    await ctx.db.insert("facts", {
      ...common,
      metricKey: fact.metricKey,
      scenario: "actual",
      value: fact.actual,
      currency: row.currency,
    });
    inserted += 1;

    if (typeof fact.budget === "number") {
      await ctx.db.insert("facts", {
        ...common,
        metricKey: fact.metricKey,
        scenario: "budget",
        value: fact.budget,
        currency: row.currency,
      });
      inserted += 1;
    }
  }

  return inserted;
}

function buildAllBookFacts(row: CountrySeed): SeedFact[] {
  return [
    {
      domain: "business_shape",
      metricKey: "income_total",
      label: "Total income",
      unit: "lcy_m",
      actual: row.incomeTotalM,
      budget: row.incomeTotalM * 1.03,
    },
    {
      domain: "business_shape",
      metricKey: "net_profit",
      label: "Net profit",
      unit: "lcy_m",
      actual: row.netProfitM,
      budget: row.netProfitM * 0.95,
    },
    {
      domain: "business_shape",
      metricKey: "cir_pct",
      label: "Cost to income ratio",
      unit: "pct",
      actual: row.cirPct,
      budget: row.cirPct - 0.8,
    },
    {
      domain: "business_momentum",
      metricKey: "deposits_total",
      label: "Deposits - Total",
      unit: "lcy_b",
      actual: row.depositsB,
      budget: row.depositsB * 1.02,
    },
    {
      domain: "business_momentum",
      metricKey: "aum_total",
      label: "AUM - Total",
      unit: "lcy_b",
      actual: row.aumB,
      budget: row.aumB * 1.03,
    },
    {
      domain: "wealth",
      metricKey: "fees_total",
      label: "Wealth fees total",
      unit: "lcy_m",
      actual: row.wealthFeesM,
      budget: row.wealthFeesM * 1.04,
    },
    {
      domain: "deposit_nim",
      metricKey: "external_nim_pct",
      label: "External NIM",
      unit: "pct",
      actual: row.externalNimPct,
    },
    {
      domain: "loan_nim",
      metricKey: "loan_nim_total_pct",
      label: "Loan NIM - Total",
      unit: "pct",
      actual: row.loanNimPct,
    },
    {
      domain: "credit_costs",
      metricKey: "tcc_bps",
      label: "Total credit cost (bps)",
      unit: "bps",
      actual: row.creditCostBps,
      budget: row.creditCostBps + 4,
    },
  ];
}

function buildEmergingAffluentStubFacts(row: CountrySeed): SeedFact[] {
  const depositsTotal = row.depositsB * EMERGING_AFFLUENT_STUB_SCALE;
  const depositsCasa = depositsTotal * 0.32;
  const aumTotal = row.aumB * EMERGING_AFFLUENT_STUB_SCALE;
  const cardsNetFees = row.incomeTotalM * 0.052 * EMERGING_AFFLUENT_STUB_SCALE;
  const customersTotal = Math.round(depositsTotal * 40_000);
  const emergingAffluentFeesTotal = row.wealthFeesM * EMERGING_AFFLUENT_STUB_SCALE;
  const stubMeta = { ...EMERGING_AFFLUENT_STUB_METADATA };

  return [
    {
      domain: "business_momentum",
      metricKey: "deposits_total",
      label: "Deposits - Total",
      unit: "lcy_b",
      actual: depositsTotal,
      budget: depositsTotal * 1.02,
      clientGroup: "emerging_affluent",
      definitionMetadata: stubMeta,
    },
    {
      domain: "business_momentum",
      metricKey: "deposits_casa",
      label: "Deposits - CASA",
      unit: "lcy_b",
      actual: depositsCasa,
      budget: depositsCasa * 1.03,
      clientGroup: "emerging_affluent",
      definitionMetadata: stubMeta,
    },
    {
      domain: "business_momentum",
      metricKey: "aum_total",
      label: "AUM - Total",
      unit: "lcy_b",
      actual: aumTotal,
      budget: aumTotal * 1.03,
      clientGroup: "emerging_affluent",
      definitionMetadata: stubMeta,
    },
    {
      domain: "business_momentum",
      metricKey: "cards_net_fees",
      label: "Cards net fees",
      unit: "lcy_m",
      actual: cardsNetFees,
      budget: cardsNetFees * 1.05,
      clientGroup: "emerging_affluent",
      definitionMetadata: stubMeta,
    },
    {
      domain: "business_momentum",
      metricKey: "customers_total",
      label: "Customers - Total",
      unit: "count",
      actual: customersTotal,
      budget: Math.round(customersTotal * 1.02),
      clientGroup: "emerging_affluent",
      definitionMetadata: stubMeta,
    },
    {
      domain: "wealth",
      metricKey: "emerging_affluent_fees_total",
      label: "Emerging Affluent wealth fees",
      unit: "lcy_m",
      actual: emergingAffluentFeesTotal,
      budget: emergingAffluentFeesTotal * 1.04,
      clientGroup: "emerging_affluent",
      wealthUnit: "emerging_affluent",
      definitionMetadata: {
        ...stubMeta,
        wealthChannel: "retail_wealth",
        wealthUnit: "emerging_affluent",
        feeType: "total",
        productLine: "all",
      },
    },
  ];
}

async function seedCountry(ctx: MutationCtx, row: CountrySeed): Promise<number> {
  const allBookFacts = buildAllBookFacts(row);
  const emergingAffluentFacts = buildEmergingAffluentStubFacts(row);

  const allBookInserted = await insertScopedFacts(ctx, row, allBookFacts, {
    clientGroup: "all",
    wealthUnit: "all",
  });
  const emergingAffluentInserted = await insertScopedFacts(ctx, row, emergingAffluentFacts, {
    clientGroup: "emerging_affluent",
    wealthUnit: "emerging_affluent",
  });

  return allBookInserted + emergingAffluentInserted;
}

// Synthetic demo values (invented; not real bank results).
const countries: CountrySeed[] = [
  {
    countryCode: "SG",
    currency: "SGD",
    incomeTotalM: 655.0,
    netProfitM: 181.0,
    cirPct: 46.8,
    depositsB: 71.6,
    aumB: 64.9,
    wealthFeesM: 118.0,
    externalNimPct: 1.94,
    loanNimPct: 1.18,
    creditCostBps: 33,
  },
  {
    countryCode: "TH",
    currency: "THB",
    incomeTotalM: 7640.0,
    netProfitM: 1790.0,
    cirPct: 50.1,
    depositsB: 528.0,
    aumB: 347.0,
    wealthFeesM: 812.0,
    externalNimPct: 2.27,
    loanNimPct: 1.35,
    creditCostBps: 49,
  },
  {
    countryCode: "ID",
    currency: "IDR",
    incomeTotalM: 8720000.0,
    netProfitM: 2140000.0,
    cirPct: 52.3,
    depositsB: 709000.0,
    aumB: 398000.0,
    wealthFeesM: 731000.0,
    externalNimPct: 2.58,
    loanNimPct: 1.49,
    creditCostBps: 63,
  },
  {
    countryCode: "VN",
    currency: "VND",
    incomeTotalM: 11120000.0,
    netProfitM: 2680000.0,
    cirPct: 54.4,
    depositsB: 611000.0,
    aumB: 308000.0,
    wealthFeesM: 675000.0,
    externalNimPct: 2.51,
    loanNimPct: 1.44,
    creditCostBps: 60,
  },
];

export const seedAseanStubs = mutation({
  args: {},
  returns: v.object({
    inserted: v.number(),
    asOf: v.string(),
  }),
  handler: async (ctx) => {
    let inserted = 0;
    for (const country of countries) {
      const existing = await ctx.db
        .query("facts")
        .withIndex("by_country_segment", (q) =>
          q.eq("countryCode", country.countryCode).eq("segment", "personal_banking"),
        )
        .collect();
      for (const row of existing) {
        await ctx.db.delete(row._id);
      }
      inserted += await seedCountry(ctx, country);
    }

    return { inserted, asOf: AS_OF };
  },
});
