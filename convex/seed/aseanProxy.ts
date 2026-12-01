import { mutation } from "../_generated/server";
import { v } from "convex/values";

type CountryCode = "MY" | "SG" | "TH" | "ID" | "VN";
type ProductCode =
  | "deposits"
  | "mortgages"
  | "cards"
  | "personal_loans"
  | "wealth"
  | "fx";

// SYNTHETIC DEMO DATA: base values below are invented, not real bank results.
const COUNTRIES: CountryCode[] = ["SG", "MY", "TH", "ID", "VN"];
const PRODUCTS: ProductCode[] = [
  "deposits",
  "mortgages",
  "cards",
  "personal_loans",
  "wealth",
  "fx",
];

const FX_TO_SGD: Record<"MYR" | "SGD" | "THB" | "IDR" | "VND", number> = {
  MYR: 0.285,
  SGD: 1,
  THB: 0.037,
  IDR: 0.000083,
  VND: 0.000053,
};

const PRODUCT_SHARE: Record<
  ProductCode,
  { revenueShare: number; niiShare: number; customersShare: number }
> = {
  deposits: { revenueShare: 0.26, niiShare: 0.32, customersShare: 0.28 },
  mortgages: { revenueShare: 0.23, niiShare: 0.28, customersShare: 0.05 },
  cards: { revenueShare: 0.22, niiShare: 0.1, customersShare: 0.34 },
  personal_loans: { revenueShare: 0.13, niiShare: 0.16, customersShare: 0.15 },
  wealth: { revenueShare: 0.11, niiShare: 0.09, customersShare: 0.03 },
  fx: { revenueShare: 0.05, niiShare: 0.05, customersShare: 0.15 },
};

const CASA_BASE: Record<CountryCode, number> = {
  SG: 2.3,
  MY: 3.9,
  TH: 1.6,
  ID: 5.1,
  VN: 6.6,
};

const LOAN_BASE: Record<CountryCode, number> = {
  SG: 3.6,
  MY: 5.2,
  TH: 2.9,
  ID: 6.4,
  VN: 8.0,
};

const DIGITAL_SHARE: Record<CountryCode, number> = {
  SG: 78.1,
  MY: 72.3,
  TH: 66.9,
  ID: 63.8,
  VN: 70.5,
};

const PRODUCT_RATE_BASE: Record<
  ProductCode,
  { ourRate: number; competitorGap: number; recommendation: string }
> = {
  deposits: {
    ourRate: 2.95,
    competitorGap: 0.12,
    recommendation: "Hold — maintain CASA-led funding mix discipline",
  },
  mortgages: {
    ourRate: 4.25,
    competitorGap: -0.05,
    recommendation: "Review — calibrate retention pricing for maturing borrowers",
  },
  cards: {
    ourRate: 19.5,
    competitorGap: -0.4,
    recommendation: "Hold — preserve spend momentum with targeted rewards",
  },
  personal_loans: {
    ourRate: 8.8,
    competitorGap: -0.2,
    recommendation: "Ease — test selective pre-approved pricing to defend volume",
  },
  wealth: {
    ourRate: 1.05,
    competitorGap: 0.08,
    recommendation: "Review — sharpen fee proposition for affluent conversion",
  },
  fx: {
    ourRate: 0.22,
    competitorGap: 0.02,
    recommendation: "Hold — keep corridor spreads competitive",
  },
};

