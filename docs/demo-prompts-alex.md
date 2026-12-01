# BEAT Demo Prompts — Alex (Regional Retail Head)

Quick setup, demo flow (~15 min), avoid/rephrase table, function walkthrough, persona switching, soft close.

## Quick setup

1. Open `@pulse_demo_bot` in Telegram
2. Send `/start`
3. Stay as **Alex** (default) — no `/persona` needed unless you want a contrast

**Wording tip:** say **"Apex Retail"** for ASEAN rollups (safer than "ASEAN retail").

## Demo flow (~15 min)

### Opening

```
/start
```

Then:

```
How is Apex Retail performing vs plan MTD?
```

*Narrate the ~5s pause: “Pulling ASEAN performance vs plan…”*

### Act 1 — Performance

```
Which country is driving the biggest negative variance?
```

```
What is our CASA growth vs plan across ASEAN?
```

### Act 2 — Causal chain (use explicit wording)

```
Why is Apex Retail below plan MTD?
```

```
What root causes explain the Apex Retail NII miss vs plan?
```

```
What actions should we prioritize to close the Apex Retail plan gap?
```

Optional trust moment:

```
/sources
```

### Act 3 — Drill-down

```
Why did Malaysia card spend underperform?
```

```
How is our cost-to-income vs plan across ASEAN?
```

### Act 4 — Dashboard (links last 24h)

```
Show me a dashboard of ASEAN performance vs plan
```

```
Create a dashboard showing CASA growth by country
```

### Stretch

```
What's driving the NII miss group-wide?
```

```
How is group Private Wealth tracking?
```

*(Private Wealth is Mar 2026 data — mention period if asked)*

### Persona contrast (optional)

```
/persona sam
```

```
Any concerning shifts in affluent customer behaviour across ASEAN?
```

```
/persona alex
```

## Avoid / rephrase

| Avoid | Prefer |
|-------|--------|
| “ASEAN retail below plan” | “**Apex Retail** below plan MTD” |
| “What is it caused by?” | “What root causes explain the **Apex Retail NII miss**?” |
| “How do we solve it?” | “What actions should we prioritize to close the **Apex Retail plan gap**?” |
| “Emerging Affluent across ASEAN” | Stay at group level, or “Malaysia cards…” |

## Function walkthrough

| When you ask… | Tool(s) | What you get |
|---------------|---------|--------------|
| How is Apex Retail vs plan? | `get_performance_vs_plan` | Revenue, NII, CASA, CTI vs plan |
| Which country / why below plan? | `analyze_plan_variance` | Headline variance + lagging countries/products |
| What caused the miss? | `get_root_causes` | Drivers tied to narrative/pricing |
| How do we solve / prioritize? | `get_recommended_actions` | 2–3 prioritized playbooks |
| Show me a dashboard… | `create_dashboard_link` | Fresh `/d/...` link (24h TTL) |
| Group Private Wealth… | `get_private_wealth` | Private Bank wealth at GROUP (Mar window) |
| `/sources` | last-turn provenance | Lineage for the prior answer |

**Alex (`group`)** can use the full retail toolkit. Other personas narrow the lens (e.g. Morgan ≈ Private Wealth-only).

## Soft close

> Prototype with synthetic ASEAN data. Production would plug live warehouses, morning briefs, and each leader’s Telegram lens.

## Notes

- Dashboard token links expire after 24 hours — ask for a new dashboard in Telegram to regenerate.
- Prefer production Telegram webhook (`@pulse_demo_bot`); do not run local `telegram:poll` at the same time.
