/** Strip Telegram poller log prefix e.g. "[7842310195] Create a dashboard..." */
export function stripPollLogPrefix(message: string): string {
  return message.replace(/^\[\d{5,}\]\s*/, "").trim();
}

export function isDashboardRequest(message: string): boolean {
  return /\bdashboard\b/i.test(message);
}

export interface InferredDashboardFlags {
  title: string;
  include_performance: boolean;
  include_casa_growth: boolean;
  include_segments: boolean;
  include_pricing: boolean;
  include_operations: boolean;
  include_root_cause: boolean;
  include_business_shape: boolean;
  include_wealth_momentum: boolean;
  include_deposit_nim: boolean;
  include_loan_nim: boolean;
  include_credit_costs: boolean;
}

type CountryCode = "SG" | "MY" | "TH" | "ID" | "VN" | "GROUP";
export type PersonalBankingClientGroup = "all" | "affluent" | "emerging_affluent" | "hnw";

export interface DashboardScopeInference {
  countryCode?: CountryCode;
  countries?: Exclude<CountryCode, "GROUP">[];
  scopeLabel?: string;
  /** Per-country ASEAN sections plus GROUP rollup (segment asks without a named market). */
  includeGroupRollup?: boolean;
}

export interface DashboardSectionFlags {
  include_performance: boolean;
  include_casa_growth: boolean;
  include_segments: boolean;
  include_pricing: boolean;
  include_operations: boolean;
  include_root_cause: boolean;
  include_business_shape: boolean;
  include_wealth_momentum: boolean;
  include_deposit_nim: boolean;
  include_loan_nim: boolean;
  include_credit_costs: boolean;
}

export type DashboardDomain =
  | "performance"
  | "casa_growth"
  | "segments"
  | "pricing"
  | "operations"
  | "root_cause"
  | "business_shape"
  | "wealth_momentum"
  | "deposit_nim"
  | "loan_nim"
  | "credit_costs";

export interface DashboardSectionInference {
  flags: DashboardSectionFlags;
  titleSuffix: string;
  requiredDomains: DashboardDomain[];
}

const COUNTRY_PATTERNS: Array<{ code: Exclude<CountryCode, "GROUP">; pattern: RegExp }> =
  [
    { code: "SG", pattern: /\b(singapore|sg)\b/i },
    { code: "MY", pattern: /\b(malaysia|my)\b/i },
    { code: "TH", pattern: /\b(thailand|th)\b/i },
    { code: "ID", pattern: /\b(indonesia|id)\b/i },
    { code: "VN", pattern: /\b(vietnam|vn)\b/i },
  ];

const GROUP_PATTERNS =
  /\b(group(?:\s+retail)?|asean(?:\s+retail)?|regional|rollup|consolidated)\b/i;
const EMERGING_AFFLUENT_PATTERNS = /\b(emerging_affluent|ea\s*segment|emerging affluent)\b/i;
const AFFLUENT_PATTERNS = /\b(affluent(?:\s+segment)?)\b/i;
const HNW_PATTERNS = /\b(hnw|high[-\s]?net[-\s]?worth)\b/i;

export const ASEAN_PERSONAL_BANKING_COUNTRIES: Array<Exclude<CountryCode, "GROUP">> = [
  "MY",
  "SG",
  "TH",
  "ID",
  "VN",
];

export function inferCountryFromText(message: string): CountryCode | undefined {
  for (const matcher of COUNTRY_PATTERNS) {
    if (matcher.pattern.test(message)) {
      return matcher.code;
    }
  }
  if (GROUP_PATTERNS.test(message)) {
    return "GROUP";
  }
  return undefined;
}

export function inferClientGroupFromText(
  message: string,
): PersonalBankingClientGroup | undefined {
  if (EMERGING_AFFLUENT_PATTERNS.test(message)) return "emerging_affluent";
  if (AFFLUENT_PATTERNS.test(message)) return "affluent";
  if (HNW_PATTERNS.test(message)) return "hnw";
  return undefined;
}

