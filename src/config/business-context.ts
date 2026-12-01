import type { PersonaId } from "@/config/personas";
import type { SegmentCode } from "@/lib/data/types";

/** Editable strategic priority IDs — extend as strategy evolves */
export type StrategicPriorityId =
  | "casa_growth"
  | "nii_expansion"
  | "digital_adoption"
  | "asean_footprint"
  | "privilege_depth"
  | "product_relationship_depth"
  | "pb_market_position"
  | "cost_efficiency"
  | "credit_quality"
  | "customer_acquisition";

/** Personal Banking customer groups — speak Affluent/Emerging Affluent in prompts; query data via linkedDataSegments */
export type PersonalBankingCustomerGroupId = "affluent" | "emerging_affluent";

export interface PersonalBankingCustomerGroup {
  id: PersonalBankingCustomerGroupId;
  label: string;
  fullName: string;
  description: string;
  valueProposition: string;
  conversionGoals: string[];
  /** Underlying segment codes in Convex segment data */
  linkedDataSegments: SegmentCode[];
  linkedMetrics: MetricKey[];
}

/** Performance metric keys from Convex performance data */
export type PerformanceMetricKey =
  | "revenue_sgd_m"
  | "nii_sgd_m"
  | "casa_growth_pct"
  | "loan_book_growth_pct"
  | "net_new_customers"
  | "cost_to_income_pct";

export type SegmentMetricKey =
  | "digital_adoption_pct"
  | "churn_risk_pct"
  | "nps"
  | "cross_sell_rate"
  | "active_customers";

export type PricingMetricKey =
  | "margin_bps"
  | "volume_change_pct"
  | "rate_gap_bps";

export type MetricKey =
  | PerformanceMetricKey
  | SegmentMetricKey
  | PricingMetricKey;

export interface StrategicPriority {
  id: StrategicPriorityId;
  label: string;
  description: string;
  linkedMetrics: MetricKey[];
}

export interface PersonaKpiHierarchy {
  personaId: PersonaId;
  /** Ordered highest → lowest importance */
  primary: MetricKey[];
  secondary: MetricKey[];
  /** Metrics to surface even when on-plan */
  watchlist: MetricKey[];
  /** Strategic priorities most relevant to this persona */
  priorityIds: StrategicPriorityId[];
}

export interface DriverLink {
  cause: string;
  effect: string;
  levers: string[];
}

export interface DriverTree {
  id: string;
  rootOutcome: string;
  chain: DriverLink[];
}

export interface PlaybookTemplate {
  id: string;
  trigger: string;
  /** Metric keys that commonly trigger this playbook */
  metrics: MetricKey[];
  conditions: string[];
  actions: string[];
  ownerHint: string;
}

