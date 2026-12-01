import { mutation } from "../_generated/server";
import { v } from "convex/values";

type WealthUnit = "private_bank" | "private_client" | "all";
type WealthChannel = "private_wealth" | "retail_wealth";
type Segment = "private_banking" | "group";

interface WealthSeedRow {
  segment: Segment;
  wealthChannel: WealthChannel;
  metricKey: string;
  label: string;
  unit: "lcy_m" | "lcy_b" | "pct" | "count";
  wealthUnit: WealthUnit;
  actual: number;
  budget?: number;
  priorYtd?: number;
}

const AS_OF = "2026-03-31";
const PERIOD_KEY = "2026-03";

const PRIVATE_BANKING_SEGMENT: Segment = "private_banking";
const GROUP_SEGMENT: Segment = "group";

const rows: WealthSeedRow[] = [
  // Private Wealth (GROUP, synthetic demo Q1 Mar run-rate; Private Bank + Private Client). All figures invented.
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "fees_total",
    label: "Wealth fees total",
    unit: "lcy_m",
    wealthUnit: "all",
    actual: 142.8,
    budget: 148.1,
    priorYtd: 135.5,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "fees_total",
    label: "Wealth fees total",
    unit: "lcy_m",
    wealthUnit: "private_bank",
    actual: 80.6,
    budget: 79.2,
    priorYtd: 71.0,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "fees_total",
    label: "Wealth fees total",
    unit: "lcy_m",
    wealthUnit: "private_client",
    actual: 62.2,
    budget: 68.9,
    priorYtd: 64.5,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "fees_transactional",
    label: "Transactional fees",
    unit: "lcy_m",
    wealthUnit: "all",
    actual: 117.9,
    budget: 123.0,
    priorYtd: 110.8,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "fees_transactional",
    label: "Transactional fees",
    unit: "lcy_m",
    wealthUnit: "private_bank",
    actual: 66.1,
    budget: 63.4,
    priorYtd: 57.0,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "fees_transactional",
    label: "Transactional fees",
    unit: "lcy_m",
    wealthUnit: "private_client",
    actual: 51.8,
    budget: 59.6,
    priorYtd: 53.8,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "fees_recurring",
    label: "Recurring fees",
    unit: "lcy_m",
    wealthUnit: "all",
    actual: 24.9,
    budget: 25.1,
    priorYtd: 24.7,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "fees_recurring",
    label: "Recurring fees",
    unit: "lcy_m",
    wealthUnit: "private_bank",
    actual: 14.5,
    budget: 15.8,
    priorYtd: 14.0,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "fees_recurring",
    label: "Recurring fees",
    unit: "lcy_m",
    wealthUnit: "private_client",
    actual: 10.4,
    budget: 9.3,
    priorYtd: 10.7,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "aum_total",
    label: "AUM total",
    unit: "lcy_b",
    wealthUnit: "all",
    actual: 76.4,
    budget: 78.0,
    priorYtd: 80.9,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "aum_total",
    label: "AUM total",
    unit: "lcy_b",
    wealthUnit: "private_bank",
    actual: 52.7,
    budget: 53.9,
    priorYtd: 50.2,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "aum_total",
    label: "AUM total",
    unit: "lcy_b",
    wealthUnit: "private_client",
    actual: 23.7,
    budget: 24.1,
    priorYtd: 30.7,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "invested_aum",
    label: "Invested AUM",
    unit: "lcy_b",
    wealthUnit: "all",
    actual: 44.9,
    budget: 45.5,
    priorYtd: 41.8,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "invested_aum",
    label: "Invested AUM",
    unit: "lcy_b",
    wealthUnit: "private_bank",
    actual: 31.8,
    budget: 32.4,
    priorYtd: 28.6,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "invested_aum",
    label: "Invested AUM",
    unit: "lcy_b",
    wealthUnit: "private_client",
    actual: 13.1,
    budget: 13.1,
    priorYtd: 13.2,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "invested_aum_pct",
    label: "Invested AUM %",
    unit: "pct",
    wealthUnit: "all",
    actual: 59,
    budget: 58,
    priorYtd: 52,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "invested_aum_pct",
    label: "Invested AUM %",
    unit: "pct",
    wealthUnit: "private_bank",
    actual: 60,
    budget: 60,
    priorYtd: 57,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "invested_aum_pct",
    label: "Invested AUM %",
    unit: "pct",
    wealthUnit: "private_client",
    actual: 55,
    budget: 54,
    priorYtd: 43,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "wealth_customers_k",
    label: "Wealth customers (k)",
    unit: "count",
    wealthUnit: "all",
    actual: 8600,
    budget: 8900,
    priorYtd: 8200,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "wealth_customers_k",
    label: "Wealth customers (k)",
    unit: "count",
    wealthUnit: "private_bank",
    actual: 3700,
    budget: 3800,
    priorYtd: 3500,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "wealth_customers_k",
    label: "Wealth customers (k)",
    unit: "count",
    wealthUnit: "private_client",
    actual: 4900,
    budget: 5100,
    priorYtd: 4700,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "rm_hc",
    label: "RM headcount",
    unit: "count",
    wealthUnit: "all",
    actual: 246,
    budget: 258,
    priorYtd: 249,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "rm_hc",
    label: "RM headcount",
    unit: "count",
    wealthUnit: "private_bank",
    actual: 142,
    budget: 144,
    priorYtd: 137,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "rm_hc",
    label: "RM headcount",
    unit: "count",
    wealthUnit: "private_client",
    actual: 104,
    budget: 114,
    priorYtd: 112,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "revenue_per_rm_tr_k",
    label: "Revenue per RM (transactional + recurring) (k)",
    unit: "count",
    wealthUnit: "all",
    actual: 581,
    budget: 574,
    priorYtd: 544,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "revenue_per_rm_tr_k",
    label: "Revenue per RM (transactional + recurring) (k)",
    unit: "count",
    wealthUnit: "private_bank",
    actual: 568,
    budget: 550,
    priorYtd: 518,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "revenue_per_rm_tr_k",
    label: "Revenue per RM (transactional + recurring) (k)",
    unit: "count",
    wealthUnit: "private_client",
    actual: 598,
    budget: 604,
    priorYtd: 576,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "revenue_per_rm_txn_k",
    label: "Revenue per RM (transactional) (k)",
    unit: "count",
    wealthUnit: "all",
    actual: 479,
    budget: 477,
    priorYtd: 445,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "revenue_per_rm_txn_k",
    label: "Revenue per RM (transactional) (k)",
    unit: "count",
    wealthUnit: "private_bank",
    actual: 466,
    budget: 440,
    priorYtd: 416,
  },
  {
    segment: PRIVATE_BANKING_SEGMENT,
    wealthChannel: "private_wealth",
    metricKey: "revenue_per_rm_txn_k",
    label: "Revenue per RM (transactional) (k)",
    unit: "count",
    wealthUnit: "private_client",
    actual: 498,
    budget: 523,
    priorYtd: 480,
  },

  // Retail Wealth (GROUP, all-book, synthetic demo values)
  {
    segment: GROUP_SEGMENT,
    wealthChannel: "retail_wealth",
    metricKey: "fees_total",
    label: "Wealth fees total",
    unit: "lcy_m",
    wealthUnit: "all",
    actual: 151.4,
    budget: 164.2,
    priorYtd: 141.5,
  },
  {
    segment: GROUP_SEGMENT,
    wealthChannel: "retail_wealth",
    metricKey: "fees_transactional",
    label: "Transactional fees",
    unit: "lcy_m",
    wealthUnit: "all",
    actual: 96.8,
    budget: 113.5,
    priorYtd: 92.9,
  },
  {
    segment: GROUP_SEGMENT,
    wealthChannel: "retail_wealth",
    metricKey: "fees_recurring",
    label: "Recurring fees",
    unit: "lcy_m",
    wealthUnit: "all",
    actual: 37.9,
    budget: 33.6,
    priorYtd: 33.1,
  },
  {
    segment: GROUP_SEGMENT,
    wealthChannel: "retail_wealth",
    metricKey: "aum_total",
    label: "AUM total",
    unit: "lcy_b",
    wealthUnit: "all",
    actual: 183.7,
    budget: 186.9,
    priorYtd: 166.1,
  },
  {
    segment: GROUP_SEGMENT,
    wealthChannel: "retail_wealth",
    metricKey: "invested_aum",
    label: "Invested AUM",
    unit: "lcy_b",
    wealthUnit: "all",
    actual: 35.2,
    budget: 37.0,
    priorYtd: 31.3,
  },
  {
    segment: GROUP_SEGMENT,
    wealthChannel: "retail_wealth",
    metricKey: "invested_aum_pct",
    label: "Invested AUM %",
    unit: "pct",
    wealthUnit: "all",
    actual: 19,
    budget: 20,
    priorYtd: 19,
  },
  {
    segment: GROUP_SEGMENT,
    wealthChannel: "retail_wealth",
    metricKey: "wealth_customers_k",
    label: "Wealth customers (k)",
    unit: "count",
    wealthUnit: "all",
    actual: 584_000,
    priorYtd: 549_000,
  },
  {
    segment: GROUP_SEGMENT,
    wealthChannel: "retail_wealth",
    metricKey: "rm_hc",
    label: "RM headcount",
    unit: "count",
    wealthUnit: "all",
    actual: 1438,
    budget: 1692,
    priorYtd: 1531,
  },
];

