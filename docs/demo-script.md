# PULSE Executive Demo Script

**Duration:** ~15 minutes  
**Channel:** Telegram (primary) or local chat API  
**Audience:** Alex (Regional Retail Head) and leadership team

---

## Before the demo

1. PULSE running: `npm run dev` + `npm run telegram:poll`
2. Bot token and OpenAI key configured in `.env.local`
3. `NEXT_PUBLIC_APP_URL` set (use ngrok if demoing dashboard links on phone)
4. Presenter has Telegram open with the PULSE bot

---

## Opening (1 min)

> "PULSE is your personalised leadership intelligence assistant — conversational access to ASEAN retail performance, pricing, and customer insights. Leaders message it on Telegram and get executive summaries with dashboard links for charts."

Send `/start` to show the welcome message and suggested prompts.

---

## Scenario 1: Performance vs plan — Alex (4 min)

**Persona:** Alex (default — Regional Retail Head)

**Ask:**
> How is Apex Retail performing vs plan MTD?

**What to highlight:**
- Concise executive summary with real numbers from ASEAN data
- Variance vs plan called out by country
- Dashboard link — open on phone/laptop for country comparison chart

**Follow-up:**
> Which country is driving the biggest negative variance?

---

## Scenario 2: Customer segments — Sam (3 min)

**Switch persona:**
```
/persona sam
```

**Ask:**
> Any concerning shifts in affluent customer behaviour across ASEAN?

**What to highlight:**
- Marketing lens emphasises segments, churn risk, digital adoption
- Same underlying data, different framing vs Alex's group view

---

## Scenario 3: Drill-down — Alex (4 min)

**Switch back:**
```
/persona alex
```

**Ask:**
> Why did Malaysia card spend underperform?

**What to highlight:**
- Natural follow-up drill-down without re-explaining context
- Pricing and competitive context woven in
- Dashboard link with product/country breakdown

---

## Scenario 4: Credit lens — Jamie (3 min)

**Switch persona:**
```
/persona jamie
```

**Ask:**
> How are mortgage pricing margins vs competitors across ASEAN?

**What to highlight:**
- Credit-focused lens on lending products and margin trade-offs
- Demonstrates one-down personalisation for product heads

---

## Persona reference

| Command | Name | Role |
|---------|------|------|
| `/persona alex` | Alex | Regional Retail Head |
| `/persona jordan` | Jordan | Consumer Banking Head |
| `/persona morgan` | Morgan | Private Banking Head |
| `/persona sam` | Sam | Marketing Head |
| `/persona avery` | Avery | COO |
| `/persona jamie` | Jamie | Consumer Credit Head |

---

## Closing (1 min)

> "This is a prototype with synthetic ASEAN data. Production PULSE would connect to live data warehouses, add proactive morning briefs, and roll out to each leader's Telegram with their default lens pre-configured."

---

## Fallback: local chat API

If Telegram is unavailable during the presentation:

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "How is ASEAN retail performing vs plan?", "personaId": "group"}'
```
