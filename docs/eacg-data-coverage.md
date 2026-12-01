# EACG Data Coverage (ASEAN Scope)

## Scope correction

EACG (EA segment) is an ASEAN-wide GPFS client segment, not Malaysia-only.  
For EACG momentum/wealth queries without an explicit country, routing now resolves to ASEAN (`GROUP`) and returns:
- per-country breakdown: `MY`, `SG`, `TH`, `ID`, `VN`
- plus consolidated `GROUP` rollup (FX-normalized to `SGD` for money metrics)

## Seed audit summary

Sources reviewed:
- `convex/seed/pfsMalaysia.ts`
- `convex/seed/aseanStubs.ts`
- `convex/seed/gpbStubs.ts`

No external source files are part of this repository; all seed figures are synthetic.

## Country x EACG metrics coverage

| Country | `clientGroup=eacg` facts seeded | Momentum metrics usable for EACG asks | Wealth metrics usable for EACG asks | Coverage status |
|---|---|---|---|---|
| MY | Yes (rich EACG wealth set in `pfsMalaysia`) | Yes (`deposits_total`, `deposits_casa`, `aum_total`, cards/customers via PFS facts) | Yes, detailed (`eacg_fees_*`, `eacg_aum`, deposits split, invested mix, customers, RM HC/productivity) | **Authoritative (EACG-specific)** |
| SG | No explicit EACG-tagged rows | Yes (from `aseanStubs` with `clientGroup=all`, used as fallback) | Limited (`fees_total` only, fallback from `clientGroup=all`) | **Stub fallback** |
| TH | No explicit EACG-tagged rows | Yes (from `aseanStubs` fallback) | Limited (`fees_total` only, fallback) | **Stub fallback** |
| ID | No explicit EACG-tagged rows | Yes (from `aseanStubs` fallback) | Limited (`fees_total` only, fallback) | **Stub fallback** |
| VN | No explicit EACG-tagged rows | Yes (from `aseanStubs` fallback) | Limited (`fees_total` only, fallback) | **Stub fallback** |
| GROUP | No direct EACG seed row | Yes (rollup of MY+SG+TH+ID+VN facts in `convex/metrics.ts`) | Yes (rollup across countries; for non-MY, currently based on fallback/all stubs) | **Derived rollup** |

## Important caveat

`convex/seed/gpbStubs.ts` group wealth is GPB/GPFS `clientGroup=all` synthetic demo data and must not be treated as EACG answer by default.  
EACG answers must come from `get_wealth_momentum` with `clientGroup=eacg` behavior (including country breakdown + group rollup).
