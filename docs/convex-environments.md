# Convex environments

BEAT stores metrics in [Convex](https://convex.dev). Dev and prod are separate deployments — seed and deploy commands must target the right one.

## Deployments

| Environment | Deployment slug | Convex URL |
|-------------|-----------------|------------|
| **Dev** (local `npx convex dev`) | Your personal dev deployment | Shown in terminal when `convex dev` starts, or `npx convex dashboard` → Settings |
| **Prod** (Telegram go-live) | `your-prod-deployment` | `https://your-prod-deployment.convex.cloud` |

Set the URL in Vercel **Production** (and locally in `.env.local` when testing against prod):

```bash
NEXT_PUBLIC_CONVEX_URL=https://your-prod-deployment.convex.cloud
CONVEX_URL=https://your-prod-deployment.convex.cloud
```

Redeploy Vercel after changing Convex env vars.

---

## Seed commands

Run from project root after `npm install`.

### Dev (default deployment)

```bash
npm run convex:seed:all
```

Individual seeds:

```bash
npm run convex:seed:my-personal-banking
npm run convex:seed:private-banking-stubs
npm run convex:seed:asean-stubs
npm run convex:seed:asean-proxy
```

### Prod (`your-prod-deployment`)

Push functions first, then seed:

```bash
npx convex deploy --prod
npm run convex:seed:all:prod
```

| Seed | What it loads |
|------|----------------|
| `personalBankingMalaysia` | MY Personal Banking authoritative data (incl. Emerging Affluent wealth) |
| `privateBankingStubs` | Private Wealth / group wealth synthetic stubs |
| `aseanStubs` | SG/TH/ID/VN all-book + **Emerging Affluent stub** momentum/wealth |
| `aseanProxy` | ASEAN performance proxy tables |

**MY Emerging Affluent is authoritative** (`personalBankingMalaysia`). **SG/TH/ID/VN Emerging Affluent** rows in `aseanStubs` are scaled stubs (~35% of all-book) for demo coverage only.

---

## Vercel go-live checklist

Before Telegram webhook:

- [ ] `npx convex deploy --prod` — latest functions + schema on `your-prod-deployment`
- [ ] `npm run convex:seed:all:prod` — all four seeds on prod
- [ ] Vercel Production env: `OPENAI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `NEXT_PUBLIC_APP_URL`
- [ ] Vercel Production env: `NEXT_PUBLIC_CONVEX_URL` and `CONVEX_URL` → `https://your-prod-deployment.convex.cloud`
- [ ] Redeploy Vercel after env changes
- [ ] Stop local `npm run telegram:poll`
- [ ] Register Telegram webhook → `https://<your-domain>/api/telegram/webhook`

See [vercel-deploy.md](./vercel-deploy.md) for webhook curl and smoke tests.

---

## Related

- [Emerging Affluent data coverage](./emerging-affluent-data-coverage.md) — which countries have authoritative vs stub Emerging Affluent
- [Vercel deploy](./vercel-deploy.md) — full production setup
