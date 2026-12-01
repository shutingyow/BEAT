# Public Demo Disclaimer

BEAT is an independent demo / portfolio project.

- **Apex Retail Banking** is a fictional bank. It is not affiliated with, endorsed by, or derived from any real financial institution.
- **All people are fictional.** Alex, Jordan, Morgan, Avery, Sam and Jamie are demo personas.
- **All numbers are synthetic.** Revenue, NII, CASA, AUM, NPS, plans, budgets and competitor rates are made up for demonstration. Do not use them for any real decision.
- **Seed figures are synthetic fixtures.** Every value in `convex/seed/` (Malaysia consumer banking, Private Wealth / Retail Wealth, ASEAN stubs and proxy) and in the dbt / Neon sync test fixtures is invented. They were not taken from any real report, slide or screenshot. Seed provenance tags are `demo_pack_2026_q1` and `synthetic_fixture`.
- **Re-seed after deploy.** If you deploy to Convex, re-run the seed mutations (`seedPersonalBankingMalaysia`, `seedPrivateBankingStubs`, `seedAseanStubs`, `seedAseanProxy`) so the deployment holds these synthetic values and not older data.
- **No customer or employee data** is included.

## Demo personas

| Persona ID (code) | Name | Role |
|---|---|---|
| `group` | Alex | Regional Retail Head |
| `personal_banking` | Jordan | Consumer Banking Head |
| `private_banking` | Morgan | Private Banking Head |
| `marketing` | Sam | Marketing Head |
| `operations` | Avery | COO |
| `credit` | Jamie | Consumer Credit Head |

## Segment labels

The segment taxonomy below is fictional and exists only for this demo. The code, Convex schema, seed files and dbt models use the same snake_case keys as the labels shown in the app.

| Field | Key in code | Label |
|---|---|---|
| `segment` | `personal_banking` | Personal Banking (consumer banking) |
| `segment` | `private_banking` | Private Banking (group-level wealth book) |
| `segment` | `group` | Group rollup |
| `wealthChannel` | `retail_wealth` | Retail Wealth (wealth for Personal Banking clients) |
| `wealthChannel` | `private_wealth` | Private Wealth (stored under the `private_banking` segment) |
| `clientGroup` | `affluent` | Affluent |
| `clientGroup` | `emerging_affluent` | Emerging Affluent |
| `clientGroup` | `hnw` | High net worth |
| `wealthUnit` (Retail Wealth) | `affluent`, `emerging_affluent` | Affluent, Emerging Affluent |
| `wealthUnit` (Private Wealth) | `private_bank`, `private_client` | Private Bank book, Private Client book |
| `wealthUnit` | `all` | All books in the channel |

Retail Wealth and Private Wealth are mutually exclusive: Retail Wealth rows only use `affluent`, `emerging_affluent` or `all`; Private Wealth rows only use `private_bank`, `private_client` or `all`. Never add the two together.

The persona ID for Jordan is `personal_banking` and for Morgan is `private_banking`.

## Branding

Colors, names and copy are generic. Any resemblance to a real bank's branding, org chart or reporting taxonomy is coincidental.
