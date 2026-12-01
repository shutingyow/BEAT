import { v } from "convex/values";

export const countryCodeValidator = v.union(
  v.literal("MY"),
  v.literal("SG"),
  v.literal("TH"),
  v.literal("ID"),
  v.literal("VN"),
  v.literal("GROUP"),
);

export const segmentValidator = v.union(
  v.literal("personal_banking"),
  v.literal("private_banking"),
  v.literal("group"),
);

export const clientGroupValidator = v.union(
  v.literal("all"),
  v.literal("affluent"),
  v.literal("emerging_affluent"),
  v.literal("hnw"),
);

export const periodTypeValidator = v.union(v.literal("month"), v.literal("ytd"));

export const scenarioValidator = v.union(
  v.literal("actual"),
  v.literal("budget"),
  v.literal("prior_ytd"),
);

export const wealthChannelValidator = v.union(v.literal("private_wealth"), v.literal("retail_wealth"));

export const wealthUnitValidator = v.union(
  v.literal("private_bank"),
  v.literal("private_client"),
  v.literal("affluent"),
  v.literal("emerging_affluent"),
  v.literal("all"),
);

export const freshnessValidator = v.union(
  v.literal("authoritative"),
  v.literal("stub"),
  v.literal("derived"),
);

export const provenanceScopeValidator = v.object({
  countryCode: v.optional(countryCodeValidator),
  segment: v.optional(segmentValidator),
  periodKey: v.optional(v.string()),
  periodType: v.optional(periodTypeValidator),
  scenario: v.optional(scenarioValidator),
  wealthChannel: v.optional(wealthChannelValidator),
  wealthUnit: v.optional(wealthUnitValidator),
  clientGroup: v.optional(clientGroupValidator),
});

export const provenanceValidator = v.object({
  source: v.string(),
  toolName: v.string(),
  scope: provenanceScopeValidator,
  asOf: v.string(),
  currency: v.optional(v.string()),
  freshness: freshnessValidator,
  metricKeys: v.array(v.string()),
  definitionIds: v.optional(v.array(v.string())),
});

export type AuditFreshness = "authoritative" | "stub" | "derived";
export type CountryCode = "MY" | "SG" | "TH" | "ID" | "VN" | "GROUP";

export function buildFreshnessFromCountry(countryCode?: CountryCode): AuditFreshness {
  if (countryCode === "GROUP") {
    return "derived";
  }
  if (countryCode === "MY") {
    return "authoritative";
  }
  return "stub";
}

