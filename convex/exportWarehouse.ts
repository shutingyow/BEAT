import { paginationOptsValidator } from "convex/server";
import { query } from "./_generated/server";
import { v } from "convex/values";

// Paginated full-table export used by scripts/sync-convex-to-neon to
// bootstrap the Neon `raw_convex` schema. Read-only and additive: the
// Telegram/dashboard runtime path does not depend on these queries.

const countryCodeValidator = v.union(
  v.literal("MY"),
  v.literal("SG"),
  v.literal("TH"),
  v.literal("ID"),
  v.literal("VN"),
  v.literal("GROUP"),
);
const segmentValidator = v.union(
  v.literal("personal_banking"),
  v.literal("private_banking"),
  v.literal("group"),
);
const clientGroupValidator = v.union(
  v.literal("all"),
  v.literal("affluent"),
  v.literal("emerging_affluent"),
  v.literal("hnw"),
);
const periodTypeValidator = v.union(v.literal("month"), v.literal("ytd"));
const scenarioValidator = v.union(
  v.literal("actual"),
  v.literal("budget"),
  v.literal("prior_ytd"),
);
const domainValidator = v.union(
  v.literal("business_shape"),
  v.literal("business_momentum"),
  v.literal("wealth"),
  v.literal("deposit_nim"),
  v.literal("casa_product_rates"),
  v.literal("loan_nim"),
  v.literal("credit_costs"),
);
const unitValidator = v.union(
  v.literal("lcy_m"),
  v.literal("lcy_b"),
  v.literal("sgd_m"),
  v.literal("sgd_b"),
  v.literal("pct"),
  v.literal("bps"),
  v.literal("count"),
  v.literal("ratio"),
);
const currencyValidator = v.union(
  v.literal("MYR"),
  v.literal("SGD"),
  v.literal("THB"),
  v.literal("IDR"),
  v.literal("VND"),
);
const wealthChannelValidator = v.union(v.literal("private_wealth"), v.literal("retail_wealth"));
const wealthUnitValidator = v.union(
  v.literal("private_bank"),
  v.literal("private_client"),
  v.literal("affluent"),
  v.literal("emerging_affluent"),
  v.literal("all"),
);

const exportedFactValidator = v.object({
  convexId: v.string(),
  countryCode: countryCodeValidator,
  segment: segmentValidator,
  clientGroup: clientGroupValidator,
  periodKey: v.string(),
  periodType: periodTypeValidator,
  scenario: scenarioValidator,
  metricKey: v.string(),
  value: v.number(),
  wealthChannel: v.optional(wealthChannelValidator),
  wealthUnit: v.optional(wealthUnitValidator),
  feeType: v.optional(v.string()),
  productLine: v.optional(v.string()),
  currency: currencyValidator,
  asOf: v.string(),
  updatedAt: v.number(),
});

const exportedDefinitionValidator = v.object({
  convexId: v.string(),
  metricKey: v.string(),
  label: v.string(),
  domain: domainValidator,
  unit: unitValidator,
  sortOrder: v.optional(v.number()),
  metadata: v.optional(v.record(v.string(), v.string())),
});

export const exportFacts = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: v.object({
    page: v.array(exportedFactValidator),
    isDone: v.boolean(),
    continueCursor: v.string(),
  }),
  handler: async (ctx, args) => {
    const result = await ctx.db.query("facts").paginate(args.paginationOpts);
    return {
      page: result.page.map((row) => ({
        convexId: row._id,
        countryCode: row.countryCode,
        segment: row.segment,
        clientGroup: row.clientGroup,
        periodKey: row.periodKey,
        periodType: row.periodType,
        scenario: row.scenario,
        metricKey: row.metricKey,
        value: row.value,
        wealthChannel: row.wealthChannel,
        wealthUnit: row.wealthUnit,
        feeType: row.feeType,
        productLine: row.productLine,
        currency: row.currency,
        asOf: row.asOf,
        updatedAt: row.updatedAt,
      })),
      isDone: result.isDone,
      continueCursor: result.continueCursor,
    };
  },
});

export const exportMetricDefinitions = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: v.object({
    page: v.array(exportedDefinitionValidator),
    isDone: v.boolean(),
    continueCursor: v.string(),
  }),
  handler: async (ctx, args) => {
    const result = await ctx.db
      .query("metricDefinitions")
      .paginate(args.paginationOpts);
    return {
      page: result.page.map((row) => ({
        convexId: row._id,
        metricKey: row.metricKey,
        label: row.label,
        domain: row.domain,
        unit: row.unit,
        sortOrder: row.sortOrder,
        metadata: row.metadata,
      })),
      isDone: result.isDone,
      continueCursor: result.continueCursor,
    };
  },
});
