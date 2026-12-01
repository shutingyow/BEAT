import type { QueryCtx } from "./_generated/server";
import { query } from "./_generated/server";
import { v } from "convex/values";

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
const privateWealthUnitValidator = v.union(
  v.literal("private_bank"),
  v.literal("private_client"),
  v.literal("all"),
);

const factRowValidator = v.object({
  metricKey: v.string(),
  label: v.string(),
  value: v.number(),
  unit: unitValidator,
  clientGroup: clientGroupValidator,
  budget: v.optional(v.number()),
  priorYear: v.optional(v.number()),
  wealthChannel: v.optional(wealthChannelValidator),
  wealthUnit: v.optional(wealthUnitValidator),
  feeType: v.optional(v.string()),
  productLine: v.optional(v.string()),
  currency: currencyValidator,
});

const scopedResultValidator = v.object({
  countryCode: countryCodeValidator,
  segment: segmentValidator,
  periodKey: v.string(),
  periodType: periodTypeValidator,
  clientGroup: clientGroupValidator,
  scenario: scenarioValidator,
  asOf: v.string(),
  rows: v.array(factRowValidator),
});

const depositNimResultValidator = v.object({
  countryCode: countryCodeValidator,
  segment: segmentValidator,
  periodKey: v.string(),
  periodType: periodTypeValidator,
  scenario: scenarioValidator,
  asOf: v.string(),
  headline: v.array(factRowValidator),
  casaProductRates: v.array(factRowValidator),
});

const timeseriesResultValidator = v.object({
  countryCode: countryCodeValidator,
  segment: segmentValidator,
  clientGroup: clientGroupValidator,
  metricKey: v.string(),
  unit: unitValidator,
  points: v.array(
    v.object({
      periodKey: v.string(),
      actual: v.optional(v.number()),
      budget: v.optional(v.number()),
      priorYear: v.optional(v.number()),
      currency: currencyValidator,
    }),
  ),
});

const privateWealthResultValidator = v.object({
  countryCode: countryCodeValidator,
  segment: segmentValidator,
  periodKey: v.string(),
  periodType: periodTypeValidator,
  scenario: scenarioValidator,
  asOf: v.string(),
  wealthChannel: wealthChannelValidator,
  wealthUnit: privateWealthUnitValidator,
  rows: v.array(factRowValidator),
});

const DEFAULT_PERSONAL_BANKING_PERIOD_KEY = "2026-04";
const DEFAULT_PRIVATE_WEALTH_PERIOD_KEY = "2026-03";
const DEFAULT_PERSONAL_BANKING_AS_OF = "2026-04-30";
const DEFAULT_PRIVATE_WEALTH_AS_OF = "2026-03-31";

const FX_TO_SGD: Record<"MYR" | "SGD" | "THB" | "IDR" | "VND", number> = {
  MYR: 0.285,
  SGD: 1,
  THB: 0.037,
  IDR: 0.000083,
  VND: 0.000053,
};

type Scenario = "actual" | "budget" | "prior_ytd";
type Country = "MY" | "SG" | "TH" | "ID" | "VN" | "GROUP";
type Segment = "personal_banking" | "private_banking" | "group";
type ClientGroup = "all" | "affluent" | "emerging_affluent" | "hnw";
type Unit = "lcy_m" | "lcy_b" | "sgd_m" | "sgd_b" | "pct" | "bps" | "count" | "ratio";
type Currency = "MYR" | "SGD" | "THB" | "IDR" | "VND";
type WealthChannel = "private_wealth" | "retail_wealth";
type WealthUnit = "private_bank" | "private_client" | "affluent" | "emerging_affluent" | "all";
type Domain =
  | "business_shape"
  | "business_momentum"
  | "wealth"
  | "deposit_nim"
  | "casa_product_rates"
  | "loan_nim"
  | "credit_costs";

interface ScopeArgs {
  countryCode: Country;
  segment: Segment;
  periodKey: string;
  periodType: "month" | "ytd";
  clientGroup: ClientGroup;
  scenario: Scenario;
}

function resolveScope(args: {
  countryCode?: Country;
  segment?: Segment;
  periodKey?: string;
  periodType?: "month" | "ytd";
  clientGroup?: ClientGroup;
  scenario?: Scenario;
}): ScopeArgs {
  const clientGroup = args.clientGroup ?? "all";
  const countryCode =
    args.countryCode ?? (clientGroup === "emerging_affluent" ? ("GROUP" as const) : ("MY" as const));
  return {
    countryCode,
    segment: args.segment ?? "personal_banking",
    periodKey: args.periodKey ?? DEFAULT_PERSONAL_BANKING_PERIOD_KEY,
    periodType: args.periodType ?? "ytd",
    clientGroup,
    scenario: args.scenario ?? "actual",
  };
}