function round(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export const seedAseanProxy = mutation({
  args: {},
  returns: v.object({
    asOf: v.string(),
    weekOf: v.string(),
    performanceCountries: v.number(),
    performanceProducts: v.number(),
    segments: v.number(),
    pricing: v.number(),
    operations: v.number(),
    narratives: v.number(),
  }),
  handler: async (ctx) => {
    const asOf = "2026-04-30";
    const weekOf = "2026-04-28";
    const updatedAt = Date.now();

    const existingCountry = await ctx.db.query("performanceCountryMetrics").collect();
    for (const row of existingCountry) await ctx.db.delete(row._id);
    const existingProduct = await ctx.db.query("performanceProductMetrics").collect();
    for (const row of existingProduct) await ctx.db.delete(row._id);
    const existingSegments = await ctx.db.query("customerSegments").collect();
    for (const row of existingSegments) await ctx.db.delete(row._id);
    const existingPricing = await ctx.db.query("pricingInsights").collect();
    for (const row of existingPricing) await ctx.db.delete(row._id);
    const existingOperations = await ctx.db.query("operationalMetrics").collect();
    for (const row of existingOperations) await ctx.db.delete(row._id);
    const existingNarratives = await ctx.db.query("narratives").collect();
    for (const row of existingNarratives) await ctx.db.delete(row._id);

    const countryRows: Array<{
      country: CountryCode;
      revenueActual: number;
      revenuePlan: number;
      revenuePrior: number;
      niiActual: number;
      niiPlan: number;
      niiPrior: number;
      casaActual: number;
      casaPlan: number;
      casaPrior: number;
      loanActual: number;
      loanPlan: number;
      loanPrior: number;
      customersActual: number;
      customersPlan: number;
      customersPrior: number;
      ctiActual: number;
      ctiPlan: number;
      ctiPrior: number;
    }> = [];

    for (const country of COUNTRIES) {
      const incomeRows = await ctx.db
        .query("facts")
        .withIndex("by_scope_metric", (q) =>
          q
            .eq("countryCode", country)
            .eq("segment", "personal_banking")
            .eq("periodKey", "2026-04")
            .eq("periodType", "ytd")
            .eq("clientGroup", "all")
            .eq("metricKey", "income_total"),
        )
        .collect();
      const cirRows = await ctx.db
        .query("facts")
        .withIndex("by_scope_metric", (q) =>
          q
            .eq("countryCode", country)
            .eq("segment", "personal_banking")
            .eq("periodKey", "2026-04")
            .eq("periodType", "ytd")
            .eq("clientGroup", "all")
            .eq("metricKey", "cir_pct"),
        )
        .collect();

      const incomeActualRow = incomeRows.find((row) => row.scenario === "actual");
      const incomeBudgetRow = incomeRows.find((row) => row.scenario === "budget");
      const cirActualRow = cirRows.find((row) => row.scenario === "actual");
      const cirBudgetRow = cirRows.find((row) => row.scenario === "budget");

      if (!incomeActualRow || !incomeBudgetRow || !cirActualRow || !cirBudgetRow) {
        throw new Error(
          `Missing required Convex facts for ${country}. Run MY/ASEAN Personal Banking seeds first.`,
        );
      }

      const fx = FX_TO_SGD[incomeActualRow.currency];
      const revenueActual = round(incomeActualRow.value * fx, 1);
      const revenuePlan = round(incomeBudgetRow.value * fx, 1);
      const revenuePrior = round(revenueActual * 0.95, 1);
      const niiActual = round(revenueActual * 0.59, 1);
      const niiPlan = round(revenuePlan * 0.6, 1);
      const niiPrior = round(niiActual * 0.96, 1);
      const customersActual = round(Math.max(revenueActual * 95, 2400), 0);
      const customersPlan = round(customersActual * 1.03, 0);
      const customersPrior = round(customersActual * 0.91, 0);

      countryRows.push({
        country,
        revenueActual,
        revenuePlan,
        revenuePrior,
        niiActual,
        niiPlan,
        niiPrior,
        casaActual: CASA_BASE[country],
        casaPlan: round(CASA_BASE[country] + 0.6, 1),
        casaPrior: round(CASA_BASE[country] - 0.3, 1),
        loanActual: LOAN_BASE[country],
        loanPlan: round(LOAN_BASE[country] + 0.7, 1),
        loanPrior: round(LOAN_BASE[country] - 0.4, 1),
        customersActual,
        customersPlan,
        customersPrior,
        ctiActual: round(cirActualRow.value, 1),
        ctiPlan: round(cirBudgetRow.value, 1),
        ctiPrior: round(cirActualRow.value + 0.7, 1),
      });
    }

    const group = {
      country: "GROUP" as const,
      revenueActual: round(countryRows.reduce((sum, row) => sum + row.revenueActual, 0), 1),
      revenuePlan: round(countryRows.reduce((sum, row) => sum + row.revenuePlan, 0), 1),
      revenuePrior: round(countryRows.reduce((sum, row) => sum + row.revenuePrior, 0), 1),
      niiActual: round(countryRows.reduce((sum, row) => sum + row.niiActual, 0), 1),
      niiPlan: round(countryRows.reduce((sum, row) => sum + row.niiPlan, 0), 1),
      niiPrior: round(countryRows.reduce((sum, row) => sum + row.niiPrior, 0), 1),
      casaActual: round(countryRows.reduce((sum, row) => sum + row.casaActual, 0) / 5, 1),
      casaPlan: round(countryRows.reduce((sum, row) => sum + row.casaPlan, 0) / 5, 1),
      casaPrior: round(countryRows.reduce((sum, row) => sum + row.casaPrior, 0) / 5, 1),
      loanActual: round(countryRows.reduce((sum, row) => sum + row.loanActual, 0) / 5, 1),
      loanPlan: round(countryRows.reduce((sum, row) => sum + row.loanPlan, 0) / 5, 1),
      loanPrior: round(countryRows.reduce((sum, row) => sum + row.loanPrior, 0) / 5, 1),
      customersActual: round(countryRows.reduce((sum, row) => sum + row.customersActual, 0), 0),
      customersPlan: round(countryRows.reduce((sum, row) => sum + row.customersPlan, 0), 0),
      customersPrior: round(countryRows.reduce((sum, row) => sum + row.customersPrior, 0), 0),
      ctiActual: round(countryRows.reduce((sum, row) => sum + row.ctiActual, 0) / 5, 1),
      ctiPlan: round(countryRows.reduce((sum, row) => sum + row.ctiPlan, 0) / 5, 1),
      ctiPrior: round(countryRows.reduce((sum, row) => sum + row.ctiPrior, 0) / 5, 1),
    };

    const allCountries = [...countryRows, group];

    for (const row of allCountries) {
      await ctx.db.insert("performanceCountryMetrics", {
        asOf,
        country: row.country,
        revenue_sgd_m_actual: row.revenueActual,
        revenue_sgd_m_plan: row.revenuePlan,
        revenue_sgd_m_prior: row.revenuePrior,
        nii_sgd_m_actual: row.niiActual,
        nii_sgd_m_plan: row.niiPlan,
        nii_sgd_m_prior: row.niiPrior,
        casa_growth_pct_actual: row.casaActual,
        casa_growth_pct_plan: row.casaPlan,
        casa_growth_pct_prior: row.casaPrior,
        loan_book_growth_pct_actual: row.loanActual,
        loan_book_growth_pct_plan: row.loanPlan,
        loan_book_growth_pct_prior: row.loanPrior,
        net_new_customers_actual: row.customersActual,
        net_new_customers_plan: row.customersPlan,
        net_new_customers_prior: row.customersPrior,
        cost_to_income_pct_actual: row.ctiActual,
        cost_to_income_pct_plan: row.ctiPlan,
        cost_to_income_pct_prior: row.ctiPrior,
        updatedAt,
      });
    }

    for (const row of countryRows) {
      for (const product of PRODUCTS) {
        const share = PRODUCT_SHARE[product];
        await ctx.db.insert("performanceProductMetrics", {
          asOf,
          country: row.country,
          product,
          revenue_sgd_m_actual: round(row.revenueActual * share.revenueShare, 1),
          revenue_sgd_m_plan: round(row.revenuePlan * share.revenueShare, 1),
          revenue_sgd_m_prior: round(row.revenuePrior * share.revenueShare, 1),
          nii_sgd_m_actual: round(row.niiActual * share.niiShare, 1),
          nii_sgd_m_plan: round(row.niiPlan * share.niiShare, 1),
          nii_sgd_m_prior: round(row.niiPrior * share.niiShare, 1),
          casa_growth_pct_actual:
            product === "deposits" ? row.casaActual : round(row.casaActual * 0.25, 1),
          casa_growth_pct_plan:
            product === "deposits" ? row.casaPlan : round(row.casaPlan * 0.25, 1),
          casa_growth_pct_prior:
            product === "deposits" ? row.casaPrior : round(row.casaPrior * 0.25, 1),
          loan_book_growth_pct_actual:
            product === "deposits" || product === "wealth" || product === "fx"
              ? 0
              : round(row.loanActual + (product === "cards" ? 1.2 : 0), 1),
          loan_book_growth_pct_plan:
            product === "deposits" || product === "wealth" || product === "fx"
              ? 0
              : round(row.loanPlan + (product === "cards" ? 1.2 : 0), 1),
          loan_book_growth_pct_prior:
            product === "deposits" || product === "wealth" || product === "fx"
              ? 0
              : round(row.loanPrior + (product === "cards" ? 1.2 : 0), 1),
          net_new_customers_actual: round(row.customersActual * share.customersShare, 0),
          net_new_customers_plan: round(row.customersPlan * share.customersShare, 0),
          net_new_customers_prior: round(row.customersPrior * share.customersShare, 0),
          cost_to_income_pct_actual: round(
            row.ctiActual + (product === "cards" ? 2.5 : product === "wealth" ? -5.5 : 0),
            1,
          ),
          cost_to_income_pct_plan: round(
            row.ctiPlan + (product === "cards" ? 2.0 : product === "wealth" ? -5.0 : 0),
            1,
          ),
          cost_to_income_pct_prior: round(
            row.ctiPrior + (product === "cards" ? 2.3 : product === "wealth" ? -5.2 : 0),
            1,
          ),
          updatedAt,
        });
      }
    }

    for (const row of countryRows) {
      const affluentCustomers = round(row.customersActual * 0.11, 0);
      const privilegeCustomers = round(row.customersActual * 0.005, 0);
      const massCustomers = row.customersActual - affluentCustomers - privilegeCustomers;
      await ctx.db.insert("customerSegments", {
        asOf,
        country: row.country,
        segment: "mass",
        activeCustomers: massCustomers,
        churnRiskPct: round(3.2 + (56 - row.revenueActual) / 50, 1),
        digitalAdoptionPct: round(DIGITAL_SHARE[row.country] - 4.8, 1),
        nps: round(38 + row.revenueActual / 30, 0),
        crossSellRate: 1.7,
        vsPriorPeriodPct: round(1.8 + row.revenueActual / 120, 1),
        updatedAt,
      });
      await ctx.db.insert("customerSegments", {
        asOf,
        country: row.country,
        segment: "affluent",
        activeCustomers: affluentCustomers,
        churnRiskPct: round(2.4 + (48 - row.revenueActual) / 80, 1),
        digitalAdoptionPct: round(DIGITAL_SHARE[row.country] + 3.2, 1),
        nps: round(47 + row.revenueActual / 45, 0),
        crossSellRate: 3.0,
        vsPriorPeriodPct: round(2.9 + row.revenueActual / 110, 1),
        updatedAt,
      });
      await ctx.db.insert("customerSegments", {
        asOf,
        country: row.country,
        segment: "privilege",
        activeCustomers: privilegeCustomers,
        churnRiskPct: round(1.5 + (36 - row.revenueActual) / 150, 1),
        digitalAdoptionPct: round(DIGITAL_SHARE[row.country] + 8.4, 1),
        nps: round(58 + row.revenueActual / 60, 0),
        crossSellRate: 5.0,
        vsPriorPeriodPct: round(4.2 + row.revenueActual / 100, 1),
        updatedAt,
      });
    }

    const productRows = await ctx.db.query("performanceProductMetrics").collect();
    for (const row of productRows) {
      const base = PRODUCT_RATE_BASE[row.product];
      const volumeChangePct = round(
        ((row.revenue_sgd_m_actual - row.revenue_sgd_m_plan) /
          Math.max(Math.abs(row.revenue_sgd_m_plan), 1)) *
          100,
        1,
      );
      await ctx.db.insert("pricingInsights", {
        asOf,
        country: row.country,
        product: row.product,
        ourRate: round(base.ourRate + row.revenue_sgd_m_actual / 300, 2),
        competitorAvg: round(
          base.ourRate + row.revenue_sgd_m_actual / 300 + base.competitorGap,
          2,
        ),
        marginBps: round(
          80 +
            (row.nii_sgd_m_actual / Math.max(row.revenue_sgd_m_actual, 1)) * 100 +
            (row.product === "cards" ? 130 : 0),
          0,
        ),
        volumeChangePct,
        recentMoveBps: volumeChangePct < 0 ? 10 : 0,
        recommendation: base.recommendation,
        updatedAt,
      });
    }

    for (const row of allCountries) {
      await ctx.db.insert("operationalMetrics", {
        asOf,
        country: row.country,
        costToIncome: row.ctiActual,
        costToIncomePlan: row.ctiPlan,
        digitalTxnShare:
          row.country === "GROUP"
            ? round(
                COUNTRIES.reduce((sum, c) => sum + DIGITAL_SHARE[c], 0) /
                  COUNTRIES.length,
                1,
              )
            : DIGITAL_SHARE[row.country],
        branchTxnShare:
          row.country === "GROUP"
            ? round(
                100 -
                  COUNTRIES.reduce((sum, c) => sum + DIGITAL_SHARE[c], 0) /
                    COUNTRIES.length,
                1,
              )
            : round(100 - DIGITAL_SHARE[row.country], 1),
        productivityIndex: round(102 + (row.revenueActual - row.revenuePlan) / 8, 1),
        updatedAt,
      });
    }

    for (const row of countryRows) {
      await ctx.db.insert("narratives", {
        weekOf,
        country: row.country,
        headline: `${row.country} income vs plan update`,
        detail: `${row.country} income_total is the canonical revenue source in Convex facts. Current revenue is ${row.revenueActual.toFixed(1)} SGD M vs ${row.revenuePlan.toFixed(1)} plan.`,
        severity: row.revenueActual < row.revenuePlan ? "watch" : "info",
        updatedAt,
      });
      await ctx.db.insert("narratives", {
        weekOf,
        country: row.country,
        headline: `${row.country} funding and margin signal`,
        detail: `CASA growth is ${row.casaActual.toFixed(1)}% and NII is ${row.niiActual.toFixed(1)} SGD M; keep pricing actions tied to plan variance.`,
        severity: row.casaActual < row.casaPlan ? "watch" : "info",
        updatedAt,
      });
    }
    await ctx.db.insert("narratives", {
      weekOf,
      country: "GROUP",
      headline: "ASEAN consolidated variance context",
      detail: `Group revenue is ${group.revenueActual.toFixed(1)} SGD M vs ${group.revenuePlan.toFixed(1)} plan, aggregated from country income_total facts.`,
      severity: group.revenueActual < group.revenuePlan ? "watch" : "info",
      updatedAt,
    });

    return {
      asOf,
      weekOf,
      performanceCountries: allCountries.length,
      performanceProducts: countryRows.length * PRODUCTS.length,
      segments: countryRows.length * 3,
      pricing: productRows.length,
      operations: allCountries.length,
      narratives: countryRows.length * 2 + 1,
    };
  },
});
