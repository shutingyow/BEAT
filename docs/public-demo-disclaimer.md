# Public Demo Disclaimer

PULSE is an independent demo / portfolio project.

- **Apex Retail Banking** is a fictional bank. It is not affiliated with, endorsed by, or derived from any real financial institution.
- **All people are fictional.** Alex, Jordan, Morgan, Avery, Sam and Jamie are demo personas.
- **All numbers are synthetic.** Revenue, NII, CASA, AUM, NPS, plans, budgets and competitor rates are made up for demonstration. Do not use them for any real decision.
- **Seed figures are synthetic fixtures.** Every value in `convex/seed/` (Malaysia consumer banking, GPB / GPFS wealth, ASEAN stubs and proxy) and in the dbt / Neon sync test fixtures is invented. They were not taken from any real report, slide or screenshot. Seed provenance tags are `demo_pack_2026_q1` and `synthetic_fixture`.
- **Re-seed after deploy.** If you deploy to Convex, re-run the seed mutations (`seedPfsMalaysia`, `seedGpbStubs`, `seedAseanStubs`, `seedAseanProxy`) so the deployment holds these synthetic values and not older data.
- **No customer or employee data** is included.

## Demo personas

| Persona ID (code) | Name | Role |
|---|---|---|
| `group` | Alex | Regional Retail Head |
| `pfs` | Jordan | Consumer Banking Head |
| `private_banking` | Morgan | Private Banking Head |
| `marketing` | Sam | Marketing Head |
| `operations` | Avery | COO |
| `credit` | Jamie | Consumer Credit Head |

## Segment labels

The code, Convex schema and seed files still use short internal keys so the app keeps working. They are demo labels only:

| Key in code | Plain-language meaning in public docs |
|---|---|
| `PFS` | Consumer Banking / Personal Banking |
| `GPB` | Private Wealth |
| `GPFS` | Mass Affluent Wealth |
| `ACG` | Affluent Client Group (demo label) |
| `EACG` | Emerging Affluent (demo label) |

## Branding

Colors, names and copy are generic. Any resemblance to a real bank's branding, org chart or reporting taxonomy is coincidental.
