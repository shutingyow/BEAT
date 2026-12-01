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

const productCodeValidator = v.union(
  v.literal("deposits"),
  v.literal("mortgages"),
  v.literal("cards"),
  v.literal("personal_loans"),
  v.literal("wealth"),
  v.literal("fx"),
);

const segmentCodeValidator = v.union(
  v.literal("mass"),
  v.literal("affluent"),
  v.literal("privilege"),
);

const severityValidator = v.union(
  v.literal("info"),
  v.literal("watch"),
  v.literal("alert"),
);

const metricTripleValidator = v.object({
  actual: v.number(),
  plan: v.number(),
  priorPeriod: v.number(),
});

const metricsValidator = v.object({
  revenue_sgd_m: metricTripleValidator,
  nii_sgd_m: metricTripleValidator,
  casa_growth_pct: metricTripleValidator,
  loan_book_growth_pct: metricTripleValidator,
  net_new_customers: metricTripleValidator,
  cost_to_income_pct: metricTripleValidator,
});

const countryPerformanceValidator = v.object({
  country: countryCodeValidator,
  metrics: metricsValidator,
});

const productPerformanceValidator = v.object({
  country: countryCodeValidator,
  product: productCodeValidator,
  metrics: metricsValidator,
});

export const getPerformanceVsPlan = query({
  args: {
    countries: v.optional(v.array(countryCodeValidator)),
    products: v.optional(v.array(productCodeValidator)),
  },
  returns: v.object({
    asOf: v.string(),
    countries: v.array(countryPerformanceValidator),
    products: v.array(productPerformanceValidator),
  }),
  handler: async (ctx, args) => {
    const countryRows = await ctx.db.query("performanceCountryMetrics").collect();
    const productRows = await ctx.db.query("performanceProductMetrics").collect();

    const allowedCountries = args.countries?.length
      ? new Set(args.countries)
      : null;
    const allowedProducts = args.products?.length ? new Set(args.products) : null;

    const countries = countryRows
      .filter((row) => (allowedCountries ? allowedCountries.has(row.country) : true))
      .map((row) => ({
        country: row.country,
        metrics: {
          revenue_sgd_m: {
            actual: row.revenue_sgd_m_actual,
            plan: row.revenue_sgd_m_plan,
            priorPeriod: row.revenue_sgd_m_prior,
          },
          nii_sgd_m: {
            actual: row.nii_sgd_m_actual,
            plan: row.nii_sgd_m_plan,
            priorPeriod: row.nii_sgd_m_prior,
          },
          casa_growth_pct: {
            actual: row.casa_growth_pct_actual,
            plan: row.casa_growth_pct_plan,
            priorPeriod: row.casa_growth_pct_prior,
          },
          loan_book_growth_pct: {
            actual: row.loan_book_growth_pct_actual,
            plan: row.loan_book_growth_pct_plan,
            priorPeriod: row.loan_book_growth_pct_prior,
          },
          net_new_customers: {
            actual: row.net_new_customers_actual,
            plan: row.net_new_customers_plan,
            priorPeriod: row.net_new_customers_prior,
          },
          cost_to_income_pct: {
            actual: row.cost_to_income_pct_actual,
            plan: row.cost_to_income_pct_plan,
            priorPeriod: row.cost_to_income_pct_prior,
          },
        },
      }));

    const products = productRows
      .filter((row) => (allowedCountries ? allowedCountries.has(row.country) : true))
      .filter((row) => (allowedProducts ? allowedProducts.has(row.product) : true))
      .map((row) => ({
        country: row.country,
        product: row.product,
        metrics: {
          revenue_sgd_m: {
            actual: row.revenue_sgd_m_actual,
            plan: row.revenue_sgd_m_plan,
            priorPeriod: row.revenue_sgd_m_prior,
          },
          nii_sgd_m: {
            actual: row.nii_sgd_m_actual,
            plan: row.nii_sgd_m_plan,
            priorPeriod: row.nii_sgd_m_prior,
          },
          casa_growth_pct: {
            actual: row.casa_growth_pct_actual,
            plan: row.casa_growth_pct_plan,
            priorPeriod: row.casa_growth_pct_prior,
          },
          loan_book_growth_pct: {
            actual: row.loan_book_growth_pct_actual,
            plan: row.loan_book_growth_pct_plan,
            priorPeriod: row.loan_book_growth_pct_prior,
          },
          net_new_customers: {
            actual: row.net_new_customers_actual,
            plan: row.net_new_customers_plan,
            priorPeriod: row.net_new_customers_prior,
          },
          cost_to_income_pct: {
            actual: row.cost_to_income_pct_actual,
            plan: row.cost_to_income_pct_plan,
            priorPeriod: row.cost_to_income_pct_prior,
          },
        },
      }));

    return {
      asOf: countryRows[0]?.asOf ?? "2026-04-30",
      countries,
      products,
    };
  },
});