/** Group-level strategic priorities — edit labels/descriptions in business-context.md */
export const STRATEGIC_PRIORITIES: StrategicPriority[] = [
  {
    id: "casa_growth",
    label: "CASA growth",
    description:
      "Grow low-cost current and savings balances to fund lending and protect NIM.",
    linkedMetrics: ["casa_growth_pct", "nii_sgd_m", "revenue_sgd_m"],
  },
  {
    id: "nii_expansion",
    label: "NII expansion",
    description:
      "Expand net interest income through balanced loan growth, deposit mix, and pricing discipline.",
    linkedMetrics: ["nii_sgd_m", "loan_book_growth_pct", "margin_bps"],
  },
  {
    id: "digital_adoption",
    label: "Digital adoption",
    description:
      "Shift transactions and acquisition to digital channels to improve unit economics and reach.",
    linkedMetrics: ["digital_adoption_pct", "cost_to_income_pct"],
  },
  {
    id: "asean_footprint",
    label: "ASEAN footprint",
    description:
      "Scale retail contribution across SG, MY, TH, ID, VN with country-specific plays.",
    linkedMetrics: [
      "revenue_sgd_m",
      "net_new_customers",
      "loan_book_growth_pct",
    ],
  },
  {
    id: "privilege_depth",
    label: "Privilege segment depth",
    description:
      "Deepen relationships in affluent and privilege segments via wealth cross-sell.",
    linkedMetrics: ["cross_sell_rate", "nps", "revenue_sgd_m"],
  },
  {
    id: "product_relationship_depth",
    label: "Single-to-multi product conversion",
    description:
      "Convert single-product customers to main-bank, multi-product relationships — core Personal Banking revenue driver across Affluent and Emerging Affluent.",
    linkedMetrics: [
      "cross_sell_rate",
      "casa_growth_pct",
      "net_new_customers",
      "revenue_sgd_m",
    ],
  },
  {
    id: "pb_market_position",
    label: "Private banking market position",
    description:
      "Become 3rd largest private bank in Singapore; capture AUM flows through portfolio pitching and CIO products.",
    linkedMetrics: ["cross_sell_rate", "revenue_sgd_m", "nii_sgd_m", "nps"],
  },
  {
    id: "cost_efficiency",
    label: "Cost efficiency",
    description:
      "Improve cost-to-income through channel mix, productivity, and straight-through processing.",
    linkedMetrics: ["cost_to_income_pct"],
  },
  {
    id: "credit_quality",
    label: "Credit quality",
    description:
      "Grow lending with margin discipline and stable early delinquency proxies.",
    linkedMetrics: ["margin_bps", "loan_book_growth_pct", "volume_change_pct"],
  },
  {
    id: "customer_acquisition",
    label: "Customer acquisition",
    description:
      "Net new customer growth with acceptable churn and segment mix.",
    linkedMetrics: ["net_new_customers", "churn_risk_pct", "nps"],
  },
];

/** Personal Banking customer group definitions — Jordan owns Affluent/Emerging Affluent strategy */
export const PERSONAL_BANKING_CUSTOMER_GROUPS: PersonalBankingCustomerGroup[] = [
  {
    id: "affluent",
    label: "Affluent",
    fullName: "Affluent Client Group",
    description:
      "Established affluent customers seeking holistic wealth and banking across ASEAN.",
    valueProposition:
      "Wealth advisory, seamless banking across ASEAN, lifestyle privileges.",
    conversionGoals: [
      "Deepen cross-sell from banking into wealth and privilege products",
      "Lift ASEAN multi-country wallet share for travelling affluent clients",
      "Protect NPS and churn while expanding products per customer",
    ],
    linkedDataSegments: ["affluent", "privilege"],
    linkedMetrics: [
      "cross_sell_rate",
      "nps",
      "churn_risk_pct",
      "digital_adoption_pct",
      "revenue_sgd_m",
    ],
  },
  {
    id: "emerging_affluent",
    label: "Emerging Affluent",
    fullName: "Emerging Affluent Client Group",
    description:
      "Mass and emerging affluent customers with meaningful deepening headroom.",
    valueProposition:
      "Path to main-bank status: deposits, lending, and digital-first everyday banking.",
    conversionGoals: [
      "Deepen single-product customers to become main-bank relationships",
      "Move single-product users to 2+ products (cards + deposits + loans)",
      "Transform value proposition from transactional to primary banking",
    ],
    linkedDataSegments: ["mass"],
    linkedMetrics: [
      "cross_sell_rate",
      "casa_growth_pct",
      "digital_adoption_pct",
      "net_new_customers",
      "churn_risk_pct",
    ],
  },
];

/** Map Personal Banking group labels to underlying data segment codes for tool queries */
export const PERSONAL_BANKING_GROUP_TO_DATA_SEGMENTS: Record<
  PersonalBankingCustomerGroupId,
  SegmentCode[]
> = Object.fromEntries(
  PERSONAL_BANKING_CUSTOMER_GROUPS.map((g) => [g.id, g.linkedDataSegments]),
) as Record<PersonalBankingCustomerGroupId, SegmentCode[]>;

export function resolvePersonalBankingGroupSegments(
  group?: PersonalBankingCustomerGroupId | null,
): SegmentCode[] | null {
  if (!group) return null;
  return PERSONAL_BANKING_GROUP_TO_DATA_SEGMENTS[group] ?? null;
}

