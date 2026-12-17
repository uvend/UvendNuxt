# UvendNuxt

Nuxt 3 admin / customer UI for UVend prepaid utilities.

## Branching & releases

Integration branch is **`dev`**. Production is **`main`**. No direct pushes to either — everything goes through a PR.

```text
feature/MYV-NNN-…  →  PR into dev   →  image :dev           (DEV)
dev                →  PR into main  →  image :latest / :main (production)
hotfix/MYV-NNN-…   →  PR into main  →  then merge main → dev
```

Full guide (staying current with `dev`, hotfixes, environment table, Docker tags): **[docs/branching.md](docs/branching.md)**.

**Confirm with Jared** which tag production pulls (`:latest` vs `:main`) and the DEV/production URLs before changing live compose.

## Setup

```bash
pnpm install
cp .env.example .env   # if present; fill DEV values out of band
pnpm dev
```

See [docs/dev-setup.md](docs/dev-setup.md) when that runbook is on your branch.

## Scripts

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Dev server |
| `pnpm run dev:host` | Dev server bound for LAN access |
| `pnpm build` | Production build |
| `pnpm preview` | Preview production build |
| `pnpm test` | Unit tests (Node test runner) |

## Wallet admin proxy

Admin wallet screens call `/api/wallet-admin/*` on the Nuxt server. That route checks Vend `ValidateUser` for `userType === 'Administration'`, then forwards to the wallet API with server-side `X-Wallet-Admin-Key`.

Set these on the Nuxt server (see `docker-compose.example.yml`):

| Variable | Purpose |
|----------|---------|
| `WALLET_ADMIN_KEY` | Shared secret with wallet API. Required; without it every admin wallet call returns 401. |
| `WALLET_API_URL` | Wallet API base URL |
| `VEND_URL` | Vend API base URL for `ValidateUser` |

Deploy this Nuxt change (with `WALLET_ADMIN_KEY` set) before wallet API auth on `/admin`, or the admin wallet screens will get 401/403.

## Docker

CI builds and pushes images via [`.github/workflows/dockerhub-push.yml`](.github/workflows/dockerhub-push.yml) on pushes to `dev` / `main` and on `v*.*.*` tags (see table above).

Local example (published image + `env_file`):

```bash
# use a local copy of docker-compose.example.yml + your .env
docker compose up -d
```
