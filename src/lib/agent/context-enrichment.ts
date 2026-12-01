import {
  buildFlaggedInsight,
  sortFlaggedInsights,
  type FlaggedInsight,
  type MetricKey,
} from "@/config/business-context";
import type { PersonaId } from "@/config/personas";
import type {
  CustomerSegmentsResult,
  MetricTriple,
  PerformanceVsPlanResult,
  PricingInsightsResult,
} from "@/lib/data/types";

const SEGMENT_GUIDANCE: Record<PersonaId, string> = {
  group:
    "Lead with behind-plan flags ranked by persona KPI hierarchy. Reference suggestedPlaybooks and driverHints when recommending actions.",
  personal_banking:
    "Jordan lens: prioritise cross_sell_rate and casa_growth_pct flags. Frame mass segment as Emerging Affluent and affluent/privilege as Affluent. Emphasise single-to-multi-product conversion and relationship-deepening playbooks.",
  private_banking:
    "Morgan lens: prioritise cross_sell_rate and privilege segment flags. Tie gaps to Private Bank #3 Singapore goal, portfolio pitching, and CIO product playbooks.",
  marketing:
    "Sam lens: prioritise digital_adoption_pct outside SG and cross_sell_rate flags. Emphasise ASEAN digital push (MY, TH, ID, VN) and segment campaign activation.",
  operations:
    "Prioritise digital adoption and cost drivers. Reference digital-to-cost playbooks.",
  credit:
    "Prioritise margin and volume flags. Reference pricing-to-volume playbooks.",
};

export interface StrategicContext {
  flaggedInsights: FlaggedInsight[];
  guidance: string;
}

function flagPerformanceMetric(
  personaId: PersonaId,
  metric: MetricKey,
  scope: string,
  triple: MetricTriple,
): FlaggedInsight | null {
  return buildFlaggedInsight({
    personaId,
    metric,
    scope,
    actual: triple.actual,
    plan: triple.plan,
  });
}

export function enrichPerformanceResult(
  result: PerformanceVsPlanResult,
  personaId: PersonaId,
): PerformanceVsPlanResult & { strategicContext: StrategicContext } {
  const insights: FlaggedInsight[] = [];

  const perfMetricKeys: MetricKey[] = [
    "revenue_sgd_m",
    "nii_sgd_m",
    "casa_growth_pct",
    "loan_book_growth_pct",
    "net_new_customers",
    "cost_to_income_pct",
  ];

  for (const country of result.countries) {
    for (const key of perfMetricKeys) {
      const triple = country.metrics[key as keyof typeof country.metrics];
      if (!triple) continue;
      const flag = flagPerformanceMetric(
        personaId,
        key,
        `${country.country} (country)`,
        triple,
      );
      if (flag) insights.push(flag);
    }
  }

  for (const product of result.products) {
    for (const key of perfMetricKeys) {
      const triple = product.metrics[key as keyof typeof product.metrics];
      if (!triple || triple.plan === 0) continue;
      const flag = flagPerformanceMetric(
        personaId,
        key,
        `${product.country}/${product.product}`,
        triple,
      );
      if (flag) insights.push(flag);
    }
  }

  const flaggedInsights = sortFlaggedInsights(insights).slice(0, 8);

  return {
    ...result,
    strategicContext: {
      flaggedInsights,
      guidance: SEGMENT_GUIDANCE[personaId],
    },
  };
}

export function enrichSegmentsResult(
  result: CustomerSegmentsResult,
  personaId: PersonaId,
): CustomerSegmentsResult & { strategicContext: StrategicContext } {
  const insights: FlaggedInsight[] = [];

  for (const segment of result.segments) {
    const scope = `${segment.country}/${segment.segment}`;
    const flags = [
      buildFlaggedInsight({
        personaId,
        metric: "digital_adoption_pct",
        scope,
        actual: segment.digitalAdoptionPct,
        plan: segment.digitalAdoptionPct - segment.vsPriorPeriodPct,
      }),
      buildFlaggedInsight({
        personaId,
        metric: "churn_risk_pct",
        scope,
        actual: segment.churnRiskPct,
        plan: segment.churnRiskPct - 0.5,
      }),
      buildFlaggedInsight({
        personaId,
        metric: "nps",
        scope,
        actual: segment.nps,
        plan: segment.nps - 2,
      }),
    ].filter(Boolean) as FlaggedInsight[];

    insights.push(...flags);
  }

  const flaggedInsights = sortFlaggedInsights(insights).slice(0, 6);

  return {
    ...result,
    strategicContext: {
      flaggedInsights,
      guidance: SEGMENT_GUIDANCE[personaId],
    },
  };
}

export function enrichPricingResult(
  result: PricingInsightsResult,
  personaId: PersonaId,
): PricingInsightsResult & { strategicContext: StrategicContext } {
  const insights: FlaggedInsight[] = [];

  for (const row of result.insights) {
    const scope = `${row.country}/${row.product}`;
    const volumeFlag = buildFlaggedInsight({
      personaId,
      metric: "volume_change_pct",
      scope,
      actual: row.volumeChangePct,
      plan: 0,
    });
    const marginFlag = buildFlaggedInsight({
      personaId,
      metric: "margin_bps",
      scope,
      actual: row.marginBps,
      plan: row.marginBps - 15,
    });
    if (volumeFlag) insights.push(volumeFlag);
    if (marginFlag) insights.push(marginFlag);
  }

  const flaggedInsights = sortFlaggedInsights(insights).slice(0, 6);

  return {
    ...result,
    strategicContext: {
      flaggedInsights,
      guidance:
        "For credit lens, emphasise margin vs volume trade-off and playbook for lending pressure.",
    },
  };
}