/** Per-persona KPI hierarchy — reorder arrays to change what BEAT surfaces first */
export const PERSONA_KPI_HIERARCHY: Record<PersonaId, PersonaKpiHierarchy> = {
  group: {
    personaId: "group",
    primary: [
      "revenue_sgd_m",
      "nii_sgd_m",
      "casa_growth_pct",
      "cost_to_income_pct",
    ],
    secondary: ["loan_book_growth_pct", "net_new_customers"],
    watchlist: ["digital_adoption_pct", "churn_risk_pct"],
    priorityIds: [
      "casa_growth",
      "nii_expansion",
      "asean_footprint",
      "digital_adoption",
      "cost_efficiency",
    ],
  },
  personal_banking: {
    personaId: "personal_banking",
    primary: [
      "cross_sell_rate",
      "casa_growth_pct",
      "net_new_customers",
      "nii_sgd_m",
    ],
    secondary: ["revenue_sgd_m", "loan_book_growth_pct", "digital_adoption_pct"],
    watchlist: ["churn_risk_pct", "nps"],
    priorityIds: [
      "product_relationship_depth",
      "casa_growth",
      "nii_expansion",
      "privilege_depth",
      "customer_acquisition",
    ],
  },
  private_banking: {
    personaId: "private_banking",
    primary: ["cross_sell_rate", "revenue_sgd_m", "nii_sgd_m", "nps"],
    secondary: ["casa_growth_pct", "loan_book_growth_pct"],
    watchlist: ["churn_risk_pct"],
    priorityIds: [
      "pb_market_position",
      "privilege_depth",
      "nii_expansion",
      "product_relationship_depth",
    ],
  },
  marketing: {
    personaId: "marketing",
    primary: [
      "digital_adoption_pct",
      "net_new_customers",
      "cross_sell_rate",
      "churn_risk_pct",
    ],
    secondary: ["nps", "casa_growth_pct"],
    watchlist: ["cost_to_income_pct"],
    priorityIds: [
      "digital_adoption",
      "asean_footprint",
      "customer_acquisition",
      "product_relationship_depth",
    ],
  },
  operations: {
    personaId: "operations",
    primary: ["cost_to_income_pct", "digital_adoption_pct"],
    secondary: ["revenue_sgd_m", "net_new_customers"],
    watchlist: ["loan_book_growth_pct"],
    priorityIds: ["cost_efficiency", "digital_adoption"],
  },
  credit: {
    personaId: "credit",
    primary: [
      "margin_bps",
      "loan_book_growth_pct",
      "volume_change_pct",
      "nii_sgd_m",
    ],
    secondary: ["revenue_sgd_m", "cost_to_income_pct"],
    watchlist: ["churn_risk_pct"],
    priorityIds: ["credit_quality", "nii_expansion"],
  },
};

