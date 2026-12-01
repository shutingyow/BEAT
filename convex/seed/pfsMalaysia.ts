import type { MutationCtx } from "../_generated/server";
import { internalMutation, mutation } from "../_generated/server";
import { v } from "convex/values";

type Domain =
  | "business_shape"
  | "business_momentum"
  | "wealth"
  | "deposit_nim"
  | "casa_product_rates"
  | "loan_nim"
  | "credit_costs";

type Unit = "lcy_m" | "lcy_b" | "sgd_b" | "pct" | "bps" | "count" | "ratio";
type ClientGroup = "all" | "acg" | "eacg" | "hnw";
type WealthChannel = "gpb" | "gpfs";
type WealthUnit = "pb" | "pcg" | "acg" | "eacg" | "all";

interface SeedRow {
  domain: Domain;
  metricKey: string;
  label: string;
  periodKey: string;
  periodType: "month" | "ytd";
  unit: Unit;
  clientGroup?: ClientGroup;
  actual?: number;
  budget?: number;
  priorYtd?: number;
  wealthChannel?: WealthChannel;
  wealthUnit?: WealthUnit;
  feeType?: string;
  productLine?: string;
}

const AS_OF = "2026-04-30";
const NOW = Date.now();

// SYNTHETIC DEMO DATA: all figures below are invented for demonstration. They are not
// real bank results and are not taken from slides or screenshots.
const rows: SeedRow[] = [
  // Business shape (YTD Apr)
  {
    domain: "business_shape",
    metricKey: "income_total",
    label: "Total income",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 561.7,
    budget: 574.9,
  },
  {
    domain: "business_shape",
    metricKey: "income_mortgage",
    label: "Income - Mortgage",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 128.4,
    budget: 133.0,
  },
  {
    domain: "business_shape",
    metricKey: "income_unsecured_cards",
    label: "Income - Unsecured/Cards",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 96.7,
    budget: 104.5,
  },
  {
    domain: "business_shape",
    metricKey: "income_deposits",
    label: "Income - Deposits",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 85.1,
    budget: 82.0,
  },
  {
    domain: "business_shape",
    metricKey: "income_wealth",
    label: "Income - Wealth",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 118.2,
    budget: 112.6,
  },
  {
    domain: "business_shape",
    metricKey: "expenses",
    label: "Expenses",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 389.4,
    budget: 401.6,
  },
  {
    domain: "business_shape",
    metricKey: "operating_profit",
    label: "Operating profit",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 172.3,
    budget: 173.3,
  },
  {
    domain: "business_shape",
    metricKey: "credit_costs",
    label: "Credit costs",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 24.1,
    budget: 61.5,
  },
  {
    domain: "business_shape",
    metricKey: "net_profit",
    label: "Net profit",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 148.2,
    budget: 111.8,
  },
  {
    domain: "business_shape",
    metricKey: "cir_pct",
    label: "Cost to income ratio",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    actual: 69.3,
    budget: 69.9,
  },

  // Business shape monthly (Feb/Mar/Apr)
  {
    domain: "business_shape",
    metricKey: "income_total",
    label: "Total income",
    periodKey: "2026-02",
    periodType: "month",
    unit: "lcy_m",
    actual: 134.2,
  },
  {
    domain: "business_shape",
    metricKey: "income_total",
    label: "Total income",
    periodKey: "2026-03",
    periodType: "month",
    unit: "lcy_m",
    actual: 139.8,
  },
  {
    domain: "business_shape",
    metricKey: "income_total",
    label: "Total income",
    periodKey: "2026-04",
    periodType: "month",
    unit: "lcy_m",
    actual: 147.6,
  },

  // Momentum
  {
    domain: "business_momentum",
    metricKey: "deposits_total",
    label: "Deposits - Total",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_b",
    actual: 61.8,
    budget: 64.9,
  },
  {
    domain: "business_momentum",
    metricKey: "deposits_casa",
    label: "Deposits - CASA",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_b",
    actual: 19.7,
    budget: 20.8,
  },
  {
    domain: "business_momentum",
    metricKey: "aum_total",
    label: "AUM - Total",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_b",
    actual: 81.3,
    budget: 84.5,
  },
  {
    domain: "business_momentum",
    metricKey: "cards_net_fees",
    label: "Cards net fees",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 31.6,
    budget: 42.7,
  },
  {
    domain: "business_momentum",
    metricKey: "customers_total",
    label: "Customers - Total",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "count",
    actual: 2_610_000,
    budget: 2_660_000,
  },

  // Wealth all / eacg
  {
    domain: "wealth",
    metricKey: "fees_total",
    label: "Wealth fees total",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "all",
    actual: 118.2,
    budget: 112.6,
  },
  {
    domain: "wealth",
    metricKey: "eacg_fees_total",
    label: "EACG wealth fees",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "eacg",
    actual: 23.4,
    budget: 24.0,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    feeType: "total",
  },
  {
    domain: "wealth",
    metricKey: "eacg_fees_transactional",
    label: "EACG transactional fees",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "eacg",
    actual: 18.9,
    budget: 19.3,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    feeType: "transactional",
  },
  {
    domain: "wealth",
    metricKey: "eacg_fees_recurring",
    label: "EACG recurring fees",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "eacg",
    actual: 4.5,
    budget: 4.7,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    feeType: "recurring",
  },
  {
    domain: "wealth",
    metricKey: "eacg_txn_investment",
    label: "EACG transactional - Investment",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "eacg",
    actual: 6.2,
    budget: 6.3,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    feeType: "transactional",
    productLine: "investment",
  },
  {
    domain: "wealth",
    metricKey: "eacg_txn_insurance",
    label: "EACG transactional - Insurance",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "eacg",
    actual: 3.4,
    budget: 3.7,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    feeType: "transactional",
    productLine: "insurance",
  },
  {
    domain: "wealth",
    metricKey: "eacg_txn_treasury",
    label: "EACG transactional - Treasury",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "eacg",
    actual: 9.3,
    budget: 9.3,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    feeType: "transactional",
    productLine: "treasury",
  },
  {
    domain: "wealth",
    metricKey: "eacg_rec_investment",
    label: "EACG recurring - Investment",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "eacg",
    actual: 3.3,
    budget: 3.5,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    feeType: "recurring",
    productLine: "investment",
  },
  {
    domain: "wealth",
    metricKey: "eacg_rec_insurance",
    label: "EACG recurring - Insurance",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "eacg",
    actual: 1.2,
    budget: 1.2,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    feeType: "recurring",
    productLine: "insurance",
  },
  {
    domain: "wealth",
    metricKey: "eacg_rec_treasury",
    label: "EACG recurring - Treasury",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "eacg",
    actual: 0.0,
    budget: 0.0,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    feeType: "recurring",
    productLine: "treasury",
  },
  {
    domain: "wealth",
    metricKey: "eacg_aum",
    label: "EACG AUM",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_b",
    clientGroup: "eacg",
    actual: 22.4,
    budget: 24.9,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
  },
  {
    domain: "wealth",
    metricKey: "eacg_deposits_aum",
    label: "EACG Deposits AUM",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "sgd_b",
    clientGroup: "eacg",
    actual: 18.9,
    budget: 21.0,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    productLine: "deposits",
  },
  {
    domain: "wealth",
    metricKey: "eacg_deposits_casa_aum",
    label: "EACG Deposits AUM - CASA",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "sgd_b",
    clientGroup: "eacg",
    actual: 4.4,
    budget: 5.0,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    productLine: "deposits_casa",
  },
  {
    domain: "wealth",
    metricKey: "eacg_deposits_fd_aum",
    label: "EACG Deposits AUM - FD",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "sgd_b",
    clientGroup: "eacg",
    actual: 13.9,
    budget: 15.3,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    productLine: "deposits_fd",
  },
  {
    domain: "wealth",
    metricKey: "eacg_deposits_other_aum",
    label: "EACG Deposits AUM - Others",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "sgd_b",
    clientGroup: "eacg",
    actual: 0.6,
    budget: 0.7,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    productLine: "deposits_other",
  },
  {
    domain: "wealth",
    metricKey: "eacg_invested_aum",
    label: "EACG Invested AUM",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_b",
    clientGroup: "eacg",
    actual: 3.5,
    budget: 3.9,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
    productLine: "invested",
  },
  {
    domain: "wealth",
    metricKey: "eacg_invested_mix_pct",
    label: "EACG invested mix",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    clientGroup: "eacg",
    actual: 15.6,
    budget: 15.7,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
  },
  {
    domain: "wealth",
    metricKey: "eacg_customers_excl_card_solus_k",
    label: "EACG customers excl card solus (k)",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "count",
    clientGroup: "eacg",
    actual: 164_000,
    budget: 171_000,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
  },
  {
    domain: "wealth",
    metricKey: "eacg_wealth_customers_k",
    label: "EACG wealth customers (k)",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "count",
    clientGroup: "eacg",
    actual: 76_000,
    priorYtd: 71_000,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
  },
  {
    domain: "wealth",
    metricKey: "eacg_rm_hc",
    label: "EACG RM headcount",
    periodKey: "2026-04",
    periodType: "month",
    unit: "count",
    clientGroup: "eacg",
    actual: 118,
    budget: 126,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
  },
  {
    domain: "wealth",
    metricKey: "eacg_revenue_per_rm_tr_k",
    label: "EACG revenue per RM T+R (k)",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "count",
    clientGroup: "eacg",
    actual: 198,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
  },
  {
    domain: "wealth",
    metricKey: "eacg_revenue_per_rm_txn_k",
    label: "EACG revenue per RM transactional (k)",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "count",
    clientGroup: "eacg",
    actual: 160,
    wealthChannel: "gpfs",
    wealthUnit: "eacg",
  },

  // Wealth ACG ONLY (synthetic demo values)
  {
    domain: "wealth",
    metricKey: "acg_fees_total",
    label: "ACG wealth fees total",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 94.8,
    budget: 88.6,
    priorYtd: 74.2,
  },
  {
    domain: "wealth",
    metricKey: "acg_fees_total",
    label: "ACG wealth fees total",
    periodKey: "2026-02",
    periodType: "month",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 18.4,
  },
  {
    domain: "wealth",
    metricKey: "acg_fees_total",
    label: "ACG wealth fees total",
    periodKey: "2026-03",
    periodType: "month",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 25.7,
  },
  {
    domain: "wealth",
    metricKey: "acg_fees_total",
    label: "ACG wealth fees total",
    periodKey: "2026-04",
    periodType: "month",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 21.3,
  },
  {
    domain: "wealth",
    metricKey: "acg_fees_transactional",
    label: "ACG transactional fees",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 77.6,
    budget: 74.1,
    priorYtd: 57.0,
  },
  {
    domain: "wealth",
    metricKey: "acg_fees_recurring",
    label: "ACG recurring fees",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 17.2,
    budget: 14.5,
    priorYtd: 17.2,
  },
  {
    domain: "wealth",
    metricKey: "acg_txn_investment",
    label: "ACG transactional - Investment",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 25.3,
    budget: 21.5,
    priorYtd: 13.0,
  },
  {
    domain: "wealth",
    metricKey: "acg_txn_insurance",
    label: "ACG transactional - Insurance",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 11.4,
    budget: 12.3,
    priorYtd: 9.4,
  },
  {
    domain: "wealth",
    metricKey: "acg_txn_treasury",
    label: "ACG transactional - Treasury",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 40.9,
    budget: 40.3,
    priorYtd: 34.6,
  },
  {
    domain: "wealth",
    metricKey: "acg_rec_investment",
    label: "ACG recurring - Investment",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 12.8,
    budget: 10.9,
    priorYtd: 12.0,
  },
  {
    domain: "wealth",
    metricKey: "acg_rec_insurance",
    label: "ACG recurring - Insurance",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 4.4,
    budget: 3.6,
    priorYtd: 5.2,
  },
  {
    domain: "wealth",
    metricKey: "acg_rec_treasury",
    label: "ACG recurring - Treasury",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    clientGroup: "acg",
    actual: 0.0,
    budget: 0.0,
    priorYtd: 0.0,
  },
  {
    domain: "wealth",
    metricKey: "acg_aum",
    label: "ACG AUM",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_b",
    clientGroup: "acg",
    actual: 58.9,
    budget: 59.6,
    priorYtd: 55.2,
  },
  {
    domain: "wealth",
    metricKey: "acg_deposits_aum",
    label: "ACG Deposits AUM",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "sgd_b",
    clientGroup: "acg",
    actual: 45.3,
    budget: 46.0,
    priorYtd: 43.5,
  },
  {
    domain: "wealth",
    metricKey: "acg_deposits_casa_aum",
    label: "ACG Deposits AUM - CASA",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "sgd_b",
    clientGroup: "acg",
    actual: 11.2,
    budget: 11.4,
    priorYtd: 10.1,
  },
  {
    domain: "wealth",
    metricKey: "acg_deposits_fd_aum",
    label: "ACG Deposits AUM - FD",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "sgd_b",
    clientGroup: "acg",
    actual: 33.4,
    budget: 33.9,
    priorYtd: 32.5,
  },
  {
    domain: "wealth",
    metricKey: "acg_deposits_other_aum",
    label: "ACG Deposits AUM - Others",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "sgd_b",
    clientGroup: "acg",
    actual: 0.7,
    budget: 0.7,
    priorYtd: 0.9,
  },
  {
    domain: "wealth",
    metricKey: "acg_invested_aum",
    label: "ACG Invested AUM",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_b",
    clientGroup: "acg",
    actual: 13.6,
    budget: 13.6,
    priorYtd: 11.7,
  },
  {
    domain: "wealth",
    metricKey: "acg_invested_mix_pct",
    label: "ACG invested mix",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    clientGroup: "acg",
    actual: 23.1,
    budget: 22.8,
    priorYtd: 21.2,
  },
  {
    domain: "wealth",
    metricKey: "acg_customers_excl_card_solus_k",
    label: "ACG customers excl card solus (k)",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "count",
    clientGroup: "acg",
    actual: 52_000,
    budget: 54_000,
    priorYtd: 49_000,
  },
  {
    domain: "wealth",
    metricKey: "acg_wealth_customers_k",
    label: "ACG wealth customers (k)",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "count",
    clientGroup: "acg",
    actual: 21_000,
    priorYtd: 20_000,
  },
  {
    domain: "wealth",
    metricKey: "acg_rm_hc",
    label: "ACG RM headcount",
    periodKey: "2026-02",
    periodType: "month",
    unit: "count",
    clientGroup: "acg",
    actual: 158,
    budget: 172,
  },
  {
    domain: "wealth",
    metricKey: "acg_rm_hc",
    label: "ACG RM headcount",
    periodKey: "2026-03",
    periodType: "month",
    unit: "count",
    clientGroup: "acg",
    actual: 157,
    budget: 172,
  },
  {
    domain: "wealth",
    metricKey: "acg_revenue_per_rm_tr_k",
    label: "ACG revenue per RM T+R (k)",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "count",
    clientGroup: "acg",
    actual: 468,
  },
  {
    domain: "wealth",
    metricKey: "acg_revenue_per_rm_txn_k",
    label: "ACG revenue per RM transactional (k)",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "count",
    clientGroup: "acg",
    actual: 396,
  },

  // Deposit NIM
  {
    domain: "deposit_nim",
    metricKey: "external_nim_pct",
    label: "External NIM",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    actual: 2.04,
  },
  {
    domain: "deposit_nim",
    metricKey: "deposit_nim_pct",
    label: "Deposit NIM",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    actual: 0.66,
  },
  {
    domain: "deposit_nim",
    metricKey: "deposit_rate_pct",
    label: "Customer deposit rate",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    actual: 2.12,
  },

  // CASA product rates
  {
    domain: "casa_product_rates",
    metricKey: "fm_casa_rate_pct",
    label: "FM CASA rate",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    actual: 0.36,
  },
  {
    domain: "casa_product_rates",
    metricKey: "one_account_rate_pct",
    label: "One Account rate",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    actual: 0.49,
  },

  // Loan NIM
  {
    domain: "loan_nim",
    metricKey: "loan_nim_total_pct",
    label: "Loan NIM - Total",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    actual: 1.09,
  },
  {
    domain: "loan_nim",
    metricKey: "loan_nim_mortgage_pct",
    label: "Loan NIM - Mortgage",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    actual: 0.87,
  },
  {
    domain: "loan_nim",
    metricKey: "loan_nim_cards_pct",
    label: "Loan NIM - Cards",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "pct",
    actual: 3.02,
  },

  // Credit costs
  {
    domain: "credit_costs",
    metricKey: "secured_ncl_sp_m",
    label: "Secured NCL/SP",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 7.8,
    budget: 9.6,
  },
  {
    domain: "credit_costs",
    metricKey: "unsecured_ncl_sp_m",
    label: "Unsecured NCL/SP",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "lcy_m",
    actual: 16.3,
    budget: 51.9,
  },
  {
    domain: "credit_costs",
    metricKey: "tcc_bps",
    label: "Total credit cost (bps)",
    periodKey: "2026-04",
    periodType: "ytd",
    unit: "bps",
    actual: 38,
    budget: 52,
  },
];

