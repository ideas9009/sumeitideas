# Skyspace S0 deployment

## Test deployment

In Render, use the Overture project and create a PostgreSQL database named `skyspace-test-db`. Pick the Free instance for this disposable test. Keep the database and web service in the same workspace and region. Copy the **Internal Database URL** directly from the database's **Connect** panel to the service's `DATABASE_URL` environment field, or select it using Render's database reference. Keep the URL out of GitHub, chat, screenshots and logs.

Create the Web Service `skyspace-test-api` with these settings:

| Field | Value |
|---|---|
| Source | `ideas9009/sumeitideas` |
| Branch | `skyspace-test` |
| Root directory | `apps/overture/server` |
| Runtime | Node |
| Region | Same region as the database |
| Instance type | Free |
| Build command | `npm install --omit=dev --ignore-scripts` |
| Start command | `npm start` |
| Health check path | `/health` |
| Auto-deploy | Off for this staged deployment |

Set these environment variables in the Render **Environment** panel:

| Variable | Production value |
|---|---|
| `DEV` | `false` |
| `APP_ORIGIN` | `https://skyspace.sumeitideas.com` |
| `API_ORIGIN` | `https://api.sumeitideas.com` |
| `DATABASE_URL` | The private connection URL for `skyspace-test-db` |
| `PORT` | Provided by Render |

The service logs request IDs, methods, status codes and durations. It does not log paths, document bodies, request headers, or database error details. The limiter uses the TCP peer address rather than accepting an address supplied by a client. Deployments behind a shared proxy may share this rate limit.

After the first deploy, check `/health` on the Render service URL. Then add `api.sumeitideas.com` in the web service's **Settings → Custom Domains**. In Cloudflare, open **sumeitideas.com → DNS → Records → Add record**. Use type **CNAME**, name **api**, target **the hostname shown by Render**, proxy status **DNS only**, and TTL **Auto**. Return to Render to verify the domain and wait for its TLS certificate. Then check `https://api.sumeitideas.com/health`. Leave the frontend hostname for S2.

## OAuth callback reservations for S1

| Provider | Production | Local development |
|---|---|---|
| Google | `https://api.sumeitideas.com/auth/google/callback` | `http://localhost:3001/auth/google/callback` |
| Microsoft | `https://api.sumeitideas.com/auth/microsoft/callback` | `http://localhost:3001/auth/microsoft/callback` |

OAuth routes, sessions and secrets are added in S1. Wait for that stage's registration and environment steps.

## Durability and cold starts

Render's [Free instance documentation](https://render.com/docs/free) says Free web services spin down after 15 idle minutes and take about a minute to wake. Free Postgres expires after 30 days and provides no backups. This setup is for throwaway testing. Before storing real files, use paid Render Postgres or another managed PostgreSQL plan with backups and a tested restore process. The service uses a generic connection URL and migrations so it can move between providers. For an external Postgres connection, follow the provider's verified TLS connection instructions.

