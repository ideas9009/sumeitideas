# Overture Skyspace server

S0 is the portable Node.js and Hono foundation for Skyspace. It exposes `GET /health` and checks the Postgres connection. Database migrations run before the listener starts. The service keeps application state in Postgres.

## Development

1. Install Node.js 24 and start a local PostgreSQL database. The database user needs permission to create the `skyspace` schema in that database.
2. Run `npm install --ignore-scripts` in this folder. Copy `.env.example` to `.env` and set `DATABASE_URL` to the local connection string.
3. Run `npm run dev` and visit `http://localhost:3001/health`. The example expects the browser app on `http://localhost:5173`.
4. Run `npm test` for the pure configuration, request and rate-limit tests.

`DEV=true` limits application origins to loopback and binds the server to the loopback interface. Keep the local API and app on the same hostname, each with its own port.

See [SETUP.md](./SETUP.md) for the production deployment. See [CHANGES.md](./CHANGES.md) for this stage.