/** Causal chains for plan variance explanations */
export const DRIVER_TREES: DriverTree[] = [
  {
    id: "casa_to_nii",
    rootOutcome: "NII miss vs plan",
    chain: [
      {
        cause: "Deposit pricing uncompetitive vs peers",
        effect: "CASA inflow slows",
        levers: ["Rate review", "Promotional CASA tiers", "Payroll linkage"],
      },
      {
        cause: "CASA balance growth below plan",
        effect: "Higher funding cost / weaker NIM",
        levers: ["Segment-targeted CASA campaigns", "Affluent migration"],
      },
      {
        cause: "Weak CASA funding mix",
        effect: "NII expansion lags plan",
        levers: ["Liquidity dashboard review", "Country pricing committee"],
      },
    ],
  },
  {
    id: "digital_to_cost",
    rootOutcome: "Cost-to-income above plan",
    chain: [
      {
        cause: "Branch transaction share elevated",
        effect: "Unit cost per transaction rises",
        levers: ["Digital migration nudges", "Branch hour optimisation"],
      },
      {
        cause: "Low digital adoption in mass segment",
        effect: "Productivity index flat",
        levers: ["Onboarding UX", "App-led servicing incentives"],
      },
    ],
  },
  {
    id: "pricing_to_volume",
    rootOutcome: "Loan book growth miss",
    chain: [
      {
        cause: "Rates above competitor average",
        effect: "Volume share loss",
        levers: ["Targeted rate ease", "Pre-approved campaigns"],
      },
      {
        cause: "Tighter underwriting thresholds",
        effect: "Approval rate drops",
        levers: ["Segment score refresh", "Risk-return trade-off review"],
      },
    ],
  },
  {
    id: "churn_to_revenue",
    rootOutcome: "Revenue miss vs plan",
    chain: [
      {
        cause: "Elevated churn risk in affluent/privilege",
        effect: "Fee and NII leakage",
        levers: ["Retention outreach", "Privilege benefits refresh"],
      },
      {
        cause: "Weak cross-sell in privilege",
        effect: "Revenue per customer below plan",
        levers: ["RM coverage model", "Wealth product bundling"],
      },
    ],
  },
  {
    id: "single_to_multi_product",
    rootOutcome: "Cross-sell rate below plan (Emerging Affluent/Affluent)",
    chain: [
      {
        cause: "Cards-only or single-product customers not migrated",
        effect: "Low products-per-customer; revenue per customer lags",
        levers: [
          "Emerging Affluent relationship-deepening campaign",
          "Payroll linkage offers",
          "Main-bank bundle pricing",
        ],
      },
      {
        cause: "Value proposition still transactional vs advisory",
        effect: "Weak main-bank primacy; competitor wallet share",
        levers: [
          "Affluent wealth advisory cross-sell",
          "RM outreach on product gaps",
          "Lifestyle privilege activation",
        ],
      },
      {
        cause: "Segment campaigns not sequenced post-acquisition",
        effect: "Net new customers stay single-product",
        levers: [
          "30/60/90-day cross-sell journeys",
          "Digital nudges at activation milestones",
        ],
      },
    ],
  },
  {
    id: "cards_only_to_deposits",
    rootOutcome: "CASA growth miss in Emerging Affluent",
    chain: [
      {
        cause: "High cards spend without salary crediting",
        effect: "Funding balances stay with competitors",
        levers: [
          "Cards-to-CASA conversion offer",
          "Payroll tier-up with fee waivers",
        ],
      },
      {
        cause: "Deposit rates uncompetitive for emerging affluent",
        effect: "Emerging Affluent customers park liquidity elsewhere",
        levers: ["Promotional CASA tiers", "TMRW digital CASA onboarding"],
      },
      {
        cause: "Low digital deposit activation in ASEAN ex-SG",
        effect: "CASA inflow concentrated in Singapore",
        levers: [
          "Country-specific app-led CASA campaigns",
          "Cross-border ASEAN banking narrative",
        ],
      },
    ],
  },
  {
    id: "digital_adoption_asean",
    rootOutcome: "Digital adoption lag outside Singapore",
    chain: [
      {
        cause: "Branch-led servicing habit in MY, TH, ID, VN",
        effect: "Digital txn share below SG benchmark",
        levers: [
          "App activation incentives by country",
          "Digital-only servicing for routine transactions",
        ],
      },
      {
        cause: "Onboarding drop-off in non-SG markets",
        effect: "Net new digital customers below plan",
        levers: [
          "Funnel audit by country",
          "Localised UX and language fixes",
        ],
      },
      {
        cause: "Campaign spend skewed to SG",
        effect: "ASEAN digital-only customer growth uneven",
        levers: [
          "Rebalance media to MY/TH/ID/VN",
          "Segment cross-sell in digital channels",
        ],
      },
    ],
  },
  {
    id: "pb_flow_capture",
    rootOutcome: "Private Bank AUM flows below plan (Singapore)",
    chain: [
      {
        cause: "Portfolio pitch cadence below peer private banks",
        effect: "Client cash idle; flows to competitors",
        levers: [
          "RM portfolio review blitz",
          "CIO house-view product shelves",
        ],
      },
      {
        cause: "CIO product uptake weak vs market moves",
        effect: "Fee and NII opportunity lost on rebalancing",
        levers: [
          "CIO-led investment themes campaign",
          "Structured product ladder for privilege clients",
        ],
      },
      {
        cause: "SG Private Bank market share flat vs #3 target",
        effect: "Revenue and AUM growth trail plan",
        levers: [
          "Competitive win-back on maturing deposits",
          "Referral programme with Affluent upgrade path",
        ],
      },
    ],
  },
];

