import type { ChatCompletionTool } from "openai/resources/chat/completions";
import { humanizeKey } from "@/lib/data/labels";
import { resolvePersonalBankingGroupSegments } from "@/config/business-context";
import type { PersonalBankingCustomerGroupId } from "@/config/business-context";
import type {
  DashboardPayload,
  PersonaLens,
  Provenance,
  CountryCode,
  DrilldownTopic,
  Period,
  ProductCode,
  SegmentCode,
} from "@/lib/data/types";
import {
  enrichPerformanceResult,
  enrichPricingResult,
  enrichSegmentsResult,
} from "@/lib/agent/context-enrichment";
import {
  analyzePlanVariance,
  getCustomerSegments,
  getDrilldown,
  getOperationalMetrics,
  getPersonalBankingBusinessShape,
  getPersonalBankingCreditCosts,
  getPersonalBankingDepositNim,
  getPrivateWealthMetrics,
  getPersonalBankingLoanNim,
  getPersonalBankingMomentum,
  getPersonalBankingWealthMetrics,
  getPerformanceVsPlan,
  getPricingInsights,
  getRecommendedActions,
  getRootCauseAnalysis,
} from "@/lib/data/queries";
import {
  ASEAN_PERSONAL_BANKING_COUNTRIES,
  applyClientGroupDashboardPolicy,
  buildDashboardTitle,
  inferClientGroupFromText,
  inferClientGroupWithHistory,
  inferCountryFromText,
  inferDashboardFlags,
  inferDashboardSections,
  inferDashboardScope,
  inferPerformanceScope,
  inferPeriodLabelFromText,
  inferWealthScope,
  stripPollLogPrefix,
  wantsExplicitCustomerSegmentDashboard,
  type PersonalBankingClientGroup,
} from "@/lib/agent/dashboard-intent";
import {
  businessShapeToDashboardSection,
  casaGrowthToDashboardSection,
  creditCostsToDashboardSection,
  depositNimToDashboardSection,
  drilldownToDashboardSection,
  loanNimToDashboardSection,
  operationsToDashboardSection,
  performanceToDashboardSection,
  pricingToDashboardSection,
  rootCauseToDashboardSection,
  segmentsToDashboardSection,
  wealthMomentumToDashboardSection,
  type DashboardSection,
} from "@/lib/dashboard/build-sections";
import { buildDashboardUrl, createDashboardToken } from "@/lib/dashboard/tokens";

export interface ToolContext {
  lens: PersonaLens;
  userMessage?: string;
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
}

function domainLabelForIncludes(
  includes: ReturnType<typeof resolveDashboardIncludes>,
  clientGroup?: PersonalBankingClientGroup,
): string {
  if (includes.includeBusinessShape) return "Personal Banking Business Shape";
  if (
    includes.includeCasaGrowth &&
    includes.includeWealthMomentum &&
    !includes.includePerformance &&
    !includes.includeSegments
  ) {
    return clientGroup === "emerging_affluent" ? "Emerging Affluent Business Momentum" : "Business Momentum";
  }
  if (includes.includeCasaGrowth) return "CASA Growth";
  if (includes.includeWealthMomentum) return "Wealth Momentum";
  if (includes.includeDepositNim) return "Deposit NIM";
  if (includes.includeLoanNim) return "Loan NIM";
  if (includes.includeCreditCosts) return "Credit Costs";
  if (includes.includeSegments) {
    if (clientGroup === "emerging_affluent") return "Mass Segment Health";
    if (clientGroup === "affluent") return "Affluent Segment Health";
    return "Customer Segments";
  }
  if (includes.includePricing) return "Dynamic Pricing";
  if (includes.includeOperations) return "Operational Efficiency";
  if (includes.includeRootCause) return "Root Cause Analysis";
  if (includes.includePerformance) return "Performance vs Plan";
  return "Executive Overview";
}

function buildScopedTitle(params: {
  scopeLabel?: string;
  clientGroup?: PersonalBankingClientGroup;
  periodLabel?: string;
  includes: ReturnType<typeof resolveDashboardIncludes>;
  fallbackTitle: string;
}): string {
  const domainLabel = domainLabelForIncludes(params.includes, params.clientGroup);
  if (!params.scopeLabel) return params.fallbackTitle;
  return buildDashboardTitle({
    scopeLabel: params.scopeLabel,
    clientGroup: params.clientGroup,
    domainLabel,
    periodLabel: params.periodLabel,
  });
}

function buildDashboardSubtitle(params: {
  countryCode?: CountryCode;
  scopeLabel?: string;
  clientGroup?: PersonalBankingClientGroup;
  periodType?: "month" | "ytd";
  includeGroupRollup?: boolean;
}): string | undefined {
  if (!params.scopeLabel) return undefined;

  const period =
    params.periodType === "month" ? "Month" : params.periodType === "ytd" ? "YTD" : undefined;
  const segment =
    params.clientGroup && params.clientGroup !== "all"
      ? ` · ${humanizeKey(params.clientGroup)} segment`
      : "";

  if (params.includeGroupRollup) {
    return `Scope: ${params.scopeLabel}${segment} multi-market comparison (MY authoritative; SG/TH/ID/VN limited stub coverage) plus GROUP rollup.${period ? ` Period: ${period}.` : ""}`;
  }
  if (!params.countryCode) return undefined;

  if (params.countryCode === "GROUP") {
    return `Scope: ${params.scopeLabel}${segment} (SGD consolidated rollup).${period ? ` Period: ${period}.` : ""}`;
  }
  if (params.clientGroup && params.clientGroup !== "all" && params.countryCode === "MY") {
    return `Scope: ${params.scopeLabel}${segment} (authoritative Retail Wealth data; other ASEAN markets are stubs).${period ? ` Period: ${period}.` : ""}`;
  }
  return `Scope: ${params.scopeLabel}${segment} (local market view).${period ? ` Period: ${period}.` : ""}`;
}