function convertMoneyToSgd(value: number, unit: Unit, currency: Currency): number {
  if (unit !== "lcy_m" && unit !== "lcy_b" && unit !== "sgd_m" && unit !== "sgd_b") {
    return value;
  }
  return value * FX_TO_SGD[currency];
}

function shouldAverage(unit: Unit): boolean {
  return unit === "pct" || unit === "bps" || unit === "ratio";
}

async function domainDefinitions(ctx: QueryCtx, domain: Domain) {
  return await ctx.db
    .query("metricDefinitions")
    .withIndex("by_domain_sort", (q) => q.eq("domain", domain))
    .collect();
}

async function factsForCountry(
  ctx: QueryCtx,
  scope: ScopeArgs,
  countryCode: Exclude<Country, "GROUP">,
) {
  const rows = await ctx.db
    .query("facts")
    .withIndex("by_scope_period_group", (q) =>
      q
        .eq("countryCode", countryCode)
        .eq("segment", scope.segment)
        .eq("periodKey", scope.periodKey)
        .eq("periodType", scope.periodType)
        .eq("clientGroup", scope.clientGroup === "all" ? "all" : scope.clientGroup),
    )
    .collect();

  if (scope.clientGroup === "all") return rows;

  // Only MY has explicit Affluent/Emerging Affluent/HNW facts; other markets must not fall back to all-book.
  if (countryCode !== "MY") return rows;

  const baselineRows = await ctx.db
    .query("facts")
    .withIndex("by_scope_period_group", (q) =>
      q
        .eq("countryCode", countryCode)
        .eq("segment", scope.segment)
        .eq("periodKey", scope.periodKey)
        .eq("periodType", scope.periodType)
        .eq("clientGroup", "all"),
    )
    .collect();
  return [...rows, ...baselineRows];
}

function asMetricRows(params: {
  definitions: Array<{
    metricKey: string;
    label: string;
    unit: Unit;
  }>;
  facts: Array<{
    metricKey: string;
    scenario: Scenario;
    value: number;
    currency: Currency;
    clientGroup: ClientGroup;
    asOf: string;
    wealthChannel?: WealthChannel;
    wealthUnit?: WealthUnit;
    feeType?: string;
    productLine?: string;
  }>;
  scope: ScopeArgs;
  groupMode: boolean;
}) {
  const metricRows: Array<{
    metricKey: string;
    label: string;
    value: number;
    unit: Unit;
    clientGroup: ClientGroup;
    budget?: number;
    priorYear?: number;
    wealthChannel?: WealthChannel;
    wealthUnit?: WealthUnit;
    feeType?: string;
    productLine?: string;
    currency: Currency;
  }> = [];

  for (const definition of params.definitions) {
    const rows = params.facts.filter((f) => f.metricKey === definition.metricKey);
    if (!rows.length) continue;

    const actualRows = rows.filter((r) => r.scenario === "actual");
    const budgetRows = rows.filter((r) => r.scenario === "budget");
    const priorRows = rows.filter((r) => r.scenario === "prior_ytd");
    const selectedRows = rows.filter((r) => r.scenario === params.scope.scenario);

    const agg = (records: typeof rows): number | undefined => {
      if (!records.length) return undefined;
      if (params.groupMode) {
        const converted = records.map((r) =>
          convertMoneyToSgd(r.value, definition.unit, r.currency),
        );
        if (shouldAverage(definition.unit)) {
          return converted.reduce((acc, v) => acc + v, 0) / converted.length;
        }
        return converted.reduce((acc, v) => acc + v, 0);
      }
      if (shouldAverage(definition.unit)) {
        return records.reduce((acc, r) => acc + r.value, 0) / records.length;
      }
      return records.reduce((acc, r) => acc + r.value, 0);
    };

    const value = agg(selectedRows) ?? agg(actualRows);
    if (typeof value !== "number") continue;

    metricRows.push({
      metricKey: definition.metricKey,
      label: definition.label,
      value,
      unit: definition.unit,
      clientGroup: params.scope.clientGroup,
      budget: agg(budgetRows),
      priorYear: agg(priorRows),
      wealthChannel: rows[0]?.wealthChannel,
      wealthUnit: rows[0]?.wealthUnit,
      feeType: rows[0]?.feeType,
      productLine: rows[0]?.productLine,
      currency: params.groupMode ? "SGD" : (rows[0]?.currency ?? "MYR"),
    });
  }

  return metricRows;
}