/** Action playbooks — surfaced when metrics miss plan */
export const ACTION_PLAYBOOKS: PlaybookTemplate[] = [
  {
    id: "casa_behind_plan",
    trigger: "CASA growth behind plan",
    metrics: ["casa_growth_pct"],
    conditions: ["Actual CASA growth below plan in key market"],
    actions: [
      "Trigger deposit rate competitiveness review vs top-3 peers",
      "Launch segment-targeted CASA campaign (mass payroll, affluent tier-up)",
      "Review promotional tier sunset dates and renewal offers",
    ],
    ownerHint: "Personal Banking / Country Treasurer + Marketing",
  },
  {
    id: "nii_behind_plan",
    trigger: "NII behind plan",
    metrics: ["nii_sgd_m"],
    conditions: ["NII actual below plan for country or product"],
    actions: [
      "Decompose NII gap: volume vs margin vs mix",
      "Cross-check CASA funding and loan pricing moves in last 30 days",
      "Escalate to country pricing committee if margin bps above peer band",
    ],
    ownerHint: "Personal Banking / Credit / Country ALCO",
  },
  {
    id: "digital_lag",
    trigger: "Digital adoption lagging",
    metrics: ["digital_adoption_pct"],
    conditions: ["Digital adoption below segment benchmark or prior period"],
    actions: [
      "Audit top-3 drop-off points in onboarding funnel",
      "Shift campaign spend to app acquisition and activation",
      "Bundle digital-only servicing incentives for mass segment",
    ],
    ownerHint: "Marketing + COO",
  },
  {
    id: "cost_above_plan",
    trigger: "Cost-to-income above plan",
    metrics: ["cost_to_income_pct"],
    conditions: ["CTI actual above plan threshold"],
    actions: [
      "Review branch vs digital transaction mix by country",
      "Identify productivity outliers in servicing FTE ratios",
      "Pause non-essential branch expansion / overtime spend",
    ],
    ownerHint: "COO + Apex Retail",
  },
  {
    id: "credit_margin_pressure",
    trigger: "Lending margin or volume pressure",
    metrics: ["margin_bps", "volume_change_pct", "loan_book_growth_pct"],
    conditions: [
      "Margin above peer band with negative volume, or loan growth miss with stable margin",
    ],
    actions: [
      "Segment-level rate test for pre-approved books",
      "Refresh early delinquency watchlist by product and city tier",
      "Hold vs ease decision with explicit risk-return guardrails",
    ],
    ownerHint: "Personal Banking Credit + Country Risk",
  },
  {
    id: "churn_elevated",
    trigger: "Churn risk elevated",
    metrics: ["churn_risk_pct"],
    conditions: ["Churn risk above plan or rising vs prior period"],
    actions: [
      "Trigger privilege/affluent retention playbook",
      "RM outreach to top decile at-risk balances",
      "Review competitor acquisition offers in market",
    ],
    ownerHint: "Marketing + Private Banking",
  },
  {
    id: "emerging_affluent_relationship_depth",
    trigger: "Emerging Affluent cross-sell or relationship depth lag",
    metrics: ["cross_sell_rate", "casa_growth_pct", "net_new_customers"],
    conditions: [
      "Mass segment cross-sell below plan or relationship depth stagnates",
    ],
    actions: [
      "Launch relationship-deepening campaign with payroll linkage incentive",
      "Sequence 30/60/90-day main-bank nudges for new customer cohorts",
      "Bundle fee waivers for CASA + card combo in MY, TH, ID, VN",
    ],
    ownerHint: "Jordan (Personal Banking) + Sam (Marketing)",
  },
  {
    id: "affluent_wealth_cross_sell",
    trigger: "Affluent relationship depth below plan",
    metrics: ["cross_sell_rate", "nps", "revenue_sgd_m"],
    conditions: [
      "Affluent cross-sell below plan or wealth product penetration soft",
    ],
    actions: [
      "Activate Affluent wealth advisory cross-sell — ASEAN banking + lifestyle privileges",
      "RM coverage review for single-product affluent balances",
      "Tier-up affluent clients with privilege benefits and wealth onboarding",
    ],
    ownerHint: "Jordan (Personal Banking) + Morgan (Private Banking)",
  },
  {
    id: "pb_portfolio_pitch",
    trigger: "Private Bank AUM flows or cross-sell soft",
    metrics: ["cross_sell_rate", "revenue_sgd_m", "nii_sgd_m"],
    conditions: [
      "Privilege segment cross-sell below plan or SG Private Bank flow capture lagging",
    ],
    actions: [
      "Run SG portfolio pitch blitz with CIO house-view products",
      "Prioritise idle-cash clients for structured product and fixed income shelves",
      "Track weekly AUM net flows vs #3 private bank benchmark in Singapore",
    ],
    ownerHint: "Morgan (Private Banking)",
  },
  {
    id: "asean_digital_push",
    trigger: "Digital adoption lag outside Singapore",
    metrics: ["digital_adoption_pct", "net_new_customers"],
    conditions: [
      "MY, TH, ID, or VN digital adoption below plan or trailing SG benchmark",
    ],
    actions: [
      "Shift campaign spend to app acquisition in lagging ASEAN markets",
      "Country-specific digital onboarding fixes and activation incentives",
      "Cross-sell deposit and lending in digital channels post-activation",
    ],
    ownerHint: "Sam (Marketing) + COO",
  },
];

