# Emerging Affluent Data Coverage (ASEAN Scope)

## Scope correction

Emerging Affluent (EA segment) is an ASEAN-wide Retail Wealth client segment, not Malaysia-only.  
For Emerging Affluent momentum/wealth queries without an explicit country, routing now resolves to ASEAN (`GROUP`) and returns:
- per-country breakdown: `MY`, `SG`, `TH`, `ID`, `VN`
- plus consolidated `GROUP` rollup (FX-normalized to `SGD` for money metrics)

## Seed audit summary

Sources reviewed:
- `convex/seed/personalBankingMalaysia.ts`
- `convex/seed/aseanStubs.ts`
- `convex/seed/privateBankingStubs.ts`

No external source files are part of this repository; all seed figures are synthetic.

## Country x Emerging Affluent metrics coverage

| Country | `clientGroup=emerging_affluent` facts seeded | Momentum metrics usable for Emerging Affluent asks | Wealth metrics usable for Emerging Affluent asks | Coverage status |
|---|---|---|---|---|
| MY | Yes (rich Emerging Affluent wealth set in `personalBankingMalaysia`) | Yes (`deposits_total`, `deposits_casa`, `aum_total`, cards/customers via Personal Banking facts) | Yes, detailed (`emerging_affluent_fees_*`, `emerging_affluent_aum`, deposits split, invested mix, customers, RM HC/productivity) | **Authoritative (Emerging Affluent-specific)** |
| SG | No explicit Emerging Affluent-tagged rows | Yes (from `aseanStubs` with `clientGroup=all`, used as fallback) | Limited (`fees_total` only, fallback from `clientGroup=all`) | **Stub fallback** |
| TH | No explicit Emerging Affluent-tagged rows | Yes (from `aseanStubs` fallback) | Limited (`fees_total` only, fallback) | **Stub fallback** |
| ID | No explicit Emerging Affluent-tagged rows | Yes (from `aseanStubs` fallback) | Limited (`fees_total` only, fallback) | **Stub fallback** |
| VN | No explicit Emerging Affluent-tagged rows | Yes (from `aseanStubs` fallback) | Limited (`fees_total` only, fallback) | **Stub fallback** |
| GROUP | No direct Emerging Affluent seed row | Yes (rollup of MY+SG+TH+ID+VN facts in `convex/metrics.ts`) | Yes (rollup across countries; for non-MY, currently based on fallback/all stubs) | **Derived rollup** |

## Important caveat

`convex/seed/privateBankingStubs.ts` group wealth is Private Wealth/Retail Wealth `clientGroup=all` synthetic demo data and must not be treated as Emerging Affluent answer by default.  
Emerging Affluent answers must come from `get_wealth_momentum` with `clientGroup=emerging_affluent` behavior (including country breakdown + group rollup).