async function getDomainRows(ctx: QueryCtx, scope: ScopeArgs, domain: Domain) {
  const definitions = await domainDefinitions(ctx, domain);
  const countries: Array<Exclude<Country, "GROUP">> =
    scope.countryCode === "GROUP"
      ? ["MY", "SG", "TH", "ID", "VN"]
      : [scope.countryCode];

  const factGroups = await Promise.all(
    countries.map((country) => factsForCountry(ctx, scope, country)),
  );
  const facts = factGroups
    .flat()
    .filter((row) => definitions.some((d) => d.metricKey === row.metricKey));

  const rows = asMetricRows({
    definitions: definitions.map((d) => ({
      metricKey: d.metricKey,
      label: d.label,
      unit: d.unit,
    })),
    facts: facts.map((f) => ({
      metricKey: f.metricKey,
      scenario: f.scenario,
      value: f.value,
      currency: f.currency,
      clientGroup: f.clientGroup,
      asOf: f.asOf,
      wealthChannel: f.wealthChannel,
      wealthUnit: f.wealthUnit,
      feeType: f.feeType,
      productLine: f.productLine,
    })),
    scope,
    groupMode: scope.countryCode === "GROUP",
  });

  return {
    asOf: facts[0]?.asOf ?? DEFAULT_PERSONAL_BANKING_AS_OF,
    rows,
  };
}

async function getDomainRowsWithFilter(
  ctx: QueryCtx,
  scope: ScopeArgs,
  domain: Domain,
  filterFn: (row: {
    segment: Segment;
    clientGroup: ClientGroup;
    wealthChannel?: WealthChannel;
    wealthUnit?: WealthUnit;
  }) => boolean,
) {
  const result = await getDomainRows(ctx, scope, domain);
  return {
    ...result,
    rows: result.rows.filter((row) =>
      filterFn({
        segment: scope.segment,
        clientGroup: row.clientGroup,
        wealthChannel: row.wealthChannel,
        wealthUnit: row.wealthUnit,
      }),
    ),
  };
}

const baseArgs = {
  countryCode: v.optional(countryCodeValidator),
  segment: v.optional(segmentValidator),
  periodKey: v.optional(v.string()),
  periodType: v.optional(periodTypeValidator),
  clientGroup: v.optional(clientGroupValidator),
  scenario: v.optional(scenarioValidator),
};

export const getBusinessShape = query({
  args: baseArgs,
  returns: scopedResultValidator,
  handler: async (ctx, args) => {
    const scope = resolveScope(args);
    const result = await getDomainRows(ctx, scope, "business_shape");
    return { ...scope, asOf: result.asOf, rows: result.rows };
  },
});

export const getMomentum = query({
  args: baseArgs,
  returns: scopedResultValidator,
  handler: async (ctx, args) => {
    const scope = resolveScope(args);
    const result = await getDomainRows(ctx, scope, "business_momentum");
    return { ...scope, asOf: result.asOf, rows: result.rows };
  },
});

function dedupeEmergingAffluentWealthRows<T extends { metricKey: string }>(
  rows: T[],
  clientGroup: ClientGroup,
): T[] {
  if (clientGroup !== "emerging_affluent") return rows;
  const hasEmergingAffluentMetrics = rows.some((row) => row.metricKey.startsWith("emerging_affluent_"));
  if (!hasEmergingAffluentMetrics) return rows;
  return rows.filter((row) => row.metricKey !== "fees_total");
}

export const getWealthMetrics = query({
  args: baseArgs,
  returns: scopedResultValidator,
  handler: async (ctx, args) => {
    const scope = resolveScope(args);
    const result = await getDomainRowsWithFilter(ctx, scope, "wealth", (row) => {
      if (row.wealthChannel === "retail_wealth") return true;
      // Legacy Personal Banking wealth rows may not yet carry wealthChannel tags.
      return (
        row.segment === "personal_banking" &&
        (row.clientGroup === "all" ||
          row.clientGroup === "affluent" ||
          row.clientGroup === "emerging_affluent")
      );
    });
    const rows = dedupeEmergingAffluentWealthRows(result.rows, scope.clientGroup);
    return { ...scope, asOf: result.asOf, rows };
  },
});