function resolveDashboardIncludes(
  args: Record<string, unknown>,
  userMessage?: string,
  clientGroup?: PersonalBankingClientGroup,
): {
  includePerformance: boolean;
  includeCasaGrowth: boolean;
  includeSegments: boolean;
  includePricing: boolean;
  includeOperations: boolean;
  includeRootCause: boolean;
  includeBusinessShape: boolean;
  includeWealthMomentum: boolean;
  includeDepositNim: boolean;
  includeLoanNim: boolean;
  includeCreditCosts: boolean;
} {
  const hintText = [
    String(args.title ?? ""),
    String(args.subtitle ?? ""),
    userMessage ? stripPollLogPrefix(userMessage) : "",
  ]
    .join(" ")
    .toLowerCase();
  const inferredFromMessage = userMessage
    ? inferDashboardSections(userMessage)
    : inferDashboardSections(hintText);
  const inferredFromHints = inferDashboardSections(hintText);
  const explicitIncludeSegments = args.include_segments === true;
  const strictCasaGrowth =
    inferredFromMessage.flags.include_casa_growth &&
    !inferredFromMessage.flags.include_segments;

  let includeCasaGrowth =
    args.include_casa_growth === true ||
    inferredFromMessage.flags.include_casa_growth ||
    inferredFromHints.flags.include_casa_growth;

  let includeSegments = strictCasaGrowth
    ? false
    : explicitIncludeSegments ||
      inferredFromMessage.flags.include_segments ||
      inferredFromHints.flags.include_segments;
  let includePricing =
    args.include_pricing === true ||
    inferredFromMessage.flags.include_pricing ||
    inferredFromHints.flags.include_pricing;
  let includeOperations =
    args.include_operations === true ||
    inferredFromMessage.flags.include_operations ||
    inferredFromHints.flags.include_operations;
  let includeRootCause =
    args.include_root_cause === true ||
    inferredFromMessage.flags.include_root_cause ||
    inferredFromHints.flags.include_root_cause;
  let includeBusinessShape =
    args.include_business_shape === true ||
    inferredFromMessage.flags.include_business_shape ||
    inferredFromHints.flags.include_business_shape;
  let includeWealthMomentum =
    args.include_wealth_momentum === true ||
    inferredFromMessage.flags.include_wealth_momentum ||
    inferredFromHints.flags.include_wealth_momentum;
  let includeDepositNim =
    args.include_deposit_nim === true ||
    inferredFromMessage.flags.include_deposit_nim ||
    inferredFromHints.flags.include_deposit_nim;
  let includeLoanNim =
    args.include_loan_nim === true ||
    inferredFromMessage.flags.include_loan_nim ||
    inferredFromHints.flags.include_loan_nim;
  let includeCreditCosts =
    args.include_credit_costs === true ||
    inferredFromMessage.flags.include_credit_costs ||
    inferredFromHints.flags.include_credit_costs;
  let hasTopic =
    includeCasaGrowth ||
    includeSegments ||
    includePricing ||
    includeOperations ||
    includeRootCause ||
    includeBusinessShape ||
    includeWealthMomentum ||
    includeDepositNim ||
    includeLoanNim ||
    includeCreditCosts;
  let includePerformance =
    args.include_performance === false && !includeCasaGrowth
      ? false
      : args.include_performance === true
        ? true
        : includeCasaGrowth
          ? true
          : hasTopic
            ? false
            : inferredFromMessage.flags.include_performance ||
              inferredFromHints.flags.include_performance ||
              true;

  if (clientGroup && clientGroup !== "all") {
    const adjusted = applyClientGroupDashboardPolicy({
      flags: {
        include_performance: includePerformance,
        include_casa_growth: includeCasaGrowth,
        include_segments: includeSegments,
        include_pricing: includePricing,
        include_operations: includeOperations,
        include_root_cause: includeRootCause,
        include_business_shape: includeBusinessShape,
        include_wealth_momentum: includeWealthMomentum,
        include_deposit_nim: includeDepositNim,
        include_loan_nim: includeLoanNim,
        include_credit_costs: includeCreditCosts,
      },
      requiredDomains: inferredFromMessage.requiredDomains,
      titleSuffix: inferredFromMessage.titleSuffix,
      clientGroup,
      message: userMessage ?? hintText,
      explicitIncludeSegments,
    });
    includePerformance = adjusted.flags.include_performance;
    includeCasaGrowth = adjusted.flags.include_casa_growth;
    includeSegments = adjusted.flags.include_segments;
    includePricing = adjusted.flags.include_pricing;
    includeOperations = adjusted.flags.include_operations;
    includeRootCause = adjusted.flags.include_root_cause;
    includeBusinessShape = adjusted.flags.include_business_shape;
    includeWealthMomentum = adjusted.flags.include_wealth_momentum;
    includeDepositNim = adjusted.flags.include_deposit_nim;
    includeLoanNim = adjusted.flags.include_loan_nim;
    includeCreditCosts = adjusted.flags.include_credit_costs;
    hasTopic =
      includeCasaGrowth ||
      includeSegments ||
      includePricing ||
      includeOperations ||
      includeRootCause ||
      includeBusinessShape ||
      includeWealthMomentum ||
      includeDepositNim ||
      includeLoanNim ||
      includeCreditCosts;
  } else if (
    includeSegments &&
    userMessage &&
    !wantsExplicitCustomerSegmentDashboard(userMessage, clientGroup)
  ) {
    includeSegments = explicitIncludeSegments;
  }

  return {
    includePerformance,
    includeCasaGrowth,
    includeSegments,
    includePricing,
    includeOperations,
    includeRootCause,
    includeBusinessShape,
    includeWealthMomentum,
    includeDepositNim,
    includeLoanNim,
    includeCreditCosts,
  };
}

function preferredTitleForIncludes(
  includes: ReturnType<typeof resolveDashboardIncludes>,
  clientGroup?: PersonalBankingClientGroup,
): string {
  if (
    includes.includeCasaGrowth &&
    includes.includeWealthMomentum &&
    !includes.includePerformance &&
    !includes.includeSegments
  ) {
    return clientGroup === "emerging_affluent"
      ? "Emerging Affluent Business Momentum Dashboard"
      : "Business Momentum Dashboard";
  }
  if (includes.includeCasaGrowth) return "CASA Growth Dashboard";
  if (includes.includeBusinessShape) return "Personal Banking Business Shape Dashboard";
  if (includes.includeWealthMomentum) return "Personal Banking Wealth Momentum Dashboard";
  if (includes.includeDepositNim) return "Personal Banking Deposit NIM Dashboard";
  if (includes.includeLoanNim) return "Personal Banking Loan NIM Dashboard";
  if (includes.includeCreditCosts) return "Personal Banking Credit Cost Dashboard";
  if (includes.includeSegments) {
    if (clientGroup === "emerging_affluent") return "Emerging Affluent Mass Segment Dashboard";
    if (clientGroup === "affluent") return "Affluent Affluent Segment Dashboard";
    return "Customer Segment Dashboard";
  }
  if (includes.includePricing) return "Dynamic Pricing Dashboard";
  if (includes.includeOperations) return "Operational Efficiency Dashboard";
  if (includes.includeRootCause) return "Root Cause Dashboard";
  return "ASEAN Retail Performance vs Plan";
}

function normalizeDashboardTitle(params: {
  requestedTitle: string;
  includes: ReturnType<typeof resolveDashboardIncludes>;
  clientGroup?: PersonalBankingClientGroup;
}): string {
  const preferred = preferredTitleForIncludes(params.includes, params.clientGroup);
  const text = params.requestedTitle.trim();
  if (!text) return preferred;
  const lower = text.toLowerCase();
  if (/\bcasa\s+growth\b|\bcasa\b/.test(lower) && !params.includes.includeCasaGrowth) {
    return preferred;
  }
  if (/\bsegment|churn|nps|digital adoption\b/.test(lower) && !params.includes.includeSegments) {
    return preferred;
  }
  if (/\bwealth momentum|aum|fees\b/.test(lower) && !params.includes.includeWealthMomentum) {
    return preferred;
  }
  if (/\bdeposit nim\b/.test(lower) && !params.includes.includeDepositNim) return preferred;
  if (/\bloan nim\b/.test(lower) && !params.includes.includeLoanNim) return preferred;
  if (/\bcredit cost\b/.test(lower) && !params.includes.includeCreditCosts) return preferred;
  if (/\bperformance|vs plan\b/.test(lower) && !params.includes.includePerformance) {
    return preferred;
  }
  return text;
}

function isWealthMomentumPrompt(message?: string): boolean {
  if (!message) return false;
  const normalized = stripPollLogPrefix(message).toLowerCase();
  return /\b(momentum|ytd|year[-\s]?to[-\s]?date|aum|wealth|fees)\b/.test(normalized);
}

const COUNTRY_SECTION_PREFIX: Record<Exclude<CountryCode, "GROUP">, string> = {
  MY: "Malaysia",
  SG: "Singapore",
  TH: "Thailand",
  ID: "Indonesia",
  VN: "Vietnam",
};

