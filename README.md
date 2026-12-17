# portal-curation

The Curation Portal: the CCGCM curation team's app, served at <https://portal.ccgcm.dev/curation/>
(prod: `portal.ccgcm.org/curation/`). It shows the warehouse LIMS tables the team curates:

| Page           | Path (under `/curation/`) | What it shows                                                                                                 |
| -------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Overview       | `/`                       | Row counts per table, libraries loaded in the last 7 and 30 days, the most recent loads, a link to each table |
| Curation LIMS  | `/curation-lims`          | `curation_lims` with search, filters, sorting, paging, density and column chooser; all state in the URL       |
| LIMS tables    | `/lims/:tableId`          | The other LIMS tables (`lims`, `accreditation_lims`, the research-group tables, `external_lims`) behind tabs  |
| Library detail | `/libraries/:libraryId`   | A library's key facts and its rows in every table that has it                                                 |

**Everything it shows today is mock data** (see [Mock data](#mock-data)).

It is one of several portal apps on the same origin: the portal hub is at `/` (umccr/portal-hub),
and the sidebar's "Portal home" link goes there with a full page load. Sign-in is shared, as every
portal app uses the same Cognito app client.

React 19, Vite, TypeScript, Tailwind 4, React Router, TanStack Query, Amplify (Cognito). The layout,
UI components, tables and tooling are taken from OrcaBus
[orca-ui-v2](https://github.com/OrcaBus/orca-ui-v2), trimmed to what these pages need.

## Setup

### Requirements

- Node 24 (`.nvmrc`)
- pnpm through corepack: `corepack enable pnpm` (the version is pinned in `package.json`'s
  `packageManager`)
- AWS CLI and `jq`, for `make start`
- [pre-commit](https://pre-commit.com/), for the git hooks `make install` sets up

### Install and run

```sh
make install   # pnpm install + pre-commit hooks
make start     # http://localhost:3000/curation/
```

`make start` sources `start.sh`, which reads the dev portal's Cognito settings from SSM
(`/portal/dev/cognito/*` with `aws ssm get-parameters-by-path`), exports them as `VITE_*`
variables and starts Vite on port 3000. The values are never written to a file. It uses your
`AWS_PROFILE`; the parameters are in the frontend account (062700129539, ap-southeast-2), so for
example:

```sh
aws sso login --profile umccr-frontend-prod-admin
export AWS_PROFILE=umccr-frontend-prod-admin
make start
```

Sign-in redirects back to `http://localhost:3000/curation/`, so keep the dev server on port 3000
(`make start PORT=3001` works, but sign-in on any other port is rejected with `redirect_mismatch`).

### Base path

The app is built for, and served from, `/curation/` (Vite `base`). The router reads it back from
`import.meta.env.BASE_URL`, so in-app links and routes are written without the prefix (`/`,
`/curation-lims`); only plain `<a>` links leaving the app (such as "Portal home", `href="/"`) are
absolute on the origin. Files in `public/` are served under `/curation/` too; reference them through
`import.meta.env.BASE_URL` in code.

Because the portal apps share one origin, they also share `localStorage`: this app's keys are
prefixed `ccgcm:curation:` (`src/utils/storage-keys.ts`).

### Checks

```sh
pnpm lint
pnpm format:check
pnpm type-check
pnpm test
pnpm build      # outputs build/
make check      # lint, format, type-check, audit, pre-commit hooks
```

## Runtime config (`env.js`)

`index.html` loads `/curation/env.js` before the app. Deployed, the portal's env config Lambda
writes it as `window.config = {...}`, per environment, so one build is promoted from dev to prod
unchanged. `public/env.js` is a local placeholder (`window.config = {};`) and is never uploaded.

`src/utils/env.ts` merges `window.config` over the build-time `VITE_*` values **per key**, so
locally the variables from `start.sh` apply, and a partial `env.js` cannot revert other keys.

| Key                           | Meaning                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `VITE_REGION`                 | AWS region of the user pool                                                                                   |
| `VITE_COG_USER_POOL_ID`       | Cognito user pool                                                                                             |
| `VITE_COG_APP_CLIENT_ID`      | The public app client shared by every portal app                                                              |
| `VITE_OAUTH_DOMAIN`           | Cognito domain **prefix**, e.g. `ccgcm-auth-dev` (the app adds `.auth.<region>.amazoncognito.com`)            |
| `VITE_COG_IDENTITY_PROVIDERS` | Providers to offer: a JSON array in `env.js` (`["AAFTest"]`), a comma-separated string locally; may be absent |

Other keys the Lambda writes (OrcaBus API URLs, `VITE_OAUTH_REDIRECT_IN`/`_OUT`) are ignored.
Without the first four, the sign-in page cannot sign in and the console says which keys are
missing.

## Sign-in

The sign-in page shows one button per provider in `VITE_COG_IDENTITY_PROVIDERS`, each going
straight to that provider:

| Provider  | Button                    |
| --------- | ------------------------- |
| `AAFTest` | "Sign in with AAF (test)" |
| `AAF`     | "Sign in with AAF"        |
| `Google`  | "Sign in with Google"     |
| other     | "Sign in with `<name>`"   |

With none configured it shows one "Sign in" button that opens Cognito's own chooser. `Google` (or
another provider), once added to the pool and the client, needs no code change
(`src/features/auth/utils/identity-providers.ts`).

The OAuth redirect (sign-in and sign-out) is `window.location.origin` plus the base path, e.g.
`https://portal.ccgcm.dev/curation/`, with the trailing slash: Cognito matches redirect URLs
exactly, so that form must be among the app client's callback and sign-out URLs. See
`src/features/auth/utils/redirect-url.ts`.

## Mock data

**The LIMS rows are synthetic.** About 490 libraries are generated in the browser from a fixed seed
(`src/features/lims/data/mock/`), with obviously fake identifiers (`L99…`, `SBJ9…`, `MOCK-…`, runs
`YYMMDD_MOCK01_…`) and invented projects and owners (`MockCohortA`, `DemoGroup`, …). The header
shows a "Mock data" badge. No real LIMS or warehouse data is read, copied or queried. The column
names and table descriptions follow orcavault's dbt models (`models/mart/<mart>/*_lims.sql` and
their `_schema.yml`). The dates move with today's date, so the overview always has recent loads.

All data access goes through `src/features/lims/api/`, read by the TanStack Query hooks in
`src/features/lims/hooks/useLims.ts`:

| Function                        | Returns                                                       |
| ------------------------------- | ------------------------------------------------------------- |
| `listLimsRows(tableId, params)` | `{ results, pagination: { count, page, rowsPerPage } }`       |
| `getLibrary(libraryId)`         | The library's latest row, its runs and its rows per table     |
| `getLimsSummary()`              | Per-table counts, libraries loaded in 7/30 days, recent loads |

`params` is `{ page, rowsPerPage, search, filters, ordering }`, OrcaBus-style (`ordering` is
`field` or `-field`; date ranges are `column[gte]`/`column[lte]`). Today these filter, sort and page
the mock rows in memory after a short delay. Connecting the warehouse API means replacing these
functions; the pages only depend on their types. There is deliberately no MSW or service worker:
one registered here would intercept requests from every portal app on the origin.

## Adding a LIMS table

Every page is driven by the registry in `src/features/lims/data/tables.ts`:

1. Add the table's id to `LIMS_TABLE_IDS` and an entry to `LIMS_TABLES`: `label`, `mart` (the dbt
   mart folder; extend `LimsMart` if it is new), `description` (from the model's `_schema.yml`) and
   `columns` (usually `LIMS_COLUMNS`, the 19 columns every LIMS model selects).
2. Give it rows. For the mock, add it to the `tables` record in
   `src/features/lims/data/mock/generate.ts`; type-check fails until you do. Against a real API,
   `listLimsRows` must serve it.
3. Update the expected id list in `src/features/lims/data/__tests__/tables.test.ts`.

The overview tile, its tab at `/lims/<id>`, its section on library detail and the "Open table"
links then follow from the registry.

## Deployment

Deployment is owned by [umccr/frontend-unimelb](https://github.com/umccr/frontend-unimelb), not by
this repository. A push to `main` runs its `PortalCurationApp` CodePipeline, which runs
`corepack install`, `pnpm install --frozen-lockfile` and `pnpm build`, then syncs the contents of
`build/` to the portal site's `curation/` prefix (leaving out `env.js` and source maps) and has the
env config Lambda write `/curation/env.js`. There is deliberately no deploy target here.

## Licence

MIT, see [LICENSE](LICENSE).