export const getCustomerSegments = query({
  args: {
    countries: v.optional(v.array(countryCodeValidator)),
    segments: v.optional(v.array(segmentCodeValidator)),
  },
  returns: v.object({
    asOf: v.string(),
    segments: v.array(
      v.object({
        country: countryCodeValidator,
        segment: segmentCodeValidator,
        activeCustomers: v.number(),
        churnRiskPct: v.number(),
        digitalAdoptionPct: v.number(),
        nps: v.number(),
        crossSellRate: v.number(),
        vsPriorPeriodPct: v.number(),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("customerSegments").collect();
    const allowedCountries = args.countries?.length
      ? new Set(args.countries)
      : null;
    const allowedSegments = args.segments?.length ? new Set(args.segments) : null;

    const segments = rows
      .filter((row) => (allowedCountries ? allowedCountries.has(row.country) : true))
      .filter((row) => (allowedSegments ? allowedSegments.has(row.segment) : true))
      .map((row) => ({
        country: row.country,
        segment: row.segment,
        activeCustomers: row.activeCustomers,
        churnRiskPct: row.churnRiskPct,
        digitalAdoptionPct: row.digitalAdoptionPct,
        nps: row.nps,
        crossSellRate: row.crossSellRate,
        vsPriorPeriodPct: row.vsPriorPeriodPct,
      }));

    return {
      asOf: rows[0]?.asOf ?? "2026-04-30",
      segments,
    };
  },
});

export const getPricingInsights = query({
  args: {
    countries: v.optional(v.array(countryCodeValidator)),
    products: v.optional(v.array(productCodeValidator)),
  },
  returns: v.object({
    asOf: v.string(),
    insights: v.array(
      v.object({
        country: countryCodeValidator,
        product: productCodeValidator,
        ourRate: v.number(),
        competitorAvg: v.number(),
        marginBps: v.number(),
        volumeChangePct: v.number(),
        recentMoveBps: v.number(),
        recommendation: v.string(),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("pricingInsights").collect();
    const allowedCountries = args.countries?.length
      ? new Set(args.countries)
      : null;
    const allowedProducts = args.products?.length ? new Set(args.products) : null;

    const insights = rows
      .filter((row) => (allowedCountries ? allowedCountries.has(row.country) : true))
      .filter((row) => (allowedProducts ? allowedProducts.has(row.product) : true))
      .map((row) => ({
        country: row.country,
        product: row.product,
        ourRate: row.ourRate,
        competitorAvg: row.competitorAvg,
        marginBps: row.marginBps,
        volumeChangePct: row.volumeChangePct,
        recentMoveBps: row.recentMoveBps,
        recommendation: row.recommendation,
      }));

    return {
      asOf: rows[0]?.asOf ?? "2026-04-30",
      insights,
    };
  },
});

export const getOperationalMetrics = query({
  args: {
    countries: v.optional(v.array(countryCodeValidator)),
  },
  returns: v.object({
    asOf: v.string(),
    countries: v.array(
      v.object({
        country: countryCodeValidator,
        costToIncome: v.number(),
        costToIncomePlan: v.number(),
        digitalTxnShare: v.number(),
        branchTxnShare: v.number(),
        productivityIndex: v.number(),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("operationalMetrics").collect();
    const allowedCountries = args.countries?.length
      ? new Set(args.countries)
      : null;

    const countries = rows
      .filter((row) => (allowedCountries ? allowedCountries.has(row.country) : true))
      .map((row) => ({
        country: row.country,
        costToIncome: row.costToIncome,
        costToIncomePlan: row.costToIncomePlan,
        digitalTxnShare: row.digitalTxnShare,
        branchTxnShare: row.branchTxnShare,
        productivityIndex: row.productivityIndex,
      }));

    return {
      asOf: rows[0]?.asOf ?? "2026-04-30",
      countries,
    };
  },
});

export const getWeeklyNarratives = query({
  args: {
    countries: v.optional(v.array(countryCodeValidator)),
  },
  returns: v.object({
    weekOf: v.string(),
    narratives: v.array(
      v.object({
        country: countryCodeValidator,
        headline: v.string(),
        detail: v.string(),
        severity: severityValidator,
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("narratives").collect();
    const allowedCountries = args.countries?.length
      ? new Set(args.countries)
      : null;

    const narratives = rows
      .filter((row) => (allowedCountries ? allowedCountries.has(row.country) : true))
      .map((row) => ({
        country: row.country,
        headline: row.headline,
        detail: row.detail,
        severity: row.severity,
      }));

    return {
      weekOf: rows[0]?.weekOf ?? "2026-04-28",
      narratives,
    };
  },
});