function prefixDashboardSection(
  section: DashboardSection,
  prefix: string,
): DashboardSection {
  return {
    metrics: section.metrics?.map((metric) => ({
      ...metric,
      label: `${prefix} · ${metric.label}`,
    })),
    charts: section.charts?.map((chart) => ({
      ...chart,
      title: `${prefix} — ${chart.title}`,
    })),
    tables: section.tables?.map((table) => ({
      ...table,
      title: `${prefix} — ${table.title}`,
    })),
  };
}

async function getAseanSegmentMomentumBundle(params: {
  clientGroup: Exclude<PersonalBankingClientGroup, "all">;
  periodKey?: string;
  periodType?: "month" | "ytd";
  scenario?: "actual" | "budget" | "prior_ytd";
}) {
  const sharedScope = {
    segment: "personal_banking" as const,
    clientGroup: params.clientGroup,
    periodKey: params.periodKey,
    periodType: params.periodType,
    scenario: params.scenario,
  };

  const countries = await Promise.all(
    ASEAN_PERSONAL_BANKING_COUNTRIES.map(async (countryCode) => {
      const [momentum, wealth] = await Promise.all([
        getPersonalBankingMomentum({ ...sharedScope, countryCode }),
        getPersonalBankingWealthMetrics({ ...sharedScope, countryCode }),
      ]);
      return { countryCode, momentum, wealth };
    }),
  );

  const [rollupMomentum, rollupWealth] = await Promise.all([
    getPersonalBankingMomentum({ ...sharedScope, countryCode: "GROUP" }),
    getPersonalBankingWealthMetrics({ ...sharedScope, countryCode: "GROUP" }),
  ]);

  return {
    scope: {
      countryCode: "GROUP" as const,
      segment: "personal_banking" as const,
      clientGroup: params.clientGroup,
      wealthChannel: "retail_wealth" as const,
      note: `${humanizeKey(params.clientGroup)} is ASEAN-wide; response includes per-country plus GROUP rollup.`,
    },
    rollup: {
      momentum: rollupMomentum,
      wealth: rollupWealth,
    },
    countries,
    provenance: [
      ...(rollupMomentum.provenance ?? []),
      ...(rollupWealth.provenance ?? []),
      ...countries.flatMap((entry) => [
        ...(entry.momentum.provenance ?? []),
        ...(entry.wealth.provenance ?? []),
      ]),
    ],
  };
}

async function mergeAseanSegmentMomentumSections(params: {
  payload: DashboardPayload;
  clientGroup: Exclude<PersonalBankingClientGroup, "all">;
  includeCasaGrowth: boolean;
  includeWealthMomentum: boolean;
  periodKey?: string;
  periodType?: "month" | "ytd";
  scenario?: "actual" | "budget" | "prior_ytd";
}): Promise<void> {
  const bundle = await getAseanSegmentMomentumBundle({
    clientGroup: params.clientGroup,
    periodKey: params.periodKey,
    periodType: params.periodType,
    scenario: params.scenario,
  });

  for (const entry of bundle.countries) {
    const prefix = COUNTRY_SECTION_PREFIX[entry.countryCode];
    if (params.includeCasaGrowth) {
      mergeSections(
        params.payload,
        prefixDashboardSection(
          casaGrowthToDashboardSection({ momentum: entry.momentum }),
          prefix,
        ),
      );
    }
    if (params.includeWealthMomentum) {
      mergeSections(
        params.payload,
        prefixDashboardSection(
          wealthMomentumToDashboardSection({
            momentum: entry.momentum,
            wealth: entry.wealth,
          }),
          prefix,
        ),
      );
    }
  }

  if (params.includeCasaGrowth) {
    mergeSections(
      params.payload,
      prefixDashboardSection(
        casaGrowthToDashboardSection({ momentum: bundle.rollup.momentum }),
        "ASEAN Group Rollup",
      ),
    );
  }
  if (params.includeWealthMomentum) {
    mergeSections(
      params.payload,
      prefixDashboardSection(
        wealthMomentumToDashboardSection({
          momentum: bundle.rollup.momentum,
          wealth: bundle.rollup.wealth,
        }),
        "ASEAN Group Rollup",
      ),
    );
  }

  params.payload.provenance = [
    ...(params.payload.provenance ?? []),
    ...bundle.provenance,
  ];
}

const COUNTRY_CODES = new Set<string>(["SG", "MY", "TH", "ID", "VN", "GROUP"]);

const PRODUCT_CODES = new Set<string>([
  "deposits",
  "mortgages",
  "cards",
  "personal_loans",
  "wealth",
  "fx",
]);

const SEGMENT_CODES = new Set<string>(["mass", "affluent", "privilege"]);

const PERIOD_VALUES = new Set<string>(["mtd", "qtd", "ytd"]);
const PERSONAL_BANKING_PERIOD_VALUES = new Set<string>(["month", "ytd"]);
const PERSONAL_BANKING_CLIENT_GROUP_VALUES = new Set<string>(["all", "affluent", "emerging_affluent", "hnw"]);
const PRIVATE_WEALTH_UNIT_VALUES = new Set<string>(["all", "private_bank", "private_client"]);

const DRILLDOWN_TOPICS = new Set<string>([
  "performance",
  "segments",
  "pricing",
  "operations",
  "narrative",
]);

function asCountries(value: unknown): CountryCode[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const codes = value.filter(
    (item): item is CountryCode =>
      typeof item === "string" && COUNTRY_CODES.has(item),
  );
  return codes.length ? codes : undefined;
}

function asProducts(value: unknown): ProductCode[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const codes = value.filter(
    (item): item is ProductCode =>
      typeof item === "string" && PRODUCT_CODES.has(item),
  );
  return codes.length ? codes : undefined;
}

function asSegments(value: unknown): SegmentCode[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const codes = value.filter(
    (item): item is SegmentCode =>
      typeof item === "string" && SEGMENT_CODES.has(item),
  );
  return codes.length ? codes : undefined;
}

function asPeriod(value: unknown): Period | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  return PERIOD_VALUES.has(normalized) ? (normalized as Period) : undefined;
}

function asPersonalBankingPeriodType(value: unknown): "month" | "ytd" | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  return PERSONAL_BANKING_PERIOD_VALUES.has(normalized)
    ? (normalized as "month" | "ytd")
    : undefined;
}

function asPersonalBankingClientGroup(
  value: unknown,
): "all" | "affluent" | "emerging_affluent" | "hnw" | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  return PERSONAL_BANKING_CLIENT_GROUP_VALUES.has(normalized)
    ? (normalized as "all" | "affluent" | "emerging_affluent" | "hnw")
    : undefined;
}

function asPrivateWealthUnit(value: unknown): "all" | "private_bank" | "private_client" | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  return PRIVATE_WEALTH_UNIT_VALUES.has(normalized)
    ? (normalized as "all" | "private_bank" | "private_client")
    : undefined;
}

function asPersonalBankingScenario(
  value: unknown,
): "actual" | "budget" | "prior_ytd" | undefined {
  if (value === "actual" || value === "budget" || value === "prior_ytd") {
    return value;
  }
  return undefined;
}

function asCountry(value: unknown): CountryCode | undefined {
  if (typeof value !== "string" || !COUNTRY_CODES.has(value)) return undefined;
  return value as CountryCode;
}

function asProduct(value: unknown): ProductCode | undefined {
  if (typeof value !== "string" || !PRODUCT_CODES.has(value)) return undefined;
  return value as ProductCode;
}

