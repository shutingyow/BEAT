-- Local test fixture for the raw_convex schema — no Convex credentials
-- needed. Values mirror convex/seed/personalBankingMalaysia.ts (MY Personal Banking, as-of
-- 2026-04-30, e.g. MY income_total 561.7 Apr YTD; all figures synthetic) plus two illustrative SG
-- stub rows for provenance testing.
--
-- Usage (after ddl.sql):
--   psql "$DATABASE_URL" -f scripts/sync-convex-to-neon/fixtures/raw_convex_fixture.sql
--
-- convex_id values are synthetic ("fixture_*") — real syncs use Convex _ids.

begin;

truncate raw_convex.facts;
truncate raw_convex.metric_definitions;

insert into raw_convex.metric_definitions
  (convex_id, metric_key, label, domain, unit, sort_order, metadata, extraction_run_id, extracted_at)
values
  ('fixture_def_income_total',    'income_total',    'Total income',          'business_shape',    'lcy_m', 999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z'),
  ('fixture_def_expenses',        'expenses',        'Expenses',              'business_shape',    'lcy_m', 999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z'),
  ('fixture_def_operating_profit','operating_profit','Operating profit',      'business_shape',    'lcy_m', 999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z'),
  ('fixture_def_net_profit',      'net_profit',      'Net profit',            'business_shape',    'lcy_m', 999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z'),
  ('fixture_def_cir_pct',         'cir_pct',         'Cost to income ratio',  'business_shape',    'pct',   999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z'),
  ('fixture_def_deposits_total',  'deposits_total',  'Deposits - Total',      'business_momentum', 'lcy_b', 999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z'),
  ('fixture_def_deposits_casa',   'deposits_casa',   'Deposits - CASA',       'business_momentum', 'lcy_b', 999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z'),
  ('fixture_def_aum_total',       'aum_total',       'AUM - Total',           'business_momentum', 'lcy_b', 999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z'),
  ('fixture_def_cards_net_fees',  'cards_net_fees',  'Cards net fees',        'business_momentum', 'lcy_m', 999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z'),
  ('fixture_def_customers_total', 'customers_total', 'Customers - Total',     'business_momentum', 'count', 999, null, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z');

insert into raw_convex.facts
  (convex_id, country_code, segment, client_group, period_key, period_type, scenario, metric_key, value,
   wealth_channel, wealth_unit, fee_type, product_line, currency, as_of, updated_at_ms,
   extraction_run_id, extracted_at, source_as_of, freshness_class)
values
  -- MY Personal Banking business shape, reported YTD Apr 2026 (authoritative)
  ('fixture_f01', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'income_total', 561.7,        'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f02', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'income_total', 574.9,        'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f03', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'expenses', 389.4,            'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f04', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'expenses', 401.6,            'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f05', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'operating_profit', 172.3,    'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f06', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'operating_profit', 173.3,    'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f07', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'net_profit', 148.2,          'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f08', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'net_profit', 111.8,          'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f09', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'cir_pct', 69.3,              'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f10', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'cir_pct', 69.9,              'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),

  -- MY Personal Banking monthly income momentum (authoritative)
  ('fixture_f11', 'MY', 'personal_banking', 'all', '2026-02', 'month', 'actual', 'income_total', 134.2,        'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f12', 'MY', 'personal_banking', 'all', '2026-03', 'month', 'actual', 'income_total', 139.8,        'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f13', 'MY', 'personal_banking', 'all', '2026-04', 'month', 'actual', 'income_total', 147.6,        'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),

  -- MY Personal Banking business momentum, reported YTD snapshots (authoritative)
  ('fixture_f14', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'deposits_total', 61.8,       'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f15', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'deposits_total', 64.9,       'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f16', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'deposits_casa', 19.7,        'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f17', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'deposits_casa', 20.8,        'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f18', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'aum_total', 81.3,            'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f19', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'aum_total', 84.5,            'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f20', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'cards_net_fees', 31.6,       'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f21', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'cards_net_fees', 42.7,       'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f22', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'customers_total', 2610000,   'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),
  ('fixture_f23', 'MY', 'personal_banking', 'all', '2026-04', 'ytd',   'budget', 'customers_total', 2660000,   'retail_wealth', 'all', null, null, 'MYR', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'authoritative'),

  -- SG Personal Banking illustrative stub rows (values NOT authoritative)
  ('fixture_f24', 'SG', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'income_total',     512.0,   'retail_wealth', 'all', null, null, 'SGD', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'stub'),
  ('fixture_f25', 'SG', 'personal_banking', 'all', '2026-04', 'ytd',   'actual', 'net_profit',       142.0,   'retail_wealth', 'all', null, null, 'SGD', '2026-04-30', 1750000000000, '00000000-0000-0000-0000-000000000001', '2026-07-21T00:00:00Z', '2026-04-30', 'stub');

commit;
