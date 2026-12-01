import type { PersonaId } from "@/config/personas";

export type PersonaLens = PersonaId;

export type CountryCode = "SG" | "MY" | "TH" | "ID" | "VN" | "GROUP";

export type ProductCode =
  | "deposits"
  | "mortgages"
  | "cards"
  | "personal_loans"
  | "wealth"
  | "fx";

export type SegmentCode = "mass" | "affluent" | "privilege";

export type Period = "mtd" | "qtd" | "ytd";

export type NarrativeSeverity = "info" | "watch" | "alert";
export type AuditFreshness = "authoritative" | "stub" | "derived";

export type DrilldownTopic =
  | "performance"
  | "segments"
  | "pricing"
  | "operations"
  | "narrative";

export interface MetricTriple {
  actual: number;
  plan: number;
  priorPeriod: number;
}

export interface CountryPerformance {
  country: CountryCode;
  metrics: {
    revenue_sgd_m: MetricTriple;
    nii_sgd_m: MetricTriple;
    casa_growth_pct: MetricTriple;
    loan_book_growth_pct: MetricTriple;
    net_new_customers: MetricTriple;
    cost_to_income_pct: MetricTriple;
  };
}

export interface ProductPerformance {
  country: CountryCode;
  product: ProductCode;
  metrics: {
    revenue_sgd_m: MetricTriple;
    nii_sgd_m: MetricTriple;
    casa_growth_pct: MetricTriple;
    loan_book_growth_pct: MetricTriple;
    net_new_customers: MetricTriple;
    cost_to_income_pct: MetricTriple;
  };
}

export interface PerformanceData {
  period: string;
  asOf: string;
  countries: CountryPerformance[];
  products: ProductPerformance[];
}

export interface CustomerSegment {
  country: CountryCode;
  segment: SegmentCode;
  activeCustomers: number;
  churnRiskPct: number;
  digitalAdoptionPct: number;
  nps: number;
  crossSellRate: number;
  vsPriorPeriodPct: number;
}

export interface SegmentsData {
  asOf: string;
  segments: CustomerSegment[];
}

export interface PricingInsight {
  country: CountryCode;
  product: ProductCode;
  ourRate: number;
  competitorAvg: number;
  marginBps: number;
  volumeChangePct: number;
  recentMoveBps: number;
  recommendation: string;
}

export interface PricingData {
  asOf: string;
  insights: PricingInsight[];
}

export interface OperationalMetrics {
  country: CountryCode;
  costToIncome: number;
  costToIncomePlan: number;
  digitalTxnShare: number;
  branchTxnShare: number;
  productivityIndex: number;
}

export interface OperationsData {
  asOf: string;
  countries: OperationalMetrics[];
}

export interface WeeklyNarrative {
  country: CountryCode;
  headline: string;
  detail: string;
  severity: NarrativeSeverity;
}

export interface NarrativesData {
  weekOf: string;
  narratives: WeeklyNarrative[];
}

export interface PerformanceVsPlanResult {
  lens: PersonaLens;
  period: Period;
  asOf: string;
  dataSource?: "convex_personal_banking_facts";
  datasetLabel?: string;
  metricDefinition?: string;
  countries: CountryPerformance[];
  products: ProductPerformance[];
  provenance?: Provenance[];
}

export interface CustomerSegmentsResult {
  lens: PersonaLens;
  asOf: string;
  segments: CustomerSegment[];
  digitalHighlights?: Array<{
    country: CountryCode;
    digitalAdoptionPct: number;
    digitalTxnShare: number;
  }>;
  provenance?: Provenance[];
}

export interface PricingInsightsResult {
  lens: PersonaLens;
  asOf: string;
  insights: PricingInsight[];
  provenance?: Provenance[];
}

export interface OperationalMetricsResult {
  lens: PersonaLens;
  asOf: string;
  countries: OperationalMetrics[];
  provenance?: Provenance[];
}

export interface DrilldownResult {
  lens: PersonaLens;
  topic: DrilldownTopic;
  country?: CountryCode;
  product?: ProductCode;
  performance?: ProductPerformance | CountryPerformance;
  segment?: CustomerSegment;
  pricing?: PricingInsight;
  operations?: OperationalMetrics;
  narrative?: WeeklyNarrative;
  provenance?: Provenance[];
}

export interface WeeklyNarrativesResult {
  weekOf: string;
  narratives: WeeklyNarrative[];
  provenance?: Provenance[];
}

export interface Provenance {
  source: string;
  toolName: string;
  scope: {
    countryCode?: CountryCode;
    segment?: "personal_banking" | "private_banking" | "group";
    periodKey?: string;
    periodType?: "month" | "ytd";
    scenario?: "actual" | "budget" | "prior_ytd";
    wealthChannel?: "private_wealth" | "retail_wealth";
    wealthUnit?: "private_bank" | "private_client" | "affluent" | "emerging_affluent" | "all";
    clientGroup?: "all" | "affluent" | "emerging_affluent" | "hnw";
  };
  asOf: string;
  currency?: string;
  freshness: AuditFreshness;
  metricKeys: string[];
  definitionIds?: string[];
}

