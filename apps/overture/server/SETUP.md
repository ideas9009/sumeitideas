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

## Register providers for S1

| Provider | Production | Local development |
|---|---|---|
| Google | `https://api.sumeitideas.com/auth/google/callback` | `http://localhost:3001/auth/google/callback` |
| Microsoft | `https://api.sumeitideas.com/auth/microsoft/callback` | `http://localhost:3001/auth/microsoft/callback` |

### Google Cloud

1. In Google Cloud Console, select the dedicated test project. Open **Google Auth Platform → Branding**. Set the app name to **Overture**, choose an account you control for **User support email** and enter the operator's address under **Developer contact information**. The owner supplies and approves those addresses.
2. Under **Audience**, select **External** and keep the project in **Testing** for this preview. If Google restricts access during consent, add the intended disposable Google account under **Test users**. The owner controls the testing audience and approves publication separately.
3. Open **Clients → Create client → Web application**. Name it **Skyspace Test**, add both Google callback URLs above under **Authorized redirect URIs**, and leave JavaScript origins blank. The owner creates the credential and keeps the downloaded JSON private.
4. On the hosted service, set `GOOGLE_CLIENT_ID` from `client_id` and `GOOGLE_CLIENT_SECRET` from `client_secret`. Before broader publication, enter the deployed application home, reviewed privacy and terms URLs, and the authorized domain `sumeitideas.com` as required by Google.

### Microsoft Entra

1. Open **App registrations → New registration**. Enter **Skyspace Test** and choose **Any Entra ID Tenant + Personal Microsoft accounts**. Choose **Web**, enter the production Microsoft callback above, and review the Microsoft Platform Policies. The owner clicks **Register**.
2. Open **Authentication → Add Redirect URI → Web** and add the localhost Microsoft URI in the table. Leave implicit grant disabled. Sign-in requests only `openid email profile` and do not use Microsoft Graph.
3. Copy **Application (client) ID** from **Overview** to `MICROSOFT_CLIENT_ID`. Under **Certificates & secrets → Client secrets → New client secret**, the owner adds **Skyspace test API** with **90 days (3 months)** for this preview. Copy the secret **Value** directly into `MICROSOFT_CLIENT_SECRET`. Tenant administrators may restrict organizational account consent.

### Configure the build

Enter server values only in **skyspace-test-api → Environment** or in a private server `.env` for development. The web app uses the public `VITE_SKYSPACE_API_ORIGIN` value at build time. Keep server secrets out of frontend variables, source, GitHub issues and chat. For localhost use the same hostname on `APP_ORIGIN` and `API_ORIGIN` and set `DEV=true`. The local HTTP example uses dedicated development cookie names. The hosted API uses the Secure, HttpOnly, host-only `__Host-skyspace_session` cookie with `SameSite=Lax`.

After deploying S1, verify `/health` and confirm `/auth/providers` lists both provider names. Run a browser sign-in test from the configured app origin. Have legal counsel review the draft policies, placeholders, retention and operator details before public use.

## Durability and cold starts

Render's [Free instance documentation](https://render.com/docs/free) says Free web services spin down after 15 idle minutes and take about a minute to wake. Free Postgres expires after 30 days and provides no backups. This setup is for throwaway testing. Before storing real files, use paid Render Postgres or another managed PostgreSQL plan with backups and a tested restore process. The service uses a generic connection URL and migrations so it can move between providers. For an external Postgres connection, follow the provider's verified TLS connection instructions.