function resolvePerformanceToolArgs(
  args: Record<string, unknown>,
  context: ToolContext,
): {
  countries?: CountryCode[];
  country?: CountryCode;
  period?: Period;
  products?: ProductCode[];
} {
  const requestedCountry = asCountry(args.country) ?? asCountry(args.country_code);
  const scope = inferPerformanceScope({
    message: context.userMessage ?? "",
    lens: context.lens,
    conversationHistory: context.conversationHistory,
    requestedCountry,
    requestedCountries: asCountries(args.countries),
  });
  return {
    countries: scope.countries,
    country: scope.country,
    period: asPeriod(args.period),
    products: asProducts(args.products),
  };
}

function asDrilldownTopic(value: unknown): DrilldownTopic {
  if (typeof value !== "string") return "performance";
  const normalized = value.trim().toLowerCase();
  return DRILLDOWN_TOPICS.has(normalized)
    ? (normalized as DrilldownTopic)
    : "performance";
}

function mergeSections(
  target: DashboardPayload,
  section: DashboardSection,
): void {
  if (section.metrics?.length) {
    target.metrics = [...(target.metrics ?? []), ...section.metrics];
  }
  if (section.charts?.length) {
    target.charts = [...(target.charts ?? []), ...section.charts];
  }
  if (section.tables?.length) {
    target.tables = [...(target.tables ?? []), ...section.tables];
  }
}

