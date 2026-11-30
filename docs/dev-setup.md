# Local development setup (UvendNuxt)

Run the Nuxt admin UI with `.env` pointed at **DEV** AdminSystem + statement-api (same backend data the DEV Vendease API will use). Do not point local `.env` at production.

## Prerequisites

- Node.js 20+ (or current LTS)
- [pnpm](https://pnpm.io/) (repo uses `pnpm`; `npm`/`yarn` also work for install if needed)
- DEV credentials and runtime URLs from Jared (out of band — not in git)

## One-time setup

```bash
git clone https://github.com/uvend/UvendNuxt.git
cd UvendNuxt
pnpm install
cp .env.example .env
```

Edit `.env` with the DEV values. Keys needed for smoke once auth works:

| Key | Purpose |
|-----|---------|
| `API_URL` | AdminSystem API base (`…/api`) |
| `VEND_URL` | Vend / identity / meter API base |
| `STATEMENT_API` | Statement / meter-activity API |
| `STATEMENT_SUMMARISED_PATH` | Usually `/statement/GetDBMeterActivitySummarised` |
| `CUSTOMER_API` | Customer list / directory |
| `ADMIN_AUTH` | Base64 basic-auth for AdminSystem (secret) |
| `CURRENCY_CODE` | Display currency symbol (e.g. `R`) |

Optional: `WALLET_API_URL`, `JSREPORT_URL`, `MPESA_URL`, branding (`APP_*`), `AEON_CHECK`, `METER_ACTIVITY_LOOKBACK_DAYS`.

**Never commit `.env`.** Only `.env.example` (placeholders) is tracked. `.gitignore` already ignores `.env` / `.env.*` and allows `.env.example`.

## Start the app

```bash
pnpm dev
```

Open the URL Nuxt prints (typically `http://localhost:3000`).  
`PORT` / `HOST` in `.env` apply when running via Docker / process env; for plain `nuxt dev`, Nuxt’s own port may still be 3000 unless you pass flags.

```bash
# listen on all interfaces if needed
pnpm run dev:host
```

### Docker image (optional)

[`docker-compose.example.yml`](../docker-compose.example.yml) runs a published image with `env_file: .env`. Copy it to a local compose file if you need it — do not commit a compose file that embeds credentials.

## Auth status (read before testing login)

Dual session (MYV-103) + portal me client (MYV-104):

1. **Vend** `ValidateUser` → Basic credentials in `localStorage.token` (statement-api + meter info/block/tamper on `VEND_URL`).
2. **Customer only:** vendease `POST {VENDEASE_URL}/identity/auth/login` with `actor: "customer"` → JWT in `localStorage.vendeaseToken`.
3. Failed vendease login **does not** clear the vend Basic credential.
4. Portal vendease reads use `portalMeFetch` → `/customers/me/**` with Bearer only. Admins who open a customer also send `X-Act-As-Customer` (public id). Leaving the portal clears that header.
5. History screens stay on **statement-api** until cutover; meter info/block/tamper never use `portalMeFetch`.

Set `VENDEASE_URL` in `.env` for customer portal login. Admin login uses ValidateUser only.

## `APP_ENV` / pages tree

Leave **`APP_ENV` empty** for local admin + customer (`pages/`, including nested `my/…` and admin wallet screens under the default tree).

`APP_ENV=wallet` switches Nuxt’s pages root to `pages/wallet/` only. That wallet-only app tree is **not** part of this DEV runbook — do not set it unless you are intentionally working on wallet-only packaging. Changing `APP_ENV` requires restarting `pnpm dev`.

## Smoke checklist (against DEV) — after auth works

Once login is fixed via the api-services auth work:

1. **Login** — `/login` with a DEV admin user.
2. **Admin landing** — `/` (customer selection) then `/admin/account` (or Payments).
3. **Customer home** — pick a customer: `/my/<customer_id>/dashboard`.
4. **Statement / activity** — `/my/<customer_id>/statement` or `/my/<customer_id>/transactions`.

If customer list or statements error after a successful login, check `CUSTOMER_API`, `STATEMENT_API`, and `ADMIN_AUTH` (and network access to DEV). Do **not** treat login failures on this branch as a `VEND_URL` typo — see [Auth status](#auth-status-read-before-testing-login).

## Runtime config (how env reaches the browser)

Identifiers such as `API_URL` / `STATEMENT_API` in source are rewritten to `globalThis.__NUXT_RUNTIME__.<KEY>`. Values come from process env at server start via `server/plugins/runtime-config.ts` (see `RUNTIME_KEYS` in `nuxt.config.ts`). You do not need `NUXT_PUBLIC_*` renames.

## Do not

- Commit real hosts, passwords, or `ADMIN_AUTH` into git.
- Send vendease JWT to `VEND_URL`, or vend Basic to vendease.
- Re-enable customer-history `GetMeterReport` calls (statement-api remains the source until cutover).