export function inferClientGroupWithHistory(params: {
  message: string;
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
}): PersonalBankingClientGroup | undefined {
  const current = inferClientGroupFromText(stripPollLogPrefix(params.message));
  if (current) return current;

  if (!params.conversationHistory?.length) return undefined;
  for (let i = params.conversationHistory.length - 1; i >= 0; i -= 1) {
    const entry = params.conversationHistory[i];
    if (entry.role !== "user") continue;
    const inferred = inferClientGroupFromText(stripPollLogPrefix(entry.content));
    if (inferred) return inferred;
  }
  return undefined;
}

export function inferPeriodLabelFromText(message: string): string | undefined {
  const text = stripPollLogPrefix(message).toLowerCase();
  if (/\bytd\b|year[-\s]?to[-\s]?date/.test(text)) return "YTD";
  if (/\bmtd\b|month[-\s]?to[-\s]?date/.test(text)) return "MTD";
  if (/\bqtd\b|quarter[-\s]?to[-\s]?date/.test(text)) return "QTD";
  return undefined;
}

export function clientGroupLabel(clientGroup?: PersonalBankingClientGroup): string | undefined {
  switch (clientGroup) {
    case "affluent":
      return "Affluent";
    case "emerging_affluent":
      return "Emerging Affluent";
    case "hnw":
      return "HNW";
    default:
      return undefined;
  }
}

/** Compose executive dashboard title: market · segment · domain · period */
export function buildDashboardTitle(params: {
  scopeLabel?: string;
  clientGroup?: PersonalBankingClientGroup;
  domainLabel: string;
  periodLabel?: string;
}): string {
  const parts: string[] = [];
  if (params.scopeLabel) parts.push(params.scopeLabel);
  const segment = clientGroupLabel(params.clientGroup);
  if (segment) parts.push(segment);
  parts.push(params.domainLabel);
  if (params.periodLabel) parts.push(params.periodLabel);
  return parts.join(" ");
}

export function explicitAseanGroupAsk(message: string): boolean {
  const text = stripPollLogPrefix(message);
  return inferCountryFromText(text) === "GROUP" || GROUP_PATTERNS.test(text);
}

function inferHistoryCountry(
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>,
): CountryCode | undefined {
  if (!conversationHistory?.length) return undefined;
  for (let i = conversationHistory.length - 1; i >= 0; i -= 1) {
    const entry = conversationHistory[i];
    if (entry.role !== "user") continue;
    const inferred = inferCountryFromText(stripPollLogPrefix(entry.content));
    if (inferred) return inferred;
  }
  return undefined;
}

function resolveNamedCountry(params: {
  explicitCountry?: CountryCode;
  requestedCountryCode?: CountryCode;
  historyCountry?: CountryCode;
  groupAskedNow: boolean;
}): Exclude<CountryCode, "GROUP"> | undefined {
  if (params.explicitCountry && params.explicitCountry !== "GROUP") {
    return params.explicitCountry;
  }
  if (params.groupAskedNow) {
    return undefined;
  }
  if (
    params.requestedCountryCode &&
    params.requestedCountryCode !== "GROUP"
  ) {
    return params.requestedCountryCode;
  }
  if (
    !params.groupAskedNow &&
    params.historyCountry &&
    params.historyCountry !== "GROUP"
  ) {
    return params.historyCountry;
  }
  return undefined;
}

/** Segment (Emerging Affluent/Affluent/HNW) ask with no named market → ASEAN per-country + GROUP rollup. */
export function wantsAseanSegmentBundle(params: {
  clientGroup?: PersonalBankingClientGroup;
  requestedCountryCode?: CountryCode;
  messageCountry?: CountryCode;
  historyCountry?: CountryCode;
}): boolean {
  if (!params.clientGroup || params.clientGroup === "all") return false;
  const namedCountry = resolveNamedCountry({
    explicitCountry: params.messageCountry,
    requestedCountryCode: params.requestedCountryCode,
    historyCountry: params.historyCountry,
    groupAskedNow: params.messageCountry === "GROUP",
  });
  return !namedCountry;
}