const PRIORITY_BY_ID = Object.fromEntries(
  STRATEGIC_PRIORITIES.map((p) => [p.id, p]),
) as Record<StrategicPriorityId, StrategicPriority>;

export function getPersonaKpiHierarchy(personaId: PersonaId): PersonaKpiHierarchy {
  return PERSONA_KPI_HIERARCHY[personaId];
}

export function getStrategicPrioritiesForPersona(
  personaId: PersonaId,
): StrategicPriority[] {
  const hierarchy = getPersonaKpiHierarchy(personaId);
  return hierarchy.priorityIds
    .map((id) => PRIORITY_BY_ID[id])
    .filter(Boolean);
}

export function getMetricRank(
  personaId: PersonaId,
  metric: MetricKey,
): number {
  const hierarchy = getPersonaKpiHierarchy(personaId);
  const primaryIdx = hierarchy.primary.indexOf(metric);
  if (primaryIdx >= 0) return primaryIdx + 1;
  const secondaryIdx = hierarchy.secondary.indexOf(metric);
  if (secondaryIdx >= 0) return hierarchy.primary.length + secondaryIdx + 1;
  const watchIdx = hierarchy.watchlist.indexOf(metric);
  if (watchIdx >= 0) {
    return hierarchy.primary.length + hierarchy.secondary.length + watchIdx + 1;
  }
  return 99;
}

const METRIC_DRIVER_TREE_IDS: Partial<Record<MetricKey, string[]>> = {
  casa_growth_pct: ["casa_to_nii", "cards_only_to_deposits"],
  nii_sgd_m: ["casa_to_nii", "pricing_to_volume", "pb_flow_capture"],
  cost_to_income_pct: ["digital_to_cost"],
  digital_adoption_pct: ["digital_to_cost", "digital_adoption_asean"],
  loan_book_growth_pct: ["pricing_to_volume"],
  margin_bps: ["pricing_to_volume"],
  volume_change_pct: ["pricing_to_volume"],
  churn_risk_pct: ["churn_to_revenue"],
  cross_sell_rate: [
    "churn_to_revenue",
    "single_to_multi_product",
    "pb_flow_capture",
  ],
  revenue_sgd_m: [
    "churn_to_revenue",
    "casa_to_nii",
    "single_to_multi_product",
    "pb_flow_capture",
  ],
  net_new_customers: ["churn_to_revenue", "single_to_multi_product", "digital_adoption_asean"],
  nps: ["churn_to_revenue", "pb_flow_capture"],
};

