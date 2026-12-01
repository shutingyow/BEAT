# BEAT Business Context (editable)

Human-editable companion to `business-context.ts`. Update priorities here first, then mirror changes in the TypeScript config (or ask BEAT to sync them).

## Personal Banking strategy — two customer groups

| Group | Label | Value proposition | Data segment mapping |
|-------|-------|-------------------|----------------------|
| Affluent Client Group | **Affluent** | Wealth advisory, seamless ASEAN banking, lifestyle privileges | `affluent`, `privilege` |
| Emerging Affluent Client Group | **Emerging Affluent** | Convert cards-only / single-product to deposits and main-bank relationships | `mass` |

**Cross-cutting revenue driver:** single-product → main-bank / multi-product conversion; transform customer value proposition.

**Regional push (Marketing):** increase digital-only customers beyond Singapore across ASEAN (MY, TH, ID, VN).

**Private Banking (Morgan):** become 3rd largest private bank in Singapore; capture AUM flows through portfolio pitching and CIO products.

## Persona ownership

| Executive | Owns |
|-----------|------|
| Jordan (Personal Banking) | Affluent/Emerging Affluent, single-to-multi-product conversion, value prop transformation |
| Sam (Marketing) | Digital adoption beyond SG, segment campaigns, cross-sell activation |
| Morgan (Private Banking) | Private Bank strategy, AUM flows, CIO products, SG market position |

## Strategic priorities (Group ASEAN Retail)

| Priority | What it means | Primary metrics |
|----------|---------------|-----------------|
| CASA growth | Low-cost deposit funding for lending and NIM | `casa_growth_pct`, `nii_sgd_m` |
| NII expansion | Balanced loan growth + deposit mix + pricing | `nii_sgd_m`, `loan_book_growth_pct` |
| Digital adoption | Shift servicing and acquisition to digital | `digital_adoption_pct`, `cost_to_income_pct` |
| ASEAN footprint | Scale across SG, MY, TH, ID, VN | `revenue_sgd_m`, `net_new_customers` |
| Privilege depth | Affluent/privilege cross-sell and retention | `cross_sell_rate`, `nps` |
| **Product relationship depth** | Single-product → main-bank / multi-product conversion | `cross_sell_rate`, `casa_growth_pct`, `net_new_customers` |
| **Private Bank market position** | #3 private bank in SG; AUM flows via CIO products | `cross_sell_rate`, `revenue_sgd_m`, `nps` |
| Cost efficiency | CTI and productivity | `cost_to_income_pct` |
| Credit quality | Margin discipline with stable risk proxies | `margin_bps`, `volume_change_pct` |
| Customer acquisition | Net new customers with acceptable churn | `net_new_customers`, `churn_risk_pct` |

## KPI hierarchy by executive

Reorder lists in `PERSONA_KPI_HIERARCHY` in `business-context.ts` to change what BEAT surfaces first.

| Persona | Primary KPIs | Strategic focus |
|---------|--------------|-----------------|
| Alex (group) | Revenue, NII, CASA, CTI | Full ASEAN P&L, CASA → NII chain |
| Jordan (Personal Banking) | Cross-sell, CASA, net new, NII | Affluent/Emerging Affluent conversion, cards-to-deposits, value prop |
| Morgan (Private Bank) | Cross-sell, revenue, NII, NPS | #3 SG Private Bank, AUM flows, CIO portfolio pitching |
| Sam (marketing) | Digital adoption, net new, cross-sell, churn | ASEAN digital push, segment campaigns |
| Avery (COO) | CTI, digital adoption | Cost and channel mix |
| Jamie (credit) | Margin bps, loan growth, volume | Pricing vs risk trade-offs |

## Driver trees (plan variance)

**CASA → NII**

1. Deposit pricing vs peers → CASA inflow slows
2. Weak CASA growth → higher funding cost / NIM pressure
3. Funding mix shift → NII miss vs plan

**Single-product → multi-product (Emerging Affluent/Affluent)**

1. Cards-only customers not migrated → low products-per-customer
2. Transactional value prop → weak main-bank primacy
3. No post-acquisition cross-sell journey → net new stay single-product

**Cards-only → deposits (Emerging Affluent)**

1. High card spend without payroll → balances with competitors
2. Uncompetitive deposit rates for emerging affluent → CASA leakage
3. Low digital deposit activation in ASEAN ex-SG → CASA concentrated in SG

**Digital adoption — ASEAN ex-SG**

1. Branch-led habit in MY/TH/ID/VN → digital txn share below SG
2. Onboarding drop-off → net new digital customers below plan
3. SG-skewed campaign spend → uneven ASEAN digital growth

**Private Bank flow capture (Singapore)**

1. Weak portfolio pitch cadence → idle cash flows to competitors
2. Low CIO product uptake → missed rebalancing fees
3. Flat SG Private Bank share vs #3 target → AUM growth trails plan

**Digital → cost**

1. High branch share → unit cost rises
2. Low digital adoption → productivity flat → CTI above plan

**Pricing → volume**

1. Rates above peers → volume share loss
2. Tighter underwriting → approval rate drops → loan book miss

## Action playbooks

| Trigger | First actions | Typical owner |
|---------|---------------|---------------|
| Emerging Affluent cross-sell / CASA lag | Cards-to-deposits campaign, payroll linkage, main-bank nudges | Jordan + Sam |
| Affluent relationship depth | Wealth advisory cross-sell, RM coverage, privilege tier-up | Jordan + Morgan |
| Private Bank AUM flows soft | SG portfolio pitch blitz, CIO products, #3 benchmark tracking | Morgan |
| Digital lag outside SG | ASEAN app acquisition, country onboarding fixes, digital cross-sell | Sam + COO |
| CASA behind plan | Rate review, CASA campaign, tier renewal | Personal Banking + Marketing |
| NII behind plan | Decompose volume/margin/mix; ALCO escalation | Personal Banking + Credit |
| Digital lag | Funnel audit, app acquisition shift | Marketing + COO |
| CTI above plan | Branch/digital mix review, productivity outliers | COO |
| Lending pressure | Segment rate test, delinquency watchlist | Credit |
| Churn elevated | Privilege retention, RM outreach | Marketing + Private Bank |

## How BEAT uses this

1. **System prompt** — `buildBusinessContextPrompt(personaId)` injects priorities, Affluent/Emerging Affluent mapping, KPI order, drivers, and persona-weighted playbooks.
2. **Tool responses** — `strategicContext.flaggedInsights` ranks metrics that miss plan against persona KPI hierarchy.
3. **No RAG** — Static config only; suitable for prototype. Replace with strategy doc ingestion later if needed.

## Example: same question, different lens

**Question:** "How are we tracking vs plan?"

- **Jordan (Personal Banking):** Leads with cross-sell rate and CASA vs plan, flags Emerging Affluent mass segment cards-without-deposits pattern in MY, suggests cards-to-deposits campaign and Affluent wealth advisory cross-sell — not Private Bank market share unless asked.
- **Morgan (Private Bank):** Leads with privilege cross-sell and SG revenue vs plan, frames gap against #3 private bank target, suggests portfolio pitch blitz and CIO house-view products — not mass digital adoption unless asked.
- **Sam (marketing):** Leads with digital adoption gaps in TH and ID vs SG benchmark, net new customers above plan, suggests ASEAN digital push and Emerging Affluent activation journeys.
- **Alex (group):** Leads with GROUP revenue and NII miss, flags SG/TH CASA behind plan, suggests ASEAN footprint review and CASA rate playbook.
