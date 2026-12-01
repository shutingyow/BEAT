-- Raw landing schema for Convex → Neon sync (bootstrap, full refresh).
-- Run once against your Neon database:
--   psql "$DATABASE_URL" -f scripts/sync-convex-to-neon/ddl.sql

create schema if not exists raw_convex;

create table if not exists raw_convex.facts (
    convex_id          text primary key,
    country_code       text not null,
    segment            text not null,
    client_group       text not null,
    period_key         text not null,
    period_type        text not null,
    scenario           text not null,
    metric_key         text not null,
    value              double precision not null,
    wealth_channel     text,
    wealth_unit        text,
    fee_type           text,
    product_line       text,
    currency           text not null,
    as_of              text not null,
    updated_at_ms      bigint not null,
    -- Extraction metadata
    extraction_run_id  uuid not null,
    extracted_at       timestamptz not null,
    source_as_of       text not null,
    freshness_class    text not null
        check (freshness_class in ('authoritative', 'stub', 'derived'))
);

create table if not exists raw_convex.metric_definitions (
    convex_id          text primary key,
    metric_key         text not null unique,
    label              text not null,
    domain             text not null,
    unit               text not null,
    sort_order         integer,
    metadata           jsonb,
    -- Extraction metadata
    extraction_run_id  uuid not null,
    extracted_at       timestamptz not null
);

create index if not exists idx_raw_facts_scope
    on raw_convex.facts (country_code, segment, period_key, period_type, client_group);
create index if not exists idx_raw_facts_metric
    on raw_convex.facts (metric_key);