export const seedPrivateBankingStubs = mutation({
  args: {},
  returns: v.object({
    inserted: v.number(),
    deleted: v.number(),
    asOf: v.string(),
    note: v.string(),
  }),
  handler: async (ctx) => {
    const updatedAt = Date.now();
    const existingPrivateWealthFacts = await ctx.db
      .query("facts")
      .withIndex("by_country_segment", (q) => q.eq("countryCode", "GROUP").eq("segment", PRIVATE_BANKING_SEGMENT))
      .collect();
    const existingRetailWealthGroupFacts = await ctx.db
      .query("facts")
      .withIndex("by_country_segment", (q) => q.eq("countryCode", "GROUP").eq("segment", GROUP_SEGMENT))
      .collect();
    const existingFacts = [...existingPrivateWealthFacts, ...existingRetailWealthGroupFacts].filter((row) => {
      return row.wealthChannel === "private_wealth" || row.wealthChannel === "retail_wealth";
    });
    for (const row of existingFacts) {
      await ctx.db.delete(row._id);
    }

    let inserted = 0;
    for (const row of rows) {
      const existingDefinition = await ctx.db
        .query("metricDefinitions")
        .withIndex("by_metric_key", (q) => q.eq("metricKey", row.metricKey))
        .first();
      if (!existingDefinition) {
        await ctx.db.insert("metricDefinitions", {
          metricKey: row.metricKey,
          label: row.label,
          domain: "wealth",
          unit: row.unit,
          sortOrder: 950,
          metadata: {
            source: "demo_pack_2026_q1",
          },
        });
      }

      const baseFact = {
        countryCode: "GROUP" as const,
        segment: row.segment,
        clientGroup: "all" as const,
        periodKey: PERIOD_KEY,
        periodType: "ytd" as const,
        metricKey: row.metricKey,
        wealthChannel: row.wealthChannel,
        wealthUnit: row.wealthUnit,
        productLine: "synthetic_fixture",
        currency: "SGD" as const,
        asOf: AS_OF,
        updatedAt,
      };

      await ctx.db.insert("facts", {
        ...baseFact,
        scenario: "actual",
        value: row.actual,
      });
      inserted += 1;

      if (typeof row.budget === "number") {
        await ctx.db.insert("facts", {
          ...baseFact,
          scenario: "budget",
          value: row.budget,
        });
        inserted += 1;
      }

      if (typeof row.priorYtd === "number") {
        await ctx.db.insert("facts", {
          ...baseFact,
          scenario: "prior_ytd",
          value: row.priorYtd,
        });
        inserted += 1;
      }
    }

    return {
      inserted,
      deleted: existingFacts.length,
      asOf: AS_OF,
      note: "Synthetic demo GROUP wealth facts seeded for Private Wealth and Retail Wealth channels.",
    };
  },
});