export interface ToolCallAudit {
  toolName: string;
  argsJson?: string;
}

export interface DashboardMetric {
  label: string;
  value: string;
  varianceVsPlan?: number;
  unit?: string;
}

export interface DashboardChart {
  title: string;
  subtitle?: string;
  type: "bar" | "line";
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: Array<{ key: string; label: string; color?: string }>;
}

export interface DashboardTable {
  title: string;
  subtitle?: string;
  columns: Array<{ key: string; label: string }>;
  rows: Array<Record<string, string | number>>;
}

export interface DashboardPayload {
  title: string;
  subtitle?: string;
  persona: PersonaLens;
  generatedAt: string;
  provenance?: Provenance[];
  metrics?: DashboardMetric[];
  charts?: DashboardChart[];
  tables?: DashboardTable[];
}

export type PerformanceMetricKey = keyof CountryPerformance["metrics"];

export interface VarianceSummary {
  metric: PerformanceMetricKey;
  actual: number;
  plan: number;
  variancePct: number;
  gap: number;
  direction: "above" | "below" | "on_plan";
}

export interface PlanVarianceDriver {
  type: "country" | "product" | "segment" | "pricing";
  country: CountryCode;
  product?: ProductCode;
  segment?: SegmentCode;
  metric: PerformanceMetricKey;
  variance: VarianceSummary;
  contributionNote: string;
}

export interface NarrativeEvidence {
  country: CountryCode;
  headline: string;
  detail: string;
  severity: NarrativeSeverity;
  relevance: string;
}

export interface PlanVarianceAnalysisResult {
  lens: PersonaLens;
  period: Period;
  asOf: string;
  dataSource?: "convex_personal_banking_facts";
  datasetLabel?: string;
  metricDefinition?: string;
  scope: "group" | "country" | "product";
  country?: CountryCode;
  product?: ProductCode;
  headline: VarianceSummary;
  laggingCountries: Array<{
    country: CountryCode;
    revenueVariance: VarianceSummary;
  }>;
  laggingProducts: Array<{
    country: CountryCode;
    product: ProductCode;
    revenueVariance: VarianceSummary;
  }>;
  suggestedFollowUps: string[];
  provenance?: Provenance[];
}

export interface RootCauseAnalysisResult {
  lens: PersonaLens;
  period: Period;
  asOf: string;
  scope: "group" | "country" | "product";
  country?: CountryCode;
  product?: ProductCode;
  headline: VarianceSummary;
  drivers: PlanVarianceDriver[];
  narrativeEvidence: NarrativeEvidence[];
  pricingDrivers: PricingInsight[];
  segmentDrivers: CustomerSegment[];
  suggestedFollowUps: string[];
  provenance?: Provenance[];
}

export interface RecommendedAction {
  priority: 1 | 2 | 3;
  action: string;
  rationale: string;
  source: "pricing" | "narrative" | "segment" | "operations";
  country: CountryCode;
  product?: ProductCode;
}

export interface RecommendedActionsResult {
  lens: PersonaLens;
  asOf: string;
  country?: CountryCode;
  product?: ProductCode;
  actions: RecommendedAction[];
  suggestedFollowUps: string[];
  provenance?: Provenance[];
}

export interface PersonalBankingMetricFactRow {
  metricKey: string;
  label: string;
  value: number;
  unit: "lcy_m" | "lcy_b" | "sgd_m" | "sgd_b" | "pct" | "bps" | "count" | "ratio";
  clientGroup: "all" | "affluent" | "emerging_affluent" | "hnw";
  budget?: number;
  priorYear?: number;
  wealthChannel?: "private_wealth" | "retail_wealth";
  wealthUnit?: "private_bank" | "private_client" | "affluent" | "emerging_affluent" | "all";
  feeType?: string;
  productLine?: string;
  currency: "MYR" | "SGD" | "THB" | "IDR" | "VND";
}

export interface PersonalBankingScopedMetricsResult {
  countryCode: CountryCode;
  segment: "personal_banking" | "private_banking" | "group";
  periodKey: string;
  periodType: "month" | "ytd";
  scenario: "actual" | "budget" | "prior_ytd";
  asOf: string;
  rows: PersonalBankingMetricFactRow[];
  provenance?: Provenance[];
}

export interface PersonalBankingDepositNimResult {
  countryCode: CountryCode;
  segment: "personal_banking" | "private_banking" | "group";
  periodKey: string;
  periodType: "month" | "ytd";
  scenario: "actual" | "budget" | "prior_ytd";
  asOf: string;
  headline: PersonalBankingMetricFactRow[];
  casaProductRates: PersonalBankingMetricFactRow[];
  provenance?: Provenance[];
}

export interface PrivateWealthMetricsResult {
  countryCode: CountryCode;
  segment: "personal_banking" | "private_banking" | "group";
  periodKey: string;
  periodType: "month" | "ytd";
  scenario: "actual" | "budget" | "prior_ytd";
  asOf: string;
  wealthChannel: "private_wealth";
  wealthUnit: "private_bank" | "private_client" | "all";
  rows: PersonalBankingMetricFactRow[];
  provenance?: Provenance[];
}
