# Overture Skyspace server

This is Skyspace's portable Node.js, Hono and PostgreSQL API. It provides a database health check and Google/Microsoft OpenID Connect sign-in. Database migrations run before the listener starts.

## Development

1. Install Node.js 24 and start a local PostgreSQL database. The database user needs permission to create the `skyspace` schema in that database.
2. Run `npm install --ignore-scripts` in this folder. Copy `.env.example` to `.env` and set `DATABASE_URL` to the local connection string.
3. Run `npm run dev` and visit `http://localhost:3001/health`. The example expects the browser app on `http://localhost:5173`.
4. Run `npm test` for the pure configuration, request, rate-limit and identity validation tests.

`DEV=true` limits application origins to loopback and binds the server to the loopback interface. Keep the local API and app on the same hostname, each with its own port.

See [SETUP.md](./SETUP.md) for the production deployment. See [CHANGES.md](./CHANGES.md) for this stage.

## Account API

| Method and route | Purpose |
|---|---|
| GET `/health` | Database health |
| GET `/auth/providers` | Enabled provider names |
| GET `/auth/:provider/start` | Start authorization code flow |
| GET `/auth/:provider/callback` | Finish the browser-bound one-time OAuth flow |
| POST `/auth/:provider/link` | Start a link flow bound to the current server session |
| POST `/auth/logout` | Revoke the current session |
| GET `/me` | Account profile and session-bound CSRF token |
| DELETE `/me/identities/:provider` | Unlink the specified subject, retaining at least one sign-in |
| GET `/me/export` | Account-data JSON attachment |
| DELETE `/me` | Delete the cloud account with JSON confirmation `{"confirmation":"DELETE"}` |

Account mutations require the exact application origin and `X-CSRF-Token` from `/me`. Provider callbacks bind state, PKCE, nonce and a browser cookie. Sessions use a random opaque cookie and the API stores its hash. Accounts use provider plus subject, scoped to issuer for Microsoft, and linking requires the original signed-in session. Provider access, refresh and ID tokens are never persisted. S1 has no cloud file storage, so the export's file list is empty.