const PERSONA_STRATEGY_EMPHASIS: Partial<Record<PersonaId, string>> = {
  personal_banking: `Jordan (Personal Banking) lens — own Affluent and Emerging Affluent:
- Lead with single-to-multi-product conversion and value proposition transformation.
- Speak Affluent/Emerging Affluent in answers; when querying segments, map Affluent → affluent/privilege data, Emerging Affluent → mass data.
- Malaysia Apr-2026 YTD anchors: total income 561.7m, net profit 148.2m, CIR 69.3%.
- Balance sheet momentum focus: deposits 61.8B (CASA 19.7B, 32%), AUM 81.3B, external NIM 2.04%.
- Wealth + cards focus: wealth fees 118.2m (Affluent 94.8m), cards net fees 31.6m vs 42.7m budget.
- Tie CASA/NIM and cross-sell misses to Emerging Affluent cards-to-deposits and Affluent wealth advisory playbooks.`,
  private_banking: `Morgan (Private Banking) lens:
- Strategic goal: become 3rd largest private bank in Singapore.
- Lead with Private Wealth metrics only: Private Bank + Private Client AUM flow capture, portfolio pitching, and CIO product uptake.
- Treat Private Client as a private-banking book within Private Wealth (not the same as privilege/Affluent).
- Partner with Jordan on Affluent upgrade path; focus on SG market share and idle-cash conversion.`,
  marketing: `Sam (Marketing) lens:
- Regional push: grow digital-only customers beyond Singapore across ASEAN (MY, TH, ID, VN).
- Lead with digital adoption gaps by country, segment campaigns, and cross-sell activation.
- Support Emerging Affluent relationship-deepening journeys and Affluent engagement; rebalance spend from SG-heavy baselines when data shows ASEAN lag.`,
};

export function getDriverTreesForMetric(metric: MetricKey): DriverTree[] {
  const treeIds = METRIC_DRIVER_TREE_IDS[metric];
  if (!treeIds?.length) return [];
  return DRIVER_TREES.filter((tree) => treeIds.includes(tree.id));
}

export function getPlaybooksForMetric(metric: MetricKey): PlaybookTemplate[] {
  return ACTION_PLAYBOOKS.filter((pb) => pb.metrics.includes(metric));
}

function formatPersonalBankingCustomerGroups(): string {
  return PERSONAL_BANKING_CUSTOMER_GROUPS.map(
    (g) =>
      `- ${g.label} (${g.fullName}): ${g.valueProposition} | Data segments: ${g.linkedDataSegments.join(", ")} | Goals: ${g.conversionGoals[0]}`,
  ).join("\n");
}

function playbooksForPersona(personaId: PersonaId): PlaybookTemplate[] {
  const personaPlaybookIds: Partial<Record<PersonaId, string[]>> = {
    personal_banking: [
      "emerging_affluent_relationship_depth",
      "affluent_wealth_cross_sell",
      "casa_behind_plan",
      "nii_behind_plan",
    ],
    private_banking: ["pb_portfolio_pitch", "affluent_wealth_cross_sell", "churn_elevated"],
    marketing: [
      "asean_digital_push",
      "emerging_affluent_relationship_depth",
      "digital_lag",
      "churn_elevated",
    ],
  };
  const ids = personaPlaybookIds[personaId];
  if (!ids) return ACTION_PLAYBOOKS.slice(0, 5);
  const byId = Object.fromEntries(ACTION_PLAYBOOKS.map((pb) => [pb.id, pb]));
  return ids.map((id) => byId[id]).filter(Boolean);
}