export const TOOL_DEFINITIONS: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_performance_vs_plan",
      description:
        "Get ASEAN retail performance vs plan from Convex facts (SGD normalized): revenue_sgd_m, NII, CASA growth, loan book, net new customers, cost-to-income.",
      parameters: {
        type: "object",
        properties: {
          countries: {
            type: "array",
            items: { type: "string" },
            description: "Filter by country codes: SG, MY, TH, ID, VN, GROUP",
          },
          products: {
            type: "array",
            items: { type: "string" },
            description:
              "Filter by product: deposits, mortgages, cards, personal_loans, wealth, fx",
          },
          period: {
            type: "string",
            description: "Time period, e.g. MTD",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_business_shape",
      description:
        "Get ASEAN Personal Banking business shape (country view in local currency, GROUP in SGD rollup).",
      parameters: {
        type: "object",
        properties: {
          country_code: {
            type: "string",
            description: "MY, SG, TH, ID, VN, or GROUP",
          },
          period_key: { type: "string", description: "Period key, default 2026-04" },
          period_type: {
            type: "string",
            description: "month or ytd (default ytd)",
          },
          scenario: {
            type: "string",
            description: "actual, budget, prior_ytd (default actual)",
          },
          client_group: {
            type: "string",
            description: "all, affluent, emerging_affluent, hnw",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_wealth_momentum",
      description:
        "Get Retail Wealth stack only (Affluent/Emerging Affluent/all) including fees, AUM, invested mix, customers, and RM metrics.",
      parameters: {
        type: "object",
        properties: {
          country_code: {
            type: "string",
            description: "MY, SG, TH, ID, VN, or GROUP",
          },
          period_key: { type: "string", description: "Period key, default 2026-04" },
          period_type: {
            type: "string",
            description: "month or ytd (default ytd)",
          },
          scenario: {
            type: "string",
            description: "actual, budget, prior_ytd (default actual)",
          },
          client_group: {
            type: "string",
            description: "all, affluent, emerging_affluent, hnw",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_private_wealth",
      description:
        "Get Private Wealth metrics (Private Bank + Private Client) for private banking: fees, AUM, customers, and RM headcount.",
      parameters: {
        type: "object",
        properties: {
          country_code: {
            type: "string",
            description: "Country code; for now Private Wealth stubs are GROUP-level.",
          },
          period_key: { type: "string", description: "Period key, default 2026-03 (Private Wealth demo period)" },
          period_type: {
            type: "string",
            description: "month or ytd (default ytd)",
          },
          scenario: {
            type: "string",
            description: "actual, budget, prior_ytd (default actual)",
          },
          wealth_unit: {
            type: "string",
            description: "all, private_bank, or private_client (default all)",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_deposit_nim",
      description:
        "Get deposit NIM metrics (headline plus CASA product-level rates).",
      parameters: {
        type: "object",
        properties: {
          country_codes: {
            type: "array",
            items: { type: "string" },
            description: "Optional compare set, e.g. [MY, SG, TH, ID, VN]",
          },
          country_code: {
            type: "string",
            description: "MY, SG, TH, ID, VN, or GROUP",
          },
          period_key: { type: "string", description: "Period key, default 2026-04" },
          period_type: {
            type: "string",
            description: "month or ytd (default ytd)",
          },
          scenario: {
            type: "string",
            description: "actual, budget, prior_ytd (default actual)",
          },
          client_group: {
            type: "string",
            description: "all, affluent, emerging_affluent, hnw",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_loan_nim",
      description:
        "Get loan NIM stack and credit-cost context.",
      parameters: {
        type: "object",
        properties: {
          country_code: {
            type: "string",
            description: "MY, SG, TH, ID, VN, or GROUP",
          },
          period_key: { type: "string", description: "Period key, default 2026-04" },
          period_type: {
            type: "string",
            description: "month or ytd (default ytd)",
          },
          scenario: {
            type: "string",
            description: "actual, budget, prior_ytd (default actual)",
          },
          client_group: {
            type: "string",
            description: "all, affluent, emerging_affluent, hnw",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_credit_costs",
      description: "Get credit-cost stack and budget variance.",
      parameters: {
        type: "object",
        properties: {
          country_code: {
            type: "string",
            description: "MY, SG, TH, ID, VN, or GROUP",
          },
          period_key: { type: "string", description: "Period key, default 2026-04" },
          period_type: { type: "string", description: "month or ytd (default ytd)" },
          scenario: {
            type: "string",
            description: "actual, budget, prior_ytd (default actual)",
          },
          client_group: { type: "string", description: "all, affluent, emerging_affluent, hnw" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_customer_segments",
      description:
        "Get customer segment metrics: mass, affluent, privilege — active customers, churn risk, digital adoption, NPS.",
      parameters: {
        type: "object",
        properties: {
          countries: {
            type: "array",
            items: { type: "string" },
          },
          segments: {
            type: "array",
            items: { type: "string" },
            description: "Filter by segment: mass, affluent, privilege",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_pricing_insights",
      description:
        "Get dynamic pricing metrics: our rate vs competitors, margin bps, volume change, recommendations.",
      parameters: {
        type: "object",
        properties: {
          countries: {
            type: "array",
            items: { type: "string" },
          },
          products: {
            type: "array",
            items: { type: "string" },
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_operational_metrics",
      description:
        "Get operational efficiency metrics: cost-to-income, digital vs branch txn share, productivity index.",
      parameters: {
        type: "object",
        properties: {
          countries: {
            type: "array",
            items: { type: "string" },
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_drilldown",
      description:
        "Deep-dive on a specific topic, country, or product (e.g. Malaysia cards performance drivers).",
      parameters: {
        type: "object",
        properties: {
          topic: {
            type: "string",
            description: "Topic to drill into, e.g. cards, revenue, churn",
          },
          country: { type: "string" },
          product: { type: "string" },
        },
        required: ["topic"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "analyze_plan_variance",
      description:
        "Step 1 of causal drill-down on Convex-backed ASEAN performance: explain above/below plan and return lagging countries/products.",
      parameters: {
        type: "object",
        properties: {
          countries: {
            type: "array",
            items: { type: "string" },
            description: "Filter by country codes: SG, MY, TH, ID, VN, GROUP",
          },
          products: {
            type: "array",
            items: { type: "string" },
          },
          country: {
            type: "string",
            description: "Single country focus, e.g. SG for Singapore CASA miss",
          },
          product: {
            type: "string",
            description: "Single product focus, e.g. deposits, cards",
          },
          period: {
            type: "string",
            description: "Time period: mtd, qtd, ytd",
          },
          metric: {
            type: "string",
            description:
              "Metric focus: revenue, nii, casa, loans, customers, cti",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_root_causes",
      description:
        "Step 2 of causal drill-down: identify drivers behind a plan miss — country/product/segment contributors, pricing pressure, and narrative evidence.",
      parameters: {
        type: "object",
        properties: {
          countries: {
            type: "array",
            items: { type: "string" },
          },
          products: {
            type: "array",
            items: { type: "string" },
          },
          country: { type: "string" },
          product: { type: "string" },
          period: { type: "string" },
          metric: {
            type: "string",
            description:
              "Metric focus: revenue, nii, casa, loans, customers, cti",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_recommended_actions",
      description:
        "Step 3 of causal drill-down: surface 2–3 recommended actions to close a plan gap, derived from pricing, narratives, and segment data.",
      parameters: {
        type: "object",
        properties: {
          countries: {
            type: "array",
            items: { type: "string" },
          },
          products: {
            type: "array",
            items: { type: "string" },
          },
          country: { type: "string" },
          product: { type: "string" },
          metric: {
            type: "string",
            description:
              "Metric focus: revenue, nii, casa, loans, customers, cti",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_dashboard_link",
      description:
        "REQUIRED when the user asks to create/show/generate a dashboard. Returns a shareable URL with charts. Keep title and sections aligned: if title says CASA growth, include CASA metrics sections. Set include_* flags to match the topic: CASA growth → include_casa_growth true (and usually include_performance true), segments → include_segments true, pricing → include_pricing true, operations → include_operations true, root cause → include_root_cause true. Retail Wealth taxonomy: Affluent and Emerging Affluent are mutually exclusive client groups — NOT mass/affluent/privilege labels. For client_group=emerging_affluent use business momentum (include_casa_growth + include_wealth_momentum); do NOT include_segments unless the user explicitly asks for mass segment churn/NPS. For client_group=affluent, include_segments maps to affluent/privilege proxy segments only.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Dashboard title" },
          subtitle: { type: "string", description: "Optional subtitle" },
          include_performance: {
            type: "boolean",
            description: "Performance vs plan charts (default true unless another topic is set)",
          },
          include_casa_growth: {
            type: "boolean",
            description:
              "Set true for CASA growth dashboards (deposits_total, deposits_casa, deposits_casa_pct and CASA growth context).",
          },
          include_segments: {
            type: "boolean",
            description:
              "Set true for customer segment / churn / NPS dashboards. Affluent only (affluent/privilege proxy). Do not set for Emerging Affluent unless user explicitly asks for mass segment health.",
          },
          include_pricing: { type: "boolean" },
          include_operations: { type: "boolean" },
          include_drilldown: { type: "boolean" },
          include_root_cause: { type: "boolean" },
          include_business_shape: { type: "boolean" },
          include_wealth_momentum: { type: "boolean" },
          include_deposit_nim: { type: "boolean" },
          include_loan_nim: { type: "boolean" },
          include_credit_costs: { type: "boolean" },
          country_code: {
            type: "string",
            description: "MY, SG, TH, ID, VN, or GROUP for Personal Banking metrics scope",
          },
          client_group: {
            type: "string",
            description: "all, affluent, emerging_affluent, hnw (used for wealth/Personal Banking metrics)",
          },
          period_key: {
            type: "string",
            description: "Personal Banking period key, e.g. 2026-04",
          },
          wealth_unit: {
            type: "string",
            description: "For Private Wealth dashboards: all, private_bank, or private_client",
          },
          countries: {
            type: "array",
            items: { type: "string" },
          },
          products: {
            type: "array",
            items: { type: "string" },
          },
          drilldown_topic: { type: "string" },
          drilldown_country: { type: "string" },
          drilldown_product: { type: "string" },
        },
        required: ["title"],
      },
    },
  },
];

export async function executeTool(
  name: string,
  args: Record<string, unknown>,
  context: ToolContext,
): Promise<{ content: string; dashboardUrl?: string; provenance: Provenance[] }> {
  const { lens } = context;
  if (lens === "private_banking" && name !== "get_private_wealth" && name !== "create_dashboard_link") {
    return {
      content: JSON.stringify({
        error:
          "Morgan persona is restricted to Private Wealth tools. Use get_private_wealth (or create_dashboard_link for Private Wealth dashboard).",
      }),
      provenance: [],
    };
  }

  try {
    switch (name) {
      case "get_performance_vs_plan": {
        const perfArgs = resolvePerformanceToolArgs(args, context);
        const result = enrichPerformanceResult(
          await getPerformanceVsPlan({
            lens,
            countries: perfArgs.countries,
            products: perfArgs.products,
            period: perfArgs.period,
          }),
          lens,
        );
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "get_customer_segments": {
        const result = enrichSegmentsResult(
          await getCustomerSegments({
            lens,
            countries: asCountries(args.countries),
            segments: asSegments(args.segments),
          }),
          lens,
        );
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "get_pricing_insights": {
        const result = enrichPricingResult(
          await getPricingInsights({
            lens,
            countries: asCountries(args.countries),
            products: asProducts(args.products),
          }),
          lens,
        );
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "get_operational_metrics": {
        const result = await getOperationalMetrics({
          lens,
          countries: asCountries(args.countries),
        });
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "get_drilldown": {
        const result = await getDrilldown({
          lens,
          topic: asDrilldownTopic(args.topic),
          country: asCountry(args.country),
          product: asProduct(args.product),
        });
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "analyze_plan_variance": {
        const perfArgs = resolvePerformanceToolArgs(args, context);
        const result = await analyzePlanVariance({
          lens,
          countries: perfArgs.countries,
          products: perfArgs.products,
          period: perfArgs.period,
          country: perfArgs.country,
          product: asProduct(args.product),
          metric: typeof args.metric === "string" ? args.metric : undefined,
        });
        const focusCountry = perfArgs.country;
        const focusProduct = asProduct(args.product);
        const focusMetric =
          typeof args.metric === "string" ? args.metric.trim().toLowerCase() : "";

        const shouldAttachPersonalBankingShape =
          focusCountry !== undefined &&
          focusCountry !== "GROUP" &&
          !focusProduct &&
          lens !== "private_banking" &&
          (focusCountry === "SG" || focusCountry === "MY") &&
          (focusMetric === "" || focusMetric === "revenue" || focusMetric === "revenue_sgd_m");

        if (!shouldAttachPersonalBankingShape) {
          return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
        }

        try {
          const businessShape = await getPersonalBankingBusinessShape({
            countryCode: focusCountry,
            segment: "personal_banking",
            periodType: "ytd",
            scenario: "actual",
          });
          const income = businessShape.rows.find((row) => row.metricKey === "income_total");
          if (!income || typeof income.budget !== "number" || income.budget === 0) {
            return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
          }

          const variancePct = ((income.value - income.budget) / Math.abs(income.budget)) * 100;

          return {
            content: JSON.stringify({
              ...result,
              personalBankingBusinessShapeContext: {
                dataSource: "convex_personal_banking_facts",
                datasetLabel: "Convex Personal Banking business shape (YTD, local currency)",
                metric: "income_total",
                label: income.label,
                actual: income.value,
                budget: income.budget,
                variancePct,
                unit: income.unit,
                currency: income.currency,
                asOf: businessShape.asOf,
                periodKey: businessShape.periodKey,
                periodType: businessShape.periodType,
              },
            }),
            provenance: [...(result.provenance ?? []), ...(businessShape.provenance ?? [])],
          };
        } catch {
          return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
        }
      }

      case "get_root_causes": {
        const perfArgs = resolvePerformanceToolArgs(args, context);
        const result = await getRootCauseAnalysis({
          lens,
          countries: perfArgs.countries,
          products: perfArgs.products,
          period: perfArgs.period,
          country: perfArgs.country,
          product: asProduct(args.product),
          metric: typeof args.metric === "string" ? args.metric : undefined,
        });
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "get_recommended_actions": {
        const perfArgs = resolvePerformanceToolArgs(args, context);
        const result = await getRecommendedActions({
          lens,
          countries: perfArgs.countries,
          products: perfArgs.products,
          country: perfArgs.country,
          product: asProduct(args.product),
          metric: typeof args.metric === "string" ? args.metric : undefined,
        });
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "get_business_shape": {
        if (lens === "private_banking") {
          return {
            content: JSON.stringify({
              error:
                "Morgan lens is Private Wealth-only. Use get_private_wealth for Private Bank/Private Client metrics.",
            }),
            provenance: [],
          };
        }
        const wealthScope = inferWealthScope({
          message: context.userMessage ?? "",
          requestedCountryCode: asCountry(args.country_code),
          conversationHistory: context.conversationHistory,
        });
        const requestedClientGroup = asPersonalBankingClientGroup(args.client_group);
        const inferredClientGroup =
          requestedClientGroup ??
          wealthScope.clientGroup ??
          inferClientGroupFromText(stripPollLogPrefix(context.userMessage ?? ""));
        const shouldRouteToWealthMomentum =
          inferredClientGroup &&
          inferredClientGroup !== "all" &&
          isWealthMomentumPrompt(context.userMessage);
        if (shouldRouteToWealthMomentum) {
          const requestedCountry = asCountry(args.country_code);
          const useAseanBundle = !wealthScope.countryCode && !requestedCountry;
          if (useAseanBundle) {
            const bundle = await getAseanSegmentMomentumBundle({
              clientGroup: inferredClientGroup as Exclude<PersonalBankingClientGroup, "all">,
              periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
              periodType: asPersonalBankingPeriodType(args.period_type),
              scenario: asPersonalBankingScenario(args.scenario),
            });
            return {
              content: JSON.stringify({
                ...bundle,
                redirectedFrom: "get_business_shape",
              }),
              provenance: bundle.provenance,
            };
          }
          const scope = {
            countryCode: requestedCountry ?? wealthScope.countryCode ?? "GROUP",
            segment: "personal_banking" as const,
            periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
            periodType: asPersonalBankingPeriodType(args.period_type),
            scenario: asPersonalBankingScenario(args.scenario),
            clientGroup: inferredClientGroup,
          };
          const [momentum, wealth] = await Promise.all([
            getPersonalBankingMomentum(scope),
            getPersonalBankingWealthMetrics(scope),
          ]);
          return {
            content: JSON.stringify({
              momentum,
              wealth,
              scope: {
                countryCode: scope.countryCode,
                clientGroup: inferredClientGroup,
                wealthChannel: "retail_wealth",
                redirectedFrom: "get_business_shape",
              },
            }),
            provenance: [...(momentum.provenance ?? []), ...(wealth.provenance ?? [])],
          };
        }
        const isGroup = lens === "group";
        const requestedCountry = asCountry(args.country_code);
        const result = await getPersonalBankingBusinessShape({
          countryCode: requestedCountry ?? (isGroup ? "GROUP" : undefined),
          segment: "personal_banking",
          periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
          periodType: asPersonalBankingPeriodType(args.period_type),
          scenario: asPersonalBankingScenario(args.scenario),
          clientGroup: asPersonalBankingClientGroup(args.client_group),
        });
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "get_wealth_momentum": {
        const wealthScope = inferWealthScope({
          message: context.userMessage ?? "",
          requestedCountryCode: asCountry(args.country_code),
          conversationHistory: context.conversationHistory,
        });
        const requestedClientGroup = asPersonalBankingClientGroup(args.client_group);
        const resolvedClientGroup =
          requestedClientGroup ??
          wealthScope.clientGroup ??
          inferClientGroupFromText(stripPollLogPrefix(context.userMessage ?? ""));

        if (lens === "private_banking" && !resolvedClientGroup) {
          return {
            content: JSON.stringify({
              error:
                "get_wealth_momentum is Retail Wealth-only (Affluent/Emerging Affluent). Morgan should use get_private_wealth.",
            }),
            provenance: [],
          };
        }
        const isGroup = lens === "group";
        const requestedCountry = asCountry(args.country_code);
        const useAseanBundle =
          resolvedClientGroup &&
          resolvedClientGroup !== "all" &&
          !wealthScope.countryCode &&
          !requestedCountry;

        if (useAseanBundle) {
          const bundle = await getAseanSegmentMomentumBundle({
            clientGroup: resolvedClientGroup,
            periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
            periodType: asPersonalBankingPeriodType(args.period_type),
            scenario: asPersonalBankingScenario(args.scenario),
          });
          return {
            content: JSON.stringify(bundle),
            provenance: bundle.provenance,
          };
        }

        const scope = {
          countryCode:
            requestedCountry ??
            wealthScope.countryCode ??
            (isGroup ? ("GROUP" as const) : undefined),
          segment: "personal_banking" as const,
          periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
          periodType: asPersonalBankingPeriodType(args.period_type),
          scenario: asPersonalBankingScenario(args.scenario),
          clientGroup: resolvedClientGroup,
        };

        const [momentum, wealth] = await Promise.all([
          getPersonalBankingMomentum(scope),
          getPersonalBankingWealthMetrics(scope),
        ]);
        return {
          content: JSON.stringify({ momentum, wealth, scope }),
          provenance: [...(momentum.provenance ?? []), ...(wealth.provenance ?? [])],
        };
      }

      case "get_private_wealth": {
        if (lens !== "private_banking" && lens !== "group") {
          return {
            content: JSON.stringify({
              error:
                "get_private_wealth is available for Morgan (Private Wealth) and Alex (group-level) only.",
            }),
            provenance: [],
          };
        }
        const requestedCountry = asCountry(args.country_code);
        if (lens === "group" && requestedCountry && requestedCountry !== "GROUP") {
          return {
            content: JSON.stringify({
              error:
                "Alex Private Wealth lens is group-level only. Use country_code GROUP for Private Wealth metrics.",
            }),
            provenance: [],
          };
        }
        const result = await getPrivateWealthMetrics({
          countryCode:
            lens === "group"
              ? "GROUP"
              : requestedCountry ?? ("GROUP" as const),
          periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
          periodType: asPersonalBankingPeriodType(args.period_type),
          scenario: asPersonalBankingScenario(args.scenario),
          wealthUnit: asPrivateWealthUnit(args.wealth_unit),
        });
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "get_deposit_nim": {
        if (lens === "private_banking") {
          return {
            content: JSON.stringify({
              error:
                "Morgan lens is Private Wealth-only. Deposit NIM is in Retail Wealth scope.",
            }),
            provenance: [],
          };
        }
        const isGroup = lens === "group";
        const requestedCountry = asCountry(args.country_code);
        const explicitCountries = (asCountries(args.country_codes) ?? []).filter(
          (code): code is Exclude<CountryCode, "GROUP"> => code !== "GROUP",
        );
        const comparisonCountries: Exclude<CountryCode, "GROUP">[] =
          explicitCountries.length > 0
            ? explicitCountries
            : isGroup && !requestedCountry
              ? ["MY", "SG", "TH", "ID", "VN"]
              : [];

        if (comparisonCountries.length) {
          const countries = await Promise.all(
            comparisonCountries.map((countryCode) =>
              getPersonalBankingDepositNim({
                countryCode,
                segment: "personal_banking",
                periodKey:
                  typeof args.period_key === "string" ? args.period_key : undefined,
                periodType: asPersonalBankingPeriodType(args.period_type),
                scenario: asPersonalBankingScenario(args.scenario),
                clientGroup: asPersonalBankingClientGroup(args.client_group),
              }),
            ),
          );
          if (isGroup && !requestedCountry) {
            const rollup = await getPersonalBankingDepositNim({
              countryCode: "GROUP",
              segment: "personal_banking",
              periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
              periodType: asPersonalBankingPeriodType(args.period_type),
              scenario: asPersonalBankingScenario(args.scenario),
              clientGroup: asPersonalBankingClientGroup(args.client_group),
            });
            return {
              content: JSON.stringify({ rollup, countries }),
              provenance: [
                ...(rollup.provenance ?? []),
                ...countries.flatMap((entry) => entry.provenance ?? []),
              ],
            };
          }
          return {
            content: JSON.stringify({ countries }),
            provenance: countries.flatMap((entry) => entry.provenance ?? []),
          };
        }

        const result = await getPersonalBankingDepositNim({
          countryCode: requestedCountry ?? (isGroup ? "GROUP" : undefined),
          segment: "personal_banking",
          periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
          periodType: asPersonalBankingPeriodType(args.period_type),
          scenario: asPersonalBankingScenario(args.scenario),
          clientGroup: asPersonalBankingClientGroup(args.client_group),
        });
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "get_loan_nim": {
        if (lens === "private_banking") {
          return {
            content: JSON.stringify({
              error:
                "Morgan lens is Private Wealth-only. Loan NIM is in Retail Wealth scope.",
            }),
            provenance: [],
          };
        }
        const isGroup = lens === "group";
        const requestedCountry = asCountry(args.country_code);

        const scope = {
          countryCode: requestedCountry ?? (isGroup ? ("GROUP" as const) : undefined),
          segment: "personal_banking" as const,
          periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
          periodType: asPersonalBankingPeriodType(args.period_type),
          scenario: asPersonalBankingScenario(args.scenario),
          clientGroup: asPersonalBankingClientGroup(args.client_group),
        };
        const [loanNim, creditCosts] = await Promise.all([
          getPersonalBankingLoanNim(scope),
          getPersonalBankingCreditCosts(scope),
        ]);
        return {
          content: JSON.stringify({ loanNim, creditCosts }),
          provenance: [...(loanNim.provenance ?? []), ...(creditCosts.provenance ?? [])],
        };
      }

      case "get_credit_costs": {
        if (lens === "private_banking") {
          return {
            content: JSON.stringify({
              error:
                "Morgan lens is Private Wealth-only. Credit costs are in Retail Wealth scope.",
            }),
            provenance: [],
          };
        }
        const isGroup = lens === "group";
        const requestedCountry = asCountry(args.country_code);
        const result = await getPersonalBankingCreditCosts({
          countryCode: requestedCountry ?? (isGroup ? "GROUP" : undefined),
          segment: "personal_banking",
          periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
          periodType: asPersonalBankingPeriodType(args.period_type),
          scenario: asPersonalBankingScenario(args.scenario),
          clientGroup: asPersonalBankingClientGroup(args.client_group),
        });
        return { content: JSON.stringify(result), provenance: result.provenance ?? [] };
      }

      case "create_dashboard_link": {
        const requestedCountryCode = asCountry(args.country_code);
        const resolvedClientGroup =
          asPersonalBankingClientGroup(args.client_group) ??
          inferClientGroupWithHistory({
            message: context.userMessage ?? "",
            conversationHistory: context.conversationHistory,
          });
        const includes = resolveDashboardIncludes(
          args,
          context.userMessage,
          resolvedClientGroup,
        );
        const inferred = context.userMessage ? inferDashboardFlags(context.userMessage) : null;
        const scope = inferDashboardScope({
          message: context.userMessage ?? "",
          lens,
          requestedCountryCode,
          clientGroup: resolvedClientGroup,
          conversationHistory: context.conversationHistory,
        });
        const periodType = asPersonalBankingPeriodType(args.period_type);
        const periodLabel =
          inferPeriodLabelFromText(context.userMessage ?? "") ??
          (periodType === "ytd" ? "YTD" : periodType === "month" ? "MTD" : undefined);
        const normalizedTitle = normalizeDashboardTitle({
          requestedTitle: String(args.title || inferred?.title || ""),
          includes,
          clientGroup: resolvedClientGroup,
        });

        const payload: DashboardPayload = {
          title: buildScopedTitle({
            scopeLabel: scope.scopeLabel,
            clientGroup: resolvedClientGroup,
            periodLabel,
            includes,
            fallbackTitle: normalizedTitle,
          }),
          subtitle: args.subtitle
            ? String(args.subtitle)
            : buildDashboardSubtitle({
                countryCode: scope.countryCode,
                scopeLabel: scope.scopeLabel,
                clientGroup: resolvedClientGroup,
                periodType,
                includeGroupRollup: scope.includeGroupRollup,
              }),
          persona: lens,
          generatedAt: new Date().toISOString(),
          provenance: [],
          metrics: [],
          charts: [],
          tables: [],
        };

        if (lens === "private_banking") {
          const privateWealthPeriodType = asPersonalBankingPeriodType(args.period_type);
          const privateWealthPeriodLabel =
            inferPeriodLabelFromText(context.userMessage ?? "") ??
            (privateWealthPeriodType === "ytd" ? "YTD" : privateWealthPeriodType === "month" ? "MTD" : undefined);
          const privateWealthUnit = asPrivateWealthUnit(args.wealth_unit);
          payload.title = buildDashboardTitle({
            scopeLabel: "ASEAN Group",
            domainLabel: privateWealthUnit && privateWealthUnit !== "all" ? `Private Wealth · ${humanizeKey(privateWealthUnit)}` : "Private Wealth",
            periodLabel: privateWealthPeriodLabel,
          });
          const privateWealth = await getPrivateWealthMetrics({
            countryCode: "GROUP",
            periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
            periodType: privateWealthPeriodType,
            scenario: asPersonalBankingScenario(args.scenario),
            wealthUnit: privateWealthUnit,
          });
          payload.subtitle =
            payload.subtitle ??
            `Scope: Private Wealth only (Private Bank + Private Client), mutually exclusive from Retail Wealth.${privateWealthPeriodLabel ? ` Period: ${privateWealthPeriodLabel}.` : ""}`;
          payload.metrics = privateWealth.rows.slice(0, 6).map((row) => ({
            label: row.label,
            value: `${row.value.toLocaleString()} ${row.unit}`,
          }));
          payload.tables = [
            {
              title: `Private Wealth (${humanizeKey(privateWealth.wealthUnit)})`,
              columns: [
                { key: "metric", label: "Metric" },
                { key: "value", label: "Actual" },
                { key: "budget", label: "Budget" },
              ],
              rows: privateWealth.rows.map((row) => ({
                metric: row.label,
                value: row.value,
                budget: row.budget ?? "n/a",
              })),
            },
          ];
          payload.provenance = privateWealth.provenance ?? [];

          const token = await createDashboardToken(payload);
          const url = buildDashboardUrl(token);
          return {
            content: JSON.stringify({ token, url }),
            dashboardUrl: url,
            provenance: payload.provenance ?? [],
          };
        }

        const countries = asCountries(args.countries) ?? scope.countries;
        const products = asProducts(args.products);
        const personalBankingCountryCode = requestedCountryCode ?? scope.countryCode;
        const wealthScope = inferWealthScope({
          message: context.userMessage ?? "",
          requestedCountryCode: personalBankingCountryCode ?? scope.countryCode,
          conversationHistory: context.conversationHistory,
        });
        const dashboardClientGroup = resolvedClientGroup ?? wealthScope.clientGroup;
        const aseanSegmentDashboard =
          Boolean(scope.includeGroupRollup) &&
          dashboardClientGroup &&
          dashboardClientGroup !== "all";
        const resolvedCountryCode = aseanSegmentDashboard
          ? undefined
          : personalBankingCountryCode ??
            scope.countryCode ??
            (dashboardClientGroup ? wealthScope.countryCode : undefined);
        const personalBankingScope = {
          countryCode: resolvedCountryCode,
          segment: "personal_banking" as const,
          periodKey: typeof args.period_key === "string" ? args.period_key : undefined,
          periodType: asPersonalBankingPeriodType(args.period_type),
          scenario: asPersonalBankingScenario(args.scenario),
          clientGroup: dashboardClientGroup,
        };

        if (includes.includePerformance) {
          const performance = await getPerformanceVsPlan({
            lens,
            countries,
            products,
          });
          mergeSections(payload, performanceToDashboardSection(performance));
          payload.provenance = [...(payload.provenance ?? []), ...(performance.provenance ?? [])];
        }

        if (
          aseanSegmentDashboard &&
          (includes.includeCasaGrowth || includes.includeWealthMomentum)
        ) {
          await mergeAseanSegmentMomentumSections({
            payload,
            clientGroup: dashboardClientGroup,
            includeCasaGrowth: includes.includeCasaGrowth,
            includeWealthMomentum: includes.includeWealthMomentum,
            periodKey: personalBankingScope.periodKey,
            periodType: personalBankingScope.periodType,
            scenario: personalBankingScope.scenario,
          });
        }

        if (includes.includeCasaGrowth && !aseanSegmentDashboard) {
          const [momentum, performanceForCasa] = await Promise.all([
            getPersonalBankingMomentum(personalBankingScope),
            includes.includePerformance
              ? Promise.resolve(undefined)
              : getPerformanceVsPlan({ lens, countries, products }),
          ]);
          mergeSections(
            payload,
            casaGrowthToDashboardSection({
              momentum,
              performance: performanceForCasa,
            }),
          );
          payload.provenance = [
            ...(payload.provenance ?? []),
            ...(momentum.provenance ?? []),
            ...(performanceForCasa?.provenance ?? []),
          ];
        }

        if (includes.includeSegments) {
          const segmentFilter =
            resolvedClientGroup && resolvedClientGroup !== "all"
              ? resolvePersonalBankingGroupSegments(resolvedClientGroup as PersonalBankingCustomerGroupId)
              : null;
          const segments = await getCustomerSegments({
            lens,
            countries,
            segments: segmentFilter ?? undefined,
          });
          mergeSections(payload, segmentsToDashboardSection(segments));
          payload.provenance = [...(payload.provenance ?? []), ...(segments.provenance ?? [])];
        }

        if (includes.includePricing) {
          const pricing = await getPricingInsights({ lens, countries, products });
          mergeSections(payload, pricingToDashboardSection(pricing));
          payload.provenance = [...(payload.provenance ?? []), ...(pricing.provenance ?? [])];
        }

        if (includes.includeOperations) {
          const operations = await getOperationalMetrics({ lens, countries });
          mergeSections(payload, operationsToDashboardSection(operations));
          payload.provenance = [...(payload.provenance ?? []), ...(operations.provenance ?? [])];
        }

        if (includes.includeBusinessShape) {
          const businessShape = await getPersonalBankingBusinessShape(personalBankingScope);
          mergeSections(payload, businessShapeToDashboardSection(businessShape));
          payload.provenance = [...(payload.provenance ?? []), ...(businessShape.provenance ?? [])];
        }

        if (includes.includeWealthMomentum && !aseanSegmentDashboard) {
          const [momentum, wealth] = await Promise.all([
            getPersonalBankingMomentum(personalBankingScope),
            getPersonalBankingWealthMetrics(personalBankingScope),
          ]);
          mergeSections(payload, wealthMomentumToDashboardSection({ momentum, wealth }));
          payload.provenance = [
            ...(payload.provenance ?? []),
            ...(momentum.provenance ?? []),
            ...(wealth.provenance ?? []),
          ];
        }

        if (includes.includeDepositNim) {
          const depositNim = await getPersonalBankingDepositNim(personalBankingScope);
          mergeSections(payload, depositNimToDashboardSection(depositNim));
          payload.provenance = [...(payload.provenance ?? []), ...(depositNim.provenance ?? [])];
        }

        if (includes.includeLoanNim) {
          const loanNim = await getPersonalBankingLoanNim(personalBankingScope);
          mergeSections(payload, loanNimToDashboardSection(loanNim));
          payload.provenance = [...(payload.provenance ?? []), ...(loanNim.provenance ?? [])];
        }

        if (includes.includeCreditCosts) {
          const creditCosts = await getPersonalBankingCreditCosts(personalBankingScope);
          mergeSections(payload, creditCostsToDashboardSection(creditCosts));
          payload.provenance = [...(payload.provenance ?? []), ...(creditCosts.provenance ?? [])];
        }

        if (args.include_drilldown && args.drilldown_topic) {
          const drilldown = await getDrilldown({
            lens,
            topic: asDrilldownTopic(args.drilldown_topic),
            country: asCountry(args.drilldown_country),
            product: asProduct(args.drilldown_product),
          });
          mergeSections(payload, drilldownToDashboardSection(drilldown));
          payload.provenance = [...(payload.provenance ?? []), ...(drilldown.provenance ?? [])];
        }

        if (includes.includeRootCause) {
          const rootCause = await getRootCauseAnalysis({
            lens,
            countries,
            products,
            country: asCountry(args.drilldown_country),
            product: asProduct(args.drilldown_product),
          });
          mergeSections(payload, rootCauseToDashboardSection(rootCause));
          payload.provenance = [...(payload.provenance ?? []), ...(rootCause.provenance ?? [])];
        }

        if (
          !payload.metrics?.length &&
          !payload.charts?.length &&
          !payload.tables?.length
        ) {
          const performance = await getPerformanceVsPlan({ lens, countries });
          mergeSections(payload, performanceToDashboardSection(performance));
          payload.provenance = [...(payload.provenance ?? []), ...(performance.provenance ?? [])];
        }

        if (payload.metrics?.length === 0) delete payload.metrics;
        if (payload.charts?.length === 0) delete payload.charts;
        if (payload.tables?.length === 0) delete payload.tables;

        const token = await createDashboardToken(payload);
        const url = buildDashboardUrl(token);

        return {
          content: JSON.stringify({ token, url }),
          dashboardUrl: url,
          provenance: payload.provenance ?? [],
        };
      }

      default:
        return {
          content: JSON.stringify({ error: `Unknown tool: ${name}` }),
          provenance: [],
        };
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Tool execution failed";
    return { content: JSON.stringify({ error: message }), provenance: [] };
  }
}
