# S0 changes

- Added a Node/Hono HTTP service with exact-origin credentialed CORS, mutating request and WebSocket upgrade Origin checks, a bounded request-size and rate-limit policy, and security headers.
- Added a portable Postgres storage adapter and versioned migrations. Logs omit URLs, request headers and bodies.
- Added the development and deploy guides and a pure `node:test` suite.
- This stage provides the API foundation and health check. Login, user data and device sync follow in later stages.

Manual checks after deployment: verify `/health`, a valid CORS preflight, rejection of a different Origin on a write, and HTTPS for the custom API domain.

