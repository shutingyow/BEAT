// dbt Semantic Layer GraphQL client (shadow-mode stub, Phase 1).
//
// Feature flag: USE_DBT_SEMANTIC_LAYER (default "false" / unset).
// While the flag is off — which it should be until parity is proven — the
// agent tools keep using the Convex query path (src/lib/data/queries.ts,
// convex-client.ts). Nothing imports this module into the agent loop yet;
// it exists so shadow-mode comparisons can be wired up without touching the
// production Telegram/Convex path.
//
// Environment (dbt Cloud Semantic Layer GraphQL API):
//   DBT_SL_HOST           e.g. https://semantic-layer.cloud.getdbt.com
//                         (region-specific; see dbt Cloud → Semantic Layer)
//   DBT_SL_ENVIRONMENT_ID dbt Cloud environment ID with the SL enabled
//   DBT_SL_TOKEN          service token with Semantic Layer Only permission
//   (legacy aliases DBT_HOST / DBT_ENV_ID / DBT_TOKEN are also read)
//
// Disclosure contract: every result carries the provenance_class dimension.
// Any answer built from rows where provenance_class != 'authoritative' must
// be disclosed as stub/derived, exactly like the Convex path does today.

export interface SemanticLayerConfig {
  host: string;
  environmentId: number;
  token: string;
}

export interface MetricQueryRequest {
  metrics: string[];
  groupBy?: string[];
  where?: string[];
  limit?: number;
}

export interface MetricQueryResult {
  status: "SUCCESSFUL" | "FAILED";
  /** Row objects keyed by column name, parsed from the SL arrow/JSON result. */
  rows: Array<Record<string, unknown>>;
  error?: string;
}

const POLL_INTERVAL_MS = 750;
const MAX_POLLS = 40;

let cachedConfig: SemanticLayerConfig | null | undefined;

export function isSemanticLayerEnabled(): boolean {
  return process.env.USE_DBT_SEMANTIC_LAYER === "true";
}

export function getSemanticLayerConfig(): SemanticLayerConfig | null {
  if (cachedConfig !== undefined) return cachedConfig;

  const host = process.env.DBT_SL_HOST ?? process.env.DBT_HOST ?? null;
  const environmentIdRaw =
    process.env.DBT_SL_ENVIRONMENT_ID ?? process.env.DBT_ENV_ID ?? null;
  const token = process.env.DBT_SL_TOKEN ?? process.env.DBT_TOKEN ?? null;

  const environmentId = environmentIdRaw ? Number(environmentIdRaw) : NaN;
  if (!host || !token || !Number.isFinite(environmentId)) {
    cachedConfig = null;
    return cachedConfig;
  }

  cachedConfig = {
    host: host.replace(/\/$/, ""),
    environmentId,
    token,
  };
  return cachedConfig;
}

export function hasSemanticLayerClient(): boolean {
  return isSemanticLayerEnabled() && getSemanticLayerConfig() !== null;
}

async function graphqlRequest<T>(
  config: SemanticLayerConfig,
  query: string,
  variables: Record<string, unknown>,
): Promise<T> {
  const response = await fetch(`${config.host}/api/graphql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.token}`,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(
      `Semantic Layer request failed: ${response.status} ${response.statusText}`,
    );
  }

  const payload = (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };
  if (payload.errors?.length) {
    throw new Error(
      `Semantic Layer GraphQL error: ${payload.errors.map((e) => e.message).join("; ")}`,
    );
  }
  if (!payload.data) {
    throw new Error("Semantic Layer returned no data");
  }
  return payload.data;
}

const CREATE_QUERY_MUTATION = `
  mutation CreateQuery(
    $environmentId: BigInt!
    $metrics: [MetricInput!]!
    $groupBy: [GroupByInput!]
    $where: [WhereInput!]
    $limit: Int
  ) {
    createQuery(
      environmentId: $environmentId
      metrics: $metrics
      groupBy: $groupBy
      where: $where
      limit: $limit
    ) {
      queryId
    }
  }
`;

const POLL_QUERY = `
  query PollResults($environmentId: BigInt!, $queryId: String!) {
    query(environmentId: $environmentId, queryId: $queryId) {
      status
      error
      jsonResult(encoded: false)
    }
  }
`;

/**
 * Runs an async metric query against the dbt Semantic Layer
 * (createQuery → poll until SUCCESSFUL/FAILED).
 *
 * Shadow-mode only in Phase 1: call sites must keep Convex as the source of
 * answers and use this purely for comparison until parity is validated.
 */
export async function queryMetrics(
  request: MetricQueryRequest,
): Promise<MetricQueryResult> {
  const config = getSemanticLayerConfig();
  if (!config) {
    return {
      status: "FAILED",
      rows: [],
      error:
        "Semantic Layer not configured (set DBT_SL_HOST, DBT_SL_ENVIRONMENT_ID, DBT_SL_TOKEN)",
    };
  }

  const created = await graphqlRequest<{ createQuery: { queryId: string } }>(
    config,
    CREATE_QUERY_MUTATION,
    {
      environmentId: config.environmentId,
      metrics: request.metrics.map((name) => ({ name })),
      groupBy: (request.groupBy ?? []).map((name) => ({ name })),
      where: (request.where ?? []).map((sql) => ({ sql })),
      limit: request.limit,
    },
  );

  for (let attempt = 0; attempt < MAX_POLLS; attempt += 1) {
    const polled = await graphqlRequest<{
      query: { status: string; error: string | null; jsonResult: string | null };
    }>(config, POLL_QUERY, {
      environmentId: config.environmentId,
      queryId: created.createQuery.queryId,
    });

    if (polled.query.status === "FAILED") {
      return {
        status: "FAILED",
        rows: [],
        error: polled.query.error ?? "Semantic Layer query failed",
      };
    }
    if (polled.query.status === "SUCCESSFUL") {
      return {
        status: "SUCCESSFUL",
        rows: parseJsonResult(polled.query.jsonResult),
      };
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  return {
    status: "FAILED",
    rows: [],
    error: "Semantic Layer query timed out while polling",
  };
}

function parseJsonResult(
  jsonResult: string | null,
): Array<Record<string, unknown>> {
  if (!jsonResult) return [];
  // jsonResult is a pandas-style "table" payload: { schema, data: [...] }.
  const parsed = JSON.parse(jsonResult) as {
    data?: Array<Record<string, unknown>>;
  };
  return parsed.data ?? [];
}
