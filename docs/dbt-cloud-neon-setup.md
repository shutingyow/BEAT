# dbt Cloud and Neon onboarding

This guide sets up Neon Postgres as the warehouse for dbt Cloud, then exposes production metrics through the dbt Semantic Layer GraphQL API to a server-only Vercel client.

No live credentials are assumed. Replace every value in angle brackets, such as `<NEON_DATABASE>`, in the relevant console. Never paste a real password or token into this file, source code, a commit, or a support ticket.

## What you will create

- One Neon project and database.
- Separate Postgres logins for dbt development, dbt production jobs, Semantic Layer reads, and optional direct application reads.
- One dbt Cloud project with one Development environment and one Production deployment environment.
- One minimum-permission dbt service token for the Semantic Layer.
- Server-only Vercel variables for a GraphQL client.

Keep these two dbt workflows separate:

- **dbt Cloud IDE development** uses the Development environment, your personal database login, a personal development schema, and a feature branch. Commands run only when a developer starts them.
- **Production jobs** use the Production deployment environment, a shared service login, the production schema, and the production Git branch. Jobs run manually or on a schedule and publish the production manifest used by the Semantic Layer.

Do not use an IDE credential for a production job. Do not point IDE development at the production schema.

## 1. Create a Neon project

1. Sign in at [console.neon.tech](https://console.neon.tech).
2. Click **New Project**.
3. Enter:
   - **Project name:** `<NEON_PROJECT_NAME>`
   - **Postgres version:** use the current default unless the project has a compatibility requirement.
   - **Cloud provider and region:** choose the region nearest dbt Cloud and the Vercel functions that will query it.
4. Click **Create Project**.
5. On the project dashboard, note the default branch, database, and owner role. Typical placeholders are:

   ```text
   Branch: <NEON_BRANCH>
   Database: <NEON_DATABASE>
   Owner role: <NEON_OWNER_ROLE>
   ```

6. Click **Connect**. Select the branch, database, compute, and owner role.
7. Turn **Connection pooling** off and record the direct host without copying the password into notes:

   ```text
   <NEON_ENDPOINT_ID>.<NEON_REGION>.aws.neon.tech
   ```

   A pooled host contains `-pooler`, while a direct host does not.

Neon requires TLS. Keep `sslmode=require` and `channel_binding=require` when a generated connection string contains them.

## 2. Choose direct or pooled connections

Use the connection type for the workload, not one URL everywhere.

| Workload | Connection | Database permission |
| --- | --- | --- |
| dbt Cloud IDE | Direct host | Write only to the developer's schema; read required sources |
| dbt Cloud production jobs | Direct host | Write to the production schema; read required sources |
| dbt Semantic Layer warehouse credential | Direct host | Read-only access to production models |
| Vercel app calling dbt GraphQL | No Neon connection | dbt service token only |
| Vercel app that also queries Neon directly | Pooled host | Read-only access to approved schemas |
| Migrations, `pg_dump`, or session-dependent tools | Direct host | Only the permissions that operation needs |

Neon's pooled endpoint uses PgBouncer in transaction mode. It is a good fit for short-lived serverless requests, but not for dbt jobs, migrations, temporary tables, `LISTEN/NOTIFY`, or other session-level behavior.

If the application only calls the dbt Semantic Layer GraphQL API, it does not need `DATABASE_URL`. The app sends HTTPS requests to dbt, and dbt uses the separate read-only Semantic Layer warehouse credential.

## 3. Create schemas and restricted database roles

Open **SQL Editor** in Neon and connect as `<NEON_OWNER_ROLE>`. Create restricted roles through SQL. Roles created through the Neon Console, API, or CLI receive `neon_superuser` membership and are too privileged for these workloads.

Replace the database name, role names, and password placeholders before running each statement. Generate every password in a password manager.

### Production dbt writer

```sql
CREATE ROLE dbt_prod WITH LOGIN PASSWORD '<DBT_PROD_PASSWORD>';

GRANT CONNECT ON DATABASE <NEON_DATABASE> TO dbt_prod;
CREATE SCHEMA IF NOT EXISTS analytics AUTHORIZATION dbt_prod;
GRANT USAGE, CREATE ON SCHEMA analytics TO dbt_prod;

-- Repeat these source grants for each schema dbt must read.
GRANT USAGE ON SCHEMA <SOURCE_SCHEMA> TO dbt_prod;
GRANT SELECT ON ALL TABLES IN SCHEMA <SOURCE_SCHEMA> TO dbt_prod;
ALTER DEFAULT PRIVILEGES IN SCHEMA <SOURCE_SCHEMA>
  GRANT SELECT ON TABLES TO dbt_prod;
```

The owner or source-ingestion role must run the `ALTER DEFAULT PRIVILEGES` statement. Default privileges apply only to objects later created by the role that runs the statement.

### Development dbt writer

Use one login and schema per developer. This example uses `alex`; replace it with a short, stable identifier.

```sql
CREATE ROLE dbt_dev_alex WITH LOGIN PASSWORD '<DBT_DEV_ALEX_PASSWORD>';

GRANT CONNECT ON DATABASE <NEON_DATABASE> TO dbt_dev_alex;
CREATE SCHEMA IF NOT EXISTS dbt_alex AUTHORIZATION dbt_dev_alex;
GRANT USAGE, CREATE ON SCHEMA dbt_alex TO dbt_dev_alex;

GRANT USAGE ON SCHEMA <SOURCE_SCHEMA> TO dbt_dev_alex;
GRANT SELECT ON ALL TABLES IN SCHEMA <SOURCE_SCHEMA> TO dbt_dev_alex;
ALTER DEFAULT PRIVILEGES IN SCHEMA <SOURCE_SCHEMA>
  GRANT SELECT ON TABLES TO dbt_dev_alex;
```

Never give a development login `CREATE` on `analytics`.

### Shared read-only privileges

Create a no-login group role, then give separate logins to the Semantic Layer and to any app that truly needs direct Neon access.

```sql
CREATE ROLE analytics_readonly NOLOGIN;

GRANT CONNECT ON DATABASE <NEON_DATABASE> TO analytics_readonly;
GRANT USAGE ON SCHEMA analytics TO analytics_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA analytics TO analytics_readonly;

-- dbt_prod owns future production objects, so set its defaults explicitly.
ALTER DEFAULT PRIVILEGES FOR ROLE dbt_prod IN SCHEMA analytics
  GRANT SELECT ON TABLES TO analytics_readonly;

CREATE ROLE dbt_sl_reader WITH LOGIN PASSWORD '<DBT_SL_READER_PASSWORD>';
GRANT analytics_readonly TO dbt_sl_reader;

CREATE ROLE app_runtime WITH LOGIN PASSWORD '<APP_RUNTIME_PASSWORD>';
GRANT analytics_readonly TO app_runtime;
```

If models use sequences, views owned by another role, or additional production schemas, grant only the required access to those objects as well.

Validate the read-only role after dbt creates at least one production model:

```sql
SET ROLE dbt_sl_reader;
SELECT * FROM analytics.<PRODUCTION_MODEL> LIMIT 1;

-- This must fail with "permission denied".
CREATE TABLE analytics.permission_test (id integer);
RESET ROLE;
```

## 4. Get the Neon connection values

In Neon, click **Connect** and select the correct branch and database.

For dbt Cloud:

1. Select the `dbt_prod` or developer role if Neon displays the SQL-created role.
2. Turn **Connection pooling** off.
3. Copy these fields into a password manager entry, not into the repository:

   ```text
   Host: <NEON_DIRECT_HOST_WITHOUT_POOLER>
   Port: 5432
   Database: <NEON_DATABASE>
   User: <DBT_ROLE>
   Password: <DBT_ROLE_PASSWORD>
   ```

For an app that directly reads Neon:

1. Use the `app_runtime` login.
2. Turn **Connection pooling** on.
3. Confirm that the hostname contains `-pooler`.
4. Keep the generated TLS parameters in the URL:

   ```text
   postgresql://app_runtime:<APP_RUNTIME_PASSWORD>@<NEON_ENDPOINT_ID>-pooler.<NEON_REGION>.aws.neon.tech/<NEON_DATABASE>?sslmode=require&channel_binding=require
   ```

If a SQL-created role is not available in Neon's role selector, use the same selected branch's host and database with that role's username and password. URL-encode reserved characters when building a URL.

## 5. Start a dbt Cloud trial and connect Postgres

1. Start a dbt Cloud trial from [getdbt.com/signup](https://www.getdbt.com/signup/), then sign in to the account's Access URL.
2. Create a project when prompted. Use a name such as `<DBT_PROJECT_NAME>`.
3. Connect a Git repository. A managed repository is the simplest trial option; connect GitHub, GitLab, or Azure DevOps if the project already lives there.
4. In **Configure your development environment**, choose **Add new connection**.
5. Select **PostgreSQL**.
6. Enter the Neon direct connection values:

   ```text
   Host name: <NEON_DIRECT_HOST_WITHOUT_POOLER>
   Port: 5432
   Database: <NEON_DATABASE>
   ```

7. Save the account-level connection.

dbt Cloud's Postgres connection form may not expose an SSL field. Add this under **Extended attributes** wherever the development or deployment credential form provides it:

```yaml
sslmode: require
```

If the connection fails with `The endpoint ID is not specified`, use Neon's SNI workaround only after confirming the host is correct. Prefix the database password in dbt Cloud with the endpoint identifier:

```text
endpoint=<NEON_ENDPOINT_ID>;<DBT_ROLE_PASSWORD>
```

The endpoint ID is the first hostname segment, such as `ep-example-123`. This workaround changes the value entered in dbt Cloud only. Do not alter the database password in Neon.

## 6. Create the Development environment

Each dbt project has one Development environment. Individual developers still use separate credentials and schemas inside it.

1. In dbt Cloud, open **Orchestration > Environments**. Some accounts label this area **Deploy > Environments**.
2. Click **Create Environment**.
3. Select **Development**.
4. Name it `Development`.
5. Select the Postgres connection created above.
6. Choose a current dbt release track. Use the same release track for Development and Production.
7. Add `sslmode: require` under **Extended attributes** if it is not already inherited.
8. Save the environment.
9. Open your account menu, then **Account settings > Your profile > Credentials**.
10. Select `<DBT_PROJECT_NAME>` and click **Edit**.
11. Enter the developer-specific values:

    ```text
    Username: dbt_dev_<DEVELOPER>
    Password: <DBT_DEV_PASSWORD>
    Schema: dbt_<DEVELOPER>
    Target name: dev
    Threads: 4
    ```

12. Click **Test connection**, then **Save** only after it succeeds.

The browser IDE uses this personal credential. It should build into `dbt_<DEVELOPER>`, never `analytics`.

## 7. Create the Production deployment environment

1. Return to **Orchestration > Environments**.
2. Click **Create Environment**.
3. Select **Deployment**, then select **Production** as the deployment type.
4. Name it `Production`.
5. Select the production Git branch, usually `main`.
6. Select the same dbt release track used by Development.
7. Select the Neon Postgres connection.
8. In **Deployment credentials** or the assigned **Connection profile**, enter:

   ```text
   Username: dbt_prod
   Password: <DBT_PROD_PASSWORD>
   Schema: analytics
   Target name: prod
   Threads: 4
   ```

9. Add this under **Extended attributes**:

   ```yaml
   sslmode: require
   ```

10. Click **Test connection**.
11. Save the environment and confirm that dbt marks it as the project's single Production environment.

Production jobs use `dbt_prod` and `analytics`. They do not use the credentials entered under **Your profile**.

## 8. Set schema conventions in the dbt project

Use these conventions:

```text
Sources:       <SOURCE_SCHEMA>
Development:   dbt_<DEVELOPER>
Production:    analytics
Semantic cache, if enabled later: dbt_sl_cache
```

dbt's default `generate_schema_name` behavior combines the target schema with a model's custom schema. For example, a custom schema of `marts` becomes `dbt_alex_marts` in development and `analytics_marts` in production. This prevents a developer from overwriting production objects.

Do not add a `generate_schema_name` macro that drops `target.schema`. If the project already overrides this macro, verify that development output still includes the developer's schema prefix.

In the dbt Cloud IDE:

1. Create or initialize the dbt project.
2. Confirm `dbt_project.yml` has the intended project name and model paths.
3. Run:

   ```bash
   dbt debug
   dbt parse
   dbt build
   ```

4. In Neon, verify that development objects appear under `dbt_<DEVELOPER>` and that `analytics` was not modified.
5. Commit the dbt changes to a feature branch and merge them through the team's normal review process.

## 9. Create and run the production job

The Semantic Layer needs a successful run in the designated Production environment so dbt has a production manifest.

1. Open **Orchestration > Jobs**.
2. Click **Create job**, then choose **Deploy job**.
3. Name it `Production build`.
4. Select the `Production` environment.
5. Use the production branch, usually `main`.
6. Add this command:

   ```bash
   dbt build
   ```

7. Enable **Generate docs on run** if the option is present.
8. Save the job.
9. Click **Run now** before adding a schedule.
10. Open the run details and confirm every model and test succeeded.
11. In Neon, confirm that expected models now exist in `analytics`.

A successful IDE `dbt build` proves development works. It does not replace this production job and does not publish the production state used by downstream consumers.

## 10. Define and validate the Semantic Layer

The dbt project must contain valid semantic models and metrics. Use dbt version 1.6 or newer; a current release track is preferred.

In the dbt Cloud IDE, validate local changes before merging:

```bash
dbt parse
dbt sl validate
dbt sl list metrics
dbt sl query --metrics <METRIC_NAME> --group-by metric_time__month
```

`dbt sl validate` checks parsing, semantic rules, and supported warehouse validations. The query command confirms that a metric can produce results with the development credential.

After merging:

1. Run the `Production build` job again.
2. Confirm the run succeeds and includes the semantic definitions.
3. Add a second production job command, `dbt sl validate`, or create a CI job that runs it on pull requests.
4. Treat a Semantic Layer validation failure as a deployment failure.

## 11. Enable the Semantic Layer and map a read-only credential

The Semantic Layer is available on eligible dbt trial, Starter, Enterprise, and Enterprise+ plans. If no Semantic Layer controls appear, confirm the trial includes it and that your user has account-admin permission.

1. Open the project in dbt Cloud.
2. Go to **Account settings > Projects** and select `<DBT_PROJECT_NAME>`.
3. Open **Configure Semantic Layer**. In newer layouts, the same settings can appear inside the Production environment under **Credentials & service tokens**.
4. Select the `Production` deployment environment.
5. Click **Add Semantic Layer credential**.
6. Name it `neon-analytics-readonly`.
7. Enter the restricted warehouse login:

   ```text
   Username: dbt_sl_reader
   Password: <DBT_SL_READER_PASSWORD>
   ```

   Use the Neon direct host and `<NEON_DATABASE>` if the form asks for the full Postgres connection. Set the schema to `analytics` and `sslmode` to `require` if those fields are shown.

8. Click **Test connection** and save.
9. Confirm that the credential is attached to the Production environment.

The Semantic Layer credential is deliberately different from `dbt_prod`. It needs `SELECT`, not `CREATE`, `INSERT`, `UPDATE`, or `DELETE`.

## 12. Create a minimum-permission service token

Use a service token for Vercel. A personal access token belongs to a person and is not suitable for a shared production service.

1. Open the account menu and choose **Account settings**.
2. Open **API tokens > Service tokens**. Some accounts show **Service Tokens** directly in the sidebar.
3. Click **New token**.
4. Name it `vercel-semantic-layer-prod`.
5. Scope it to `<DBT_PROJECT_NAME>`, not all projects.
6. Assign only:
   - **Semantic Layer Only**
   - **Metadata Only**
7. Do not grant **Account Admin**, **Job Admin**, **Developer**, or job-running permissions to a GraphQL-only client.
8. Create the token.
9. Copy the token once into the team's password manager. dbt will not show it again.
10. In **Credentials & service tokens**, map this token to `neon-analytics-readonly` if the UI asks for a credential mapping.

The GraphQL API requires both **Semantic Layer Only** and **Metadata Only**. A broader integration such as dbt MCP may require **Developer**, but that is outside this GraphQL-only setup.

## 13. Locate the dbt IDs and API host

Copy numeric IDs only, not whole URLs.

### `DBT_ACCOUNT_ID`

1. Open **Account settings**.
2. Copy the account ID shown on the page, or inspect the URL:

   ```text
   https://<DBT_ACCESS_URL>/settings/accounts/<DBT_ACCOUNT_ID>/
   ```

### `DBT_PROD_ENV_ID`

1. Open **Orchestration > Environments**.
2. Click `Production`.
3. Copy the final numeric segment from:

   ```text
   https://<DBT_ACCESS_URL>/deploy/<DBT_ACCOUNT_ID>/projects/<DBT_PROJECT_ID>/environments/<DBT_PROD_ENV_ID>
   ```

### GraphQL URL

Use the endpoint for the dbt account's region:

```text
North America: https://semantic-layer.cloud.getdbt.com/api/graphql
EMEA:          https://semantic-layer.emea.dbt.com/api/graphql
APAC:          https://semantic-layer.au.dbt.com/api/graphql
Single tenant: https://semantic-layer.<DBT_ACCESS_URL>/api/graphql
```

For a multi-cell account, use the Semantic Layer URL shown in dbt's connection details. It follows this form:

```text
https://<DBT_ACCOUNT_PREFIX>.semantic-layer.<DBT_REGION>.dbt.com/api/graphql
```

Do not guess the region. Copy the URL shown under the configured Semantic Layer connection details.

## 14. Configure Vercel server-only variables

Open **Vercel > Project > Settings > Environment Variables**. Add the values separately for Preview and Production so a preview cannot accidentally query production unless that is intentional.

```text
DBT_HOST=<DBT_ACCESS_URL>
DBT_ACCOUNT_ID=<NUMERIC_ACCOUNT_ID>
DBT_PROD_ENV_ID=<NUMERIC_PRODUCTION_ENVIRONMENT_ID>
DBT_SEMANTIC_LAYER_URL=<FULL_GRAPHQL_URL>
DBT_TOKEN=<SERVICE_TOKEN_VALUE>
```

Notes:

- Mark `DBT_TOKEN` as sensitive.
- None of these names may start with `NEXT_PUBLIC_`.
- Read them only in server components, route handlers, server actions, or other server-side code.
- `DBT_ACCOUNT_ID` is useful for dbt platform APIs and logging context. The Semantic Layer GraphQL request itself authenticates with `DBT_TOKEN` and `DBT_PROD_ENV_ID`.
- If the app also reads Neon directly, add a separate server-only `DATABASE_URL` containing the pooled `app_runtime` URL. Do not use the dbt writer URL.
- Redeploy after changing Vercel variables. Existing deployments keep the values captured when they were built or deployed.

## 15. Validate the deployed Semantic Layer

First test from a local terminal whose environment already contains the token. Do not paste the token into shell history.

```bash
curl --fail-with-body \
  --request POST \
  --url "$DBT_SEMANTIC_LAYER_URL" \
  --header "Authorization: Bearer $DBT_TOKEN" \
  --header "Content-Type: application/json" \
  --data "{\"query\":\"query { environmentInfo(environmentId: \\\"$DBT_PROD_ENV_ID\\\") { dialect } }\"}"
```

Expected result:

```json
{"data":{"environmentInfo":{"dialect":"postgres"}}}
```

Then validate an actual metric:

1. In the dbt Cloud IDE, run `dbt sl list metrics`.
2. Pick one production metric.
3. Run `dbt sl query --metrics <METRIC_NAME> --group-by metric_time__month`.
4. Send the equivalent GraphQL `createQuery` request from the server-side client.
5. Confirm the query completes and returns rows.
6. Deploy to Vercel and repeat through the application's server endpoint.
7. Check Vercel logs for status and request IDs, but never log the Authorization header, token, generated SQL containing sensitive literals, or returned sensitive rows.

Common failures:

- `401 Unauthorized`: token is wrong, expired, deleted, or sent with the wrong authorization scheme.
- `403 Forbidden`: token lacks **Semantic Layer Only** or **Metadata Only**, is not scoped to the project, is not mapped to the credential, or an account IP restriction blocks Vercel.
- Environment not found: `DBT_PROD_ENV_ID` is not the final numeric ID of the designated Production environment.
- No metrics: the production job has not run since semantic definitions were merged, or the job ran in the wrong environment.
- Warehouse permission error: `dbt_sl_reader` lacks `USAGE` on a schema or `SELECT` on an existing or newly created relation.
- Neon endpoint ID error: use the direct host and apply the documented SNI password prefix workaround.

## Security checklist

- [ ] No real credential appears in source, documentation, screenshots, issue trackers, or commits.
- [ ] dbt development, dbt production, Semantic Layer, and direct app access use separate Postgres logins.
- [ ] dbt jobs use a direct Neon host without `-pooler`.
- [ ] Any direct Vercel database access uses the pooled host with `-pooler` and the read-only `app_runtime` role.
- [ ] The Semantic Layer uses `dbt_sl_reader`, not the Neon owner or `dbt_prod`.
- [ ] The dbt service token is project-scoped and has only **Semantic Layer Only** and **Metadata Only**.
- [ ] Vercel variables are server-only and have no `NEXT_PUBLIC_` prefix.
- [ ] Preview and Production variables are intentionally separated.
- [ ] TLS remains enabled.
- [ ] Production and source schemas contain no data the app or Semantic Layer should not expose.
- [ ] Tokens and database passwords have an owner, rotation date, and revocation procedure.
- [ ] Logs redact tokens, passwords, connection strings, and sensitive query results.
- [ ] Neon IP restrictions, if enabled, include the required dbt Cloud egress addresses. Account-level dbt API IP restrictions also account for Vercel egress behavior.

Rotate a credential by creating the replacement first, updating dbt or Vercel, validating it, and only then deleting the old credential. This avoids an outage and gives a clear rollback path.

## Final handoff checklist

- [ ] Neon project, database, and region chosen.
- [ ] Restricted Postgres roles and schemas created.
- [ ] dbt Cloud trial and project created.
- [ ] Development environment uses personal credentials and `dbt_<DEVELOPER>`.
- [ ] Production environment uses `dbt_prod`, `analytics`, and the production Git branch.
- [ ] Production `dbt build` job completed successfully.
- [ ] Semantic models pass `dbt sl validate`.
- [ ] Semantic Layer is configured with `dbt_sl_reader`.
- [ ] Minimum-permission service token created and mapped.
- [ ] `DBT_ACCOUNT_ID`, `DBT_PROD_ENV_ID`, and the regional GraphQL URL copied.
- [ ] Vercel server-only variables configured and deployment refreshed.
- [ ] GraphQL dialect and metric queries validated.

## References

- [Neon: Manage projects](https://neon.com/docs/manage/projects)
- [Neon: Connection pooling](https://neon.com/docs/connect/connection-pooling)
- [Neon: Manage database access](https://neon.com/docs/manage/database-access)
- [dbt: Connect PostgreSQL](https://docs.getdbt.com/docs/platform/connect-data-platform/connect-postgresql-alloydb)
- [dbt: Environments](https://docs.getdbt.com/docs/dbt-platform-environments)
- [dbt: Deployment environments](https://docs.getdbt.com/docs/deploy/deploy-environments)
- [dbt: Administer the Semantic Layer](https://docs.getdbt.com/docs/use-dbt-semantic-layer/setup-sl)
- [dbt: Semantic Layer GraphQL API](https://docs.getdbt.com/docs/dbt-apis/sl-graphql)
- [dbt: Service account tokens](https://docs.getdbt.com/docs/dbt-apis/service-tokens)
- [dbt: Find account and environment IDs](https://docs.getdbt.com/docs/dbt-ai/mcp-find-ids)
- [dbt: Semantic Layer validations](https://docs.getdbt.com/docs/build/validation)