function currencyForUnit(unit: Unit): "MYR" | "SGD" {
  return unit === "sgd_b" ? "SGD" : "MYR";
}

function deriveGpfsWealthUnit(row: SeedRow): WealthUnit {
  if (row.wealthUnit) return row.wealthUnit;
  if (row.clientGroup === "acg") return "acg";
  if (row.clientGroup === "eacg") return "eacg";
  return "all";
}

async function replaceMyPfsRows(ctx: MutationCtx) {
  const existingFacts = await ctx.db
    .query("facts")
    .withIndex("by_country_segment", (q) =>
      q.eq("countryCode", "MY").eq("segment", "pfs"),
    )
    .collect();
  for (const row of existingFacts) {
    await ctx.db.delete(row._id);
  }

  const existingDefinitions = await ctx.db.query("metricDefinitions").collect();
  const byMetricKey = new Map(existingDefinitions.map((d) => [d.metricKey, d]));
  for (const row of rows) {
    const metadata =
      row.domain === "wealth"
        ? {
            wealthChannel: row.wealthChannel ?? "gpfs",
            wealthUnit: deriveGpfsWealthUnit(row),
            feeType: row.feeType ?? "all",
            productLine: row.productLine ?? "all",
          }
        : undefined;
    const existing = byMetricKey.get(row.metricKey);
    if (!existing) {
      const insertedId = await ctx.db.insert("metricDefinitions", {
        metricKey: row.metricKey,
        label: row.label,
        domain: row.domain,
        unit: row.unit,
        sortOrder: 999,
        metadata,
      });
      byMetricKey.set(row.metricKey, {
        _id: insertedId,
        _creationTime: Date.now(),
        metricKey: row.metricKey,
        label: row.label,
        domain: row.domain,
        unit: row.unit,
        sortOrder: 999,
        metadata,
      });
      continue;
    }
    if (metadata) {
      await ctx.db.patch(existing._id, { metadata });
    }
  }

  let inserted = 0;
  for (const row of rows) {
    const common = {
      countryCode: "MY" as const,
      segment: "pfs" as const,
      clientGroup: row.clientGroup ?? ("all" as ClientGroup),
      periodKey: row.periodKey,
      periodType: row.periodType,
      metricKey: row.metricKey,
      wealthChannel: (row.wealthChannel ?? "gpfs") as WealthChannel,
      wealthUnit: deriveGpfsWealthUnit(row),
      feeType: row.feeType,
      productLine: row.productLine,
      asOf: AS_OF,
      updatedAt: NOW,
    };

    if (typeof row.actual === "number") {
      await ctx.db.insert("facts", {
        ...common,
        scenario: "actual",
        value: row.actual,
        currency: currencyForUnit(row.unit),
      });
      inserted += 1;
    }
    if (typeof row.budget === "number") {
      await ctx.db.insert("facts", {
        ...common,
        scenario: "budget",
        value: row.budget,
        currency: currencyForUnit(row.unit),
      });
      inserted += 1;
    }
    if (typeof row.priorYtd === "number") {
      await ctx.db.insert("facts", {
        ...common,
        scenario: "prior_ytd",
        value: row.priorYtd,
        currency: currencyForUnit(row.unit),
      });
      inserted += 1;
    }
  }

  return { inserted, deleted: existingFacts.length, asOf: AS_OF };
}

export const seedPfsMalaysiaInternal = internalMutation({
  args: {},
  handler: async (ctx) => {
    await replaceMyPfsRows(ctx);
  },
});

export const seedPfsMalaysia = mutation({
  args: {},
  returns: v.object({
    inserted: v.number(),
    deleted: v.number(),
    asOf: v.string(),
  }),
  handler: async (ctx) => {
    return await replaceMyPfsRows(ctx);
  },
});