export function inferWealthScope(params: {
  message: string;
  requestedCountryCode?: CountryCode;
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
}): { countryCode?: CountryCode; clientGroup?: PersonalBankingClientGroup; wealthChannel?: "retail_wealth" } {
  const current = stripPollLogPrefix(params.message);
  const currentClientGroup = inferClientGroupFromText(current);
  const currentCountry = inferCountryFromText(current);
  const historyCountry = inferHistoryCountry(params.conversationHistory);

  let historyClientGroup: PersonalBankingClientGroup | undefined;
  if (params.conversationHistory?.length) {
    for (let i = params.conversationHistory.length - 1; i >= 0; i -= 1) {
      const entry = params.conversationHistory[i];
      if (entry.role !== "user") continue;
      const inferredClientGroup = inferClientGroupFromText(
        stripPollLogPrefix(entry.content),
      );
      if (inferredClientGroup) {
        historyClientGroup = inferredClientGroup;
        break;
      }
    }
  }

  const clientGroup = currentClientGroup ?? historyClientGroup;
  const groupAskedNow = currentCountry === "GROUP" || explicitAseanGroupAsk(current);
  const namedCountry = resolveNamedCountry({
    explicitCountry: currentCountry,
    requestedCountryCode: params.requestedCountryCode,
    historyCountry,
    groupAskedNow,
  });

  if (namedCountry) {
    return {
      countryCode: namedCountry,
      clientGroup,
      wealthChannel: clientGroup ? "retail_wealth" : undefined,
    };
  }

  if (groupAskedNow) {
    if (clientGroup && clientGroup !== "all") {
      return {
        countryCode: undefined,
        clientGroup,
        wealthChannel: "retail_wealth",
      };
    }
    return {
      countryCode: "GROUP",
      clientGroup,
      wealthChannel: clientGroup ? "retail_wealth" : undefined,
    };
  }

  return {
    countryCode: undefined,
    clientGroup,
    wealthChannel: clientGroup ? "retail_wealth" : undefined,
  };
}

function countryLabel(countryCode: CountryCode): string {
  switch (countryCode) {
    case "SG":
      return "Singapore";
    case "MY":
      return "Malaysia";
    case "TH":
      return "Thailand";
    case "ID":
      return "Indonesia";
    case "VN":
      return "Vietnam";
    case "GROUP":
      return "ASEAN Group Rollup";
  }
}

/** Resolve country scope for performance / variance tools from user text (overrides mistaken LLM country pins). */
export function inferPerformanceScope(params: {
  message: string;
  lens: string;
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
  requestedCountry?: CountryCode;
  requestedCountries?: CountryCode[];
}): { country?: CountryCode; countries?: CountryCode[] } {
  const message = stripPollLogPrefix(params.message);
  const scope = inferDashboardScope({
    message: params.message,
    lens: params.lens,
    conversationHistory: params.conversationHistory,
  });

  const namedMarket =
    scope.countryCode && scope.countryCode !== "GROUP"
      ? scope.countryCode
      : undefined;

  if (namedMarket) {
    return {
      country: namedMarket,
      countries: scope.countries ?? [namedMarket],
    };
  }

  const groupLevelAsk =
    scope.countryCode === "GROUP" || explicitAseanGroupAsk(message);

  const asksCountryComparison =
    /\bwhich country\b/i.test(message) ||
    /\b(country|countries)\b.*\b(variance|driving|lagging|negative|behind)\b/i.test(
      message,
    );

  if (asksCountryComparison && !namedMarket) {
    return {
      country: undefined,
      countries: undefined,
    };
  }

  if (groupLevelAsk) {
    return {
      country: undefined,
      countries: ["GROUP"],
    };
  }

  if (params.lens === "group" && !params.requestedCountry && !namedMarket) {
    const text = message.toLowerCase();
    const namesSingleMarket = COUNTRY_PATTERNS.some((matcher) =>
      matcher.pattern.test(message),
    );
    const groupWideMetricAsk =
      /\b(retail|performance|revenue|nii|casa|below plan|vs plan|underperform|variance|plan gap)\b/.test(
        text,
      ) && !namesSingleMarket;
    if (groupWideMetricAsk) {
      const narrowedToSingleMarket =
        params.requestedCountries?.length === 1 &&
        params.requestedCountries[0] !== "GROUP";
      return {
        country: undefined,
        countries: narrowedToSingleMarket
          ? params.requestedCountries
          : (params.requestedCountries ?? ["GROUP"]),
      };
    }
  }

  if (params.requestedCountry === "GROUP") {
    return { countries: ["GROUP"] };
  }
  if (params.requestedCountry) {
    return {
      country: params.requestedCountry,
      countries: [params.requestedCountry],
    };
  }
  return { countries: params.requestedCountries };
}