/** Compact strategy block injected into the agent system prompt */
export function buildBusinessContextPrompt(personaId: PersonaId): string {
  const hierarchy = getPersonaKpiHierarchy(personaId);
  const priorities = getStrategicPrioritiesForPersona(personaId);

  const priorityLines = priorities
    .map((p) => `- ${p.label}: ${p.description}`)
    .join("\n");

  const kpiLines = [
    `Primary (surface first): ${hierarchy.primary.join(", ")}`,
    `Secondary: ${hierarchy.secondary.join(", ")}`,
    hierarchy.watchlist.length
      ? `Watchlist: ${hierarchy.watchlist.join(", ")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const driverSummary = DRIVER_TREES.map(
    (tree) =>
      `${tree.rootOutcome} ← ${tree.chain.map((l) => l.cause).join(" → ")}`,
  ).join("\n");

  const playbookSummary = playbooksForPersona(personaId)
    .map((pb) => `When ${pb.trigger}: ${pb.actions[0]}`)
    .join("\n");

  const personalBankingGroupsBlock =
    personaId === "personal_banking" || personaId === "marketing" || personaId === "private_banking"
      ? `\nPersonal Banking customer groups (use Affluent/Emerging Affluent labels in prose; query underlying segments in tools):\n${formatPersonalBankingCustomerGroups()}\n`
      : "";

  const personaEmphasis = PERSONA_STRATEGY_EMPHASIS[personaId]
    ? `\nExecutive lens emphasis:\n${PERSONA_STRATEGY_EMPHASIS[personaId]}\n`
    : "";

  return `## Business strategy context (Apex ASEAN Retail)

Cross-cutting Personal Banking revenue driver: convert single-product → main-bank / multi-product customers and transform the customer value proposition.

Wealth taxonomy (locked):
- Retail Wealth = existing Personal Banking wealth (Affluent/Emerging Affluent transactors with investment/insurance/treasury).
- Private Wealth = Private Bank + Private Client private banking book.
- Private Wealth and Retail Wealth are mutually exclusive; group wealth = Private Wealth + Retail Wealth with no double-counting.
- Private Client is not "privilege"; privilege remains the affluent client group.

Strategic priorities for this lens:
${priorityLines}
${personalBankingGroupsBlock}${personaEmphasis}
KPI hierarchy — rank insights in this order:
${kpiLines}

Typical variance drivers:
${driverSummary}

Action instincts (suggest when data shows a miss vs plan):
${playbookSummary}

When tool results include strategicContext.flaggedInsights, lead with highest-priority flags before secondary detail. Tie recommendations to the playbooks and drivers above — do not invent metrics.`;
}

export interface FlaggedInsight {
  metric: MetricKey;
  scope: string;
  actual: number;
  plan: number;
  variancePct: number;
  priorityRank: number;
  strategicPriority?: StrategicPriorityId;
  behindPlan: boolean;
  suggestedPlaybooks: string[];
  driverHints: string[];
}

export function isBehindPlan(
  actual: number,
  plan: number,
  metric: MetricKey,
): boolean {
  if (plan === 0) return false;
  // Lower is better for cost and churn
  if (metric === "cost_to_income_pct" || metric === "churn_risk_pct") {
    return actual > plan;
  }
  return actual < plan;
}

export function variancePct(
  actual: number,
  plan: number,
  metric: MetricKey,
): number {
  if (plan === 0) return 0;
  const raw = ((actual - plan) / Math.abs(plan)) * 100;
  if (metric === "cost_to_income_pct" || metric === "churn_risk_pct") {
    return -raw;
  }
  return raw;
}

export function buildFlaggedInsight(params: {
  personaId: PersonaId;
  metric: MetricKey;
  scope: string;
  actual: number;
  plan: number;
}): FlaggedInsight | null {
  const { personaId, metric, scope, actual, plan } = params;
  const behind = isBehindPlan(actual, plan, metric);
  const rank = getMetricRank(personaId, metric);

  if (!behind && rank > getPersonaKpiHierarchy(personaId).primary.length) {
    return null;
  }

  const priorities = getStrategicPrioritiesForPersona(personaId);
  const strategicPriority = priorities.find((p) =>
    p.linkedMetrics.includes(metric),
  )?.id;

  const playbooks = getPlaybooksForMetric(metric);
  const drivers = getDriverTreesForMetric(metric);

  return {
    metric,
    scope,
    actual,
    plan,
    variancePct: variancePct(actual, plan, metric),
    priorityRank: rank,
    strategicPriority,
    behindPlan: behind,
    suggestedPlaybooks: playbooks.map((pb) => pb.trigger),
    driverHints: drivers.flatMap((t) =>
      t.chain.map((l) => `${l.cause} → ${l.effect}`),
    ),
  };
}

export function sortFlaggedInsights(
  insights: FlaggedInsight[],
): FlaggedInsight[] {
  return [...insights].sort((a, b) => {
    if (a.behindPlan !== b.behindPlan) return a.behindPlan ? -1 : 1;
    return a.priorityRank - b.priorityRank;
  });
}