export const getPrivateWealthMetrics = query({
  args: {
    countryCode: v.optional(countryCodeValidator),
    periodKey: v.optional(v.string()),
    periodType: v.optional(periodTypeValidator),
    scenario: v.optional(scenarioValidator),
    wealthUnit: v.optional(privateWealthUnitValidator),
  },
  returns: privateWealthResultValidator,
  handler: async (ctx, args) => {
    const countryCode: Country = args.countryCode ?? "GROUP";
    const scope = resolveScope({
      countryCode,
      segment: "private_banking",
      periodKey: args.periodKey ?? DEFAULT_PRIVATE_WEALTH_PERIOD_KEY,
      periodType: args.periodType,
      clientGroup: "all",
      scenario: args.scenario,
    });
    const requestedUnit: "private_bank" | "private_client" | "all" = args.wealthUnit ?? "all";
    const definitions = await domainDefinitions(ctx, "wealth");
    const facts = await ctx.db
      .query("facts")
      .withIndex("by_scope_period_group", (q) =>
        q
          .eq("countryCode", countryCode)
          .eq("segment", "private_banking")
          .eq("periodKey", scope.periodKey)
          .eq("periodType", scope.periodType)
          .eq("clientGroup", "all"),
      )
      .collect();

    const filteredFacts = facts.filter((row) => {
      if (!definitions.some((d) => d.metricKey === row.metricKey)) return false;
      if (row.wealthChannel !== "private_wealth") return false;
      if (requestedUnit === "all") return row.wealthUnit === "all";
      return row.wealthUnit === requestedUnit;
    });
    const rows = asMetricRows({
      definitions: definitions.map((d) => ({
        metricKey: d.metricKey,
        label: d.label,
        unit: d.unit,
      })),
      facts: filteredFacts.map((f) => ({
        metricKey: f.metricKey,
        scenario: f.scenario,
        value: f.value,
        currency: f.currency,
        clientGroup: f.clientGroup,
        asOf: f.asOf,
        wealthChannel: f.wealthChannel,
        wealthUnit: f.wealthUnit,
        feeType: f.feeType,
        productLine: f.productLine,
      })),
      scope,
      groupMode: false,
    });
    return {
      countryCode: scope.countryCode,
      segment: scope.segment,
      periodKey: scope.periodKey,
      periodType: scope.periodType,
      scenario: scope.scenario,
      asOf: filteredFacts[0]?.asOf ?? DEFAULT_PRIVATE_WEALTH_AS_OF,
      wealthChannel: "private_wealth" as const,
      wealthUnit: requestedUnit,
      rows,
    };
  },
});

export const getDepositNim = query({
  args: baseArgs,
  returns: depositNimResultValidator,
  handler: async (ctx, args) => {
    const scope = resolveScope(args);
    const headline = await getDomainRows(ctx, scope, "deposit_nim");
    const casaProductRates = await getDomainRows(ctx, scope, "casa_product_rates");
    return {
      countryCode: scope.countryCode,
      segment: scope.segment,
      periodKey: scope.periodKey,
      periodType: scope.periodType,
      scenario: scope.scenario,
      asOf: headline.asOf,
      headline: headline.rows,
      casaProductRates: casaProductRates.rows,
    };
  },
});

export const getLoanNim = query({
  args: baseArgs,
  returns: scopedResultValidator,
  handler: async (ctx, args) => {
    const scope = resolveScope(args);
    const result = await getDomainRows(ctx, scope, "loan_nim");
    return { ...scope, asOf: result.asOf, rows: result.rows };
  },
});

export const getCreditCosts = query({
  args: baseArgs,
  returns: scopedResultValidator,
  handler: async (ctx, args) => {
    const scope = resolveScope(args);
    const result = await getDomainRows(ctx, scope, "credit_costs");
    return { ...scope, asOf: result.asOf, rows: result.rows };
  },
});

export const getMetricTimeseries = query({
  args: {
    countryCode: countryCodeValidator,
    segment: segmentValidator,
    clientGroup: v.optional(clientGroupValidator),
    metricKey: v.string(),
    periodType: periodTypeValidator,
    periodKeys: v.array(v.string()),
  },
  returns: timeseriesResultValidator,
  handler: async (ctx, args) => {
    const clientGroup = args.clientGroup ?? "all";
    const scope = resolveScope({
      countryCode: args.countryCode,
      segment: args.segment,
      periodType: args.periodType,
      clientGroup,
    });

    const definition = await ctx.db
      .query("metricDefinitions")
      .withIndex("by_metric_key", (q) => q.eq("metricKey", args.metricKey))
      .first();

    const points = await Promise.all(
      args.periodKeys.map(async (periodKey) => {
        const byMetric = await ctx.db
          .query("facts")
          .withIndex("by_scope_metric", (q) =>
            q
              .eq("countryCode", args.countryCode === "GROUP" ? "MY" : args.countryCode)
              .eq("segment", args.segment)
              .eq("periodKey", periodKey)
              .eq("periodType", args.periodType)
              .eq("clientGroup", clientGroup)
              .eq("metricKey", args.metricKey),
          )
          .collect();

        const getScenario = (scenario: Scenario) =>
          byMetric.find((row) => row.scenario === scenario);

        const actual = getScenario("actual")?.value;
        const budget = getScenario("budget")?.value;
        const priorYear = getScenario("prior_ytd")?.value;
        const currency = getScenario(scope.scenario)?.currency ?? "MYR";

        return { periodKey, actual, budget, priorYear, currency };
      }),
    );

    return {
      countryCode: args.countryCode,
      segment: args.segment,
      clientGroup,
      metricKey: args.metricKey,
      unit: definition?.unit ?? "lcy_m",
      points,
    };
  },
});