export function inferDashboardScope(params: {
  message: string;
  lens: string;
  requestedCountryCode?: CountryCode;
  clientGroup?: PersonalBankingClientGroup;
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
}): DashboardScopeInference {
  const current = stripPollLogPrefix(params.message);
  const explicitCountry = inferCountryFromText(current);
  const groupAskedNow = explicitCountry === "GROUP";
  const explicitGroupAsk = explicitAseanGroupAsk(current);

  const clientGroup =
    params.clientGroup ??
    inferClientGroupWithHistory({
      message: params.message,
      conversationHistory: params.conversationHistory,
    });
  const segmentSpecificAsk = Boolean(clientGroup && clientGroup !== "all");
  const historyCountry = inferHistoryCountry(params.conversationHistory);

  const namedCountry = resolveNamedCountry({
    explicitCountry,
    requestedCountryCode: params.requestedCountryCode,
    historyCountry,
    groupAskedNow,
  });

  if (namedCountry) {
    return {
      countryCode: namedCountry,
      countries: [namedCountry],
      scopeLabel: countryLabel(namedCountry),
    };
  }

  if ((explicitGroupAsk || groupAskedNow) && segmentSpecificAsk) {
    return {
      countries: [...ASEAN_PERSONAL_BANKING_COUNTRIES],
      scopeLabel: "ASEAN",
      includeGroupRollup: true,
    };
  }

  if (explicitGroupAsk || groupAskedNow) {
    return {
      countryCode: "GROUP",
      scopeLabel: countryLabel("GROUP"),
    };
  }

  if (segmentSpecificAsk) {
    return {
      countries: [...ASEAN_PERSONAL_BANKING_COUNTRIES],
      scopeLabel: "ASEAN",
      includeGroupRollup: true,
    };
  }

  if (params.lens === "group") {
    return {
      countryCode: "GROUP",
      scopeLabel: countryLabel("GROUP"),
    };
  }

  return {};
}

/** True when the user explicitly asks for mass/affluent/privilege segment health — not Affluent/Emerging Affluent client-group labels. */
export function wantsExplicitCustomerSegmentDashboard(
  message: string,
  clientGroup?: PersonalBankingClientGroup,
): boolean {
  const text = stripPollLogPrefix(message).toLowerCase();
  if (
    /\b(customer segments?|segment health|segment overview|churn risk|nps by segment|digital adoption by segment)\b/.test(
      text,
    )
  ) {
    return true;
  }
  if (
    clientGroup === "emerging_affluent" &&
    /\bmass\b/.test(text) &&
    /\b(churn|nps|digital|segment|customer)\b/.test(text)
  ) {
    return true;
  }
  if (
    clientGroup === "affluent" &&
    /\b(affluent|privilege)\b/.test(text) &&
    /\b(churn|nps|digital|segment|customer)\b/.test(text)
  ) {
    return true;
  }
  if (
    /\b(mass|affluent|privilege)\b/.test(text) &&
    !EMERGING_AFFLUENT_PATTERNS.test(text) &&
    !AFFLUENT_PATTERNS.test(text)
  ) {
    return true;
  }
  return false;
}

/** Emerging Affluent client-group ask without a more specific domain → business momentum (deposits/CASA + wealth fees). */
export function inferEmergingAffluentBusinessMomentumDefault(message: string): boolean {
  const text = stripPollLogPrefix(message).toLowerCase();
  return (
    EMERGING_AFFLUENT_PATTERNS.test(text) &&
    !wantsExplicitCustomerSegmentDashboard(text, "emerging_affluent") &&
    !/\b(pricing|operation|root cause|business shape|deposit nim|loan nim|credit cost|performance vs plan)\b/.test(
      text,
    )
  );
}

export function applyClientGroupDashboardPolicy(params: {
  flags: DashboardSectionFlags;
  requiredDomains: DashboardDomain[];
  titleSuffix: string;
  clientGroup?: PersonalBankingClientGroup;
  message?: string;
  explicitIncludeSegments?: boolean;
}): DashboardSectionInference {
  const {
    clientGroup,
    message = "",
    explicitIncludeSegments = false,
    titleSuffix: baseTitleSuffix,
  } = params;
  const flags = { ...params.flags };
  const requiredDomains = [...params.requiredDomains];
  let titleSuffix = baseTitleSuffix;

  const enable = (domain: DashboardDomain): void => {
    if (!requiredDomains.includes(domain)) requiredDomains.push(domain);
    switch (domain) {
      case "performance":
        flags.include_performance = true;
        break;
      case "casa_growth":
        flags.include_casa_growth = true;
        break;
      case "segments":
        flags.include_segments = true;
        break;
      case "pricing":
        flags.include_pricing = true;
        break;
      case "operations":
        flags.include_operations = true;
        break;
      case "root_cause":
        flags.include_root_cause = true;
        break;
      case "business_shape":
        flags.include_business_shape = true;
        break;
      case "wealth_momentum":
        flags.include_wealth_momentum = true;
        break;
      case "deposit_nim":
        flags.include_deposit_nim = true;
        break;
      case "loan_nim":
        flags.include_loan_nim = true;
        break;
      case "credit_costs":
        flags.include_credit_costs = true;
        break;
    }
  };

  const disable = (domain: DashboardDomain): void => {
    const index = requiredDomains.indexOf(domain);
    if (index >= 0) requiredDomains.splice(index, 1);
    switch (domain) {
      case "performance":
        flags.include_performance = false;
        break;
      case "casa_growth":
        flags.include_casa_growth = false;
        break;
      case "segments":
        flags.include_segments = false;
        break;
      case "pricing":
        flags.include_pricing = false;
        break;
      case "operations":
        flags.include_operations = false;
        break;
      case "root_cause":
        flags.include_root_cause = false;
        break;
      case "business_shape":
        flags.include_business_shape = false;
        break;
      case "wealth_momentum":
        flags.include_wealth_momentum = false;
        break;
      case "deposit_nim":
        flags.include_deposit_nim = false;
        break;
      case "loan_nim":
        flags.include_loan_nim = false;
        break;
      case "credit_costs":
        flags.include_credit_costs = false;
        break;
    }
  };

  if (!clientGroup || clientGroup === "all") {
    return { flags, titleSuffix, requiredDomains };
  }

  const explicitSegmentAsk = wantsExplicitCustomerSegmentDashboard(message, clientGroup);

  if (clientGroup === "emerging_affluent") {
    if (!explicitSegmentAsk) {
      disable("segments");
    }
    if (inferEmergingAffluentBusinessMomentumDefault(message)) {
      disable("performance");
      enable("casa_growth");
      enable("wealth_momentum");
      titleSuffix = "Business Momentum";
    } else if (
      flags.include_casa_growth &&
      flags.include_wealth_momentum &&
      !flags.include_segments
    ) {
      titleSuffix = "Business Momentum";
    } else if (flags.include_segments && explicitSegmentAsk) {
      titleSuffix = "Mass Segment Health";
    }
    return { flags, titleSuffix, requiredDomains };
  }

  if (clientGroup === "affluent") {
    if (flags.include_segments || explicitSegmentAsk) {
      titleSuffix = "Affluent Segment Health";
    } else if (
      flags.include_casa_growth &&
      flags.include_wealth_momentum &&
      !flags.include_segments
    ) {
      titleSuffix = "Business Momentum";
    }
    return { flags, titleSuffix, requiredDomains };
  }

  return { flags, titleSuffix, requiredDomains };
}

export function inferDashboardFlags(message: string): InferredDashboardFlags {
  const sectionInference = inferDashboardSections(message);
  const hasSpecificTopic = sectionInference.requiredDomains.some(
    (domain) => domain !== "performance",
  );
  const titlePrefix = "BEAT Executive Dashboard";
  const title =
    sectionInference.titleSuffix === "Executive Overview"
      ? titlePrefix
      : `${titlePrefix} — ${sectionInference.titleSuffix}`;

  return {
    title,
    ...sectionInference.flags,
    include_performance:
      sectionInference.flags.include_performance ||
      (!hasSpecificTopic && !sectionInference.flags.include_segments),
  };
}

export function inferDashboardSections(message: string): DashboardSectionInference {
  const text = stripPollLogPrefix(message).toLowerCase();
  const hasSegmentTag = /\b(affluent\s+(?:client\s+)?group|emerging_affluent|ea\s*segment|emerging affluent|hnw)\b/.test(text);
  const wantsSegmentHealth =
    /\b(churn|nps|digital adoption|cross[-\s]?sell)\b/.test(text) ||
    /\b(customer segments?|segment health|segment overview)\b/.test(text) ||
    (/\b(segments?|customers?)\b/.test(text) && !hasSegmentTag) ||
    /\b(mass|affluent|privilege)\b/.test(text);
  const wantsPricing =
    /\b(pricing|price|rate|rates|margin|competitor)\b/.test(text);
  const wantsOperations =
    /\b(operation|cost-to-income|cti|productivity|digital vs branch|channel mix)\b/.test(
      text,
    );
  const wantsRootCause =
    /\b(root cause|root-cause|why.*behind|variance driver|drivers)\b/.test(
      text,
    );
  const wantsBusinessShape =
    /\b(business shape|p&l|pnl|income lines|net profit|operating profit|cir|cost to income ratio)\b/.test(
      text,
    );
  const wantsWealthMomentum =
    /\b(wealth(?:\s+momentum)?|wealth fees|aum|rm productivity|relationship manager productivity)\b/.test(
      text,
    ) ||
    (hasSegmentTag && /\bwealth\b/.test(text));
  const wantsBusinessMomentum =
    (/\b(business momentum|segment momentum|personal[_ ]banking momentum|emerging[_ ]affluent drivers?)\b/.test(
      text,
    ) ||
      (hasSegmentTag &&
        /\b(emerging_affluent|ea\s*segment|emerging affluent)\b/.test(text) &&
        !wantsSegmentHealth)) &&
    !wantsBusinessShape;
  const wantsDepositNim =
    /\b(deposit nim|nim stack|casa rate|casa product|deposit rate)\b/.test(text);
  const wantsLoanNim =
    /\b(loan nim|mortgage nim|cards nim|loan product nim)\b/.test(text);
  const wantsCreditCosts =
    /\b(credit cost|tcc|secured ncl|unsecured ncl|credit cost stack)\b/.test(
      text,
    );
  const wantsCasaGrowth =
    !wantsDepositNim &&
    /\b(casa(?:\s+growth)?|deposits?\s+growth|deposits?\s+casa|casa\s+mix|casa\s+ratio)\b/.test(
      text,
    );
  const wantsPerformance =
    /\b(performance|revenue|nii|vs plan|plan)\b/.test(text) ||
    (wantsCasaGrowth && !wantsSegmentHealth);

  const flags: DashboardSectionFlags = {
    include_performance: false,
    include_casa_growth: false,
    include_segments: false,
    include_pricing: false,
    include_operations: false,
    include_root_cause: false,
    include_business_shape: false,
    include_wealth_momentum: false,
    include_deposit_nim: false,
    include_loan_nim: false,
    include_credit_costs: false,
  };
  const requiredDomains: DashboardDomain[] = [];
  let titleSuffix = "Executive Overview";

  const enable = (domain: DashboardDomain): void => {
    if (!requiredDomains.includes(domain)) requiredDomains.push(domain);
    switch (domain) {
      case "performance":
        flags.include_performance = true;
        break;
      case "casa_growth":
        flags.include_casa_growth = true;
        break;
      case "segments":
        flags.include_segments = true;
        break;
      case "pricing":
        flags.include_pricing = true;
        break;
      case "operations":
        flags.include_operations = true;
        break;
      case "root_cause":
        flags.include_root_cause = true;
        break;
      case "business_shape":
        flags.include_business_shape = true;
        break;
      case "wealth_momentum":
        flags.include_wealth_momentum = true;
        break;
      case "deposit_nim":
        flags.include_deposit_nim = true;
        break;
      case "loan_nim":
        flags.include_loan_nim = true;
        break;
      case "credit_costs":
        flags.include_credit_costs = true;
        break;
    }
  };

  if (wantsCasaGrowth) {
    enable("casa_growth");
    enable("performance");
    titleSuffix = "CASA Growth Dashboard";
  }
  if (wantsSegmentHealth) {
    enable("segments");
    if (!flags.include_casa_growth) titleSuffix = "Customer Segment Dashboard";
  }
  if (wantsPricing) {
    enable("pricing");
    if (requiredDomains.length === 1) titleSuffix = "Dynamic Pricing Dashboard";
  }
  if (wantsOperations) {
    enable("operations");
    if (requiredDomains.length === 1) titleSuffix = "Operational Efficiency Dashboard";
  }
  if (wantsRootCause) {
    enable("root_cause");
    if (requiredDomains.length === 1) titleSuffix = "Root Cause Dashboard";
  }
  if (wantsBusinessShape) {
    enable("business_shape");
    if (requiredDomains.length === 1) titleSuffix = "Business Shape Dashboard";
  }
  if (wantsBusinessMomentum) {
    enable("casa_growth");
    if (hasSegmentTag) enable("wealth_momentum");
    if (requiredDomains.length === 1 || (hasSegmentTag && requiredDomains.length <= 2)) {
      titleSuffix = "Business Momentum Dashboard";
    }
  }
  if (wantsWealthMomentum) {
    enable("wealth_momentum");
    if (requiredDomains.length === 1) titleSuffix = "Wealth Momentum Dashboard";
  }
  if (wantsDepositNim) {
    enable("deposit_nim");
    if (requiredDomains.length === 1) titleSuffix = "Deposit NIM Dashboard";
  }
  if (wantsLoanNim) {
    enable("loan_nim");
    if (requiredDomains.length === 1) titleSuffix = "Loan NIM Dashboard";
  }
  if (wantsCreditCosts) {
    enable("credit_costs");
    if (requiredDomains.length === 1) titleSuffix = "Credit Cost Dashboard";
  }

  if (
    requiredDomains.length === 0 ||
    (wantsPerformance && !requiredDomains.includes("performance"))
  ) {
    enable("performance");
    if (requiredDomains.length === 1) {
      titleSuffix = "Performance vs Plan";
    }
  }

  if (requiredDomains.length > 1 && flags.include_casa_growth && !flags.include_segments) {
    titleSuffix = "CASA Growth Dashboard";
  } else if (requiredDomains.length > 1 && flags.include_segments && !flags.include_casa_growth) {
    titleSuffix = "Segment + Performance Dashboard";
  } else if (requiredDomains.length > 1) {
    titleSuffix = "Executive Multi-Domain Dashboard";
  }

  return {
    flags,
    titleSuffix,
    requiredDomains,
  };
}
