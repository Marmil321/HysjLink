<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="client/src/assets/logoDark.svg">
    <img src="client/src/assets/logo.svg" alt="HysjLink" width="300">
  </picture>
</h1>

Generate links to send encrypted secrets or API keys.

Instead of pasting an API key or password into a chat, you create a link that can only be opened a limited number of times, expires after a set time, and can be locked to one IP address. No user accounts are needed.

HysjLink is a self-hosted web app, not a SaaS: you run it on your own server, so secrets never leave your infrastructure.

## Features

- Text secrets up to 10 KB
- View limit from 1 to 10 views, after which the secret is deleted
- Expiry from 1 minute up to 7 days
- Optional IP lock (IPv4 or IPv6)
- AES-256-GCM encryption at rest, with cryptographically random UUIDs as IDs
- Rate limiting: 30 requests per 15 minutes per IP
- Cleanup job that deletes expired secrets every minute

## Tech stack

| Part     | Technology                                         |
| -------- | -------------------------------------------------- |
| Frontend | React, TypeScript, Vite, CSS Modules, React Router |
| Backend  | Node.js, Express, TypeScript                       |
| Database | PostgreSQL, migrations with dbmate                 |
| Quality  | ESLint, Prettier, Vitest                           |

## Getting started

Requires Node.js 22 and a running PostgreSQL server.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in the values:

   ```bash
   cp .env.example .env
   ```

   | Variable             | Description                                                                          |
   | -------------------- | ------------------------------------------------------------------------------------ |
   | `DATABASE_URL`       | PostgreSQL connection string                                                         |
   | `ENCRYPTION_KEY`     | 64 hex characters (32 bytes), e.g. from `openssl rand -hex 32`                       |
   | `PORT`               | Port for the API (default `3000`)                                                    |
   | `TRUSTED_PROXY_HOPS` | Reverse proxies in front of the API whose `X-Forwarded-For` is trusted (default `0`) |

3. Create the database and run the migrations:

   ```bash
   npm run db:create && npm run db:migrate
   ```

4. Build and start the API:

   ```bash
   npm run build:backend && npm run start:backend
   ```

5. In another terminal, start the frontend (it proxies `/api` to the API):

   ```bash
   npm run dev:client
   ```

## Self-hosting

Follow steps 1 and 2 above, then build and start the whole app:

```bash
npm run build && npm start
```

`build` builds the API and the frontend. `start` creates the database if needed, runs the migrations and starts the server. The API also serves the frontend, so the whole app is available at `http://localhost:3000` (or the `PORT` you set). In production, put it behind a reverse proxy with HTTPS.

## Scripts

| Script                                            | Description                       |
| ------------------------------------------------- | --------------------------------- |
| `npm run build` / `npm start`                     | Build and start the whole app     |
| `npm run build:backend` / `npm run start:backend` | Build and start the API           |
| `npm run dev:client`                              | Start the Vite dev server         |
| `npm run build:client`                            | Type-check and build the frontend |
| `npm test`                                        | Run unit and integration tests    |
| `npm run lint` / `npm run lint:fix`               | Lint the code                     |
| `npm run format` / `npm run format:check`         | Format with Prettier              |
| `npm run db:migrate` / `npm run db:rollback`      | Apply or roll back migrations     |
| `npm run db:status`                               | Show migration status             |

## API

### `POST /api/secrets`

Creates a secret.

```json
{ "content": "sk-123", "maxViews": 1, "expiresInMinutes": 60, "allowedIp": null }
```

Returns `201` with `{ "id", "maxViews", "expiresAt" }`, or `400` with `{ "errors": { field: message } }`.

### `POST /api/secrets/:id/views`

Opens a secret and uses up one view. The response is sent with `Cache-Control: no-store`.

| Status | Meaning                                              |
| ------ | ---------------------------------------------------- |
| `200`  | `{ "content", "remainingViews" }`                    |
| `403`  | The secret is locked to another IP address           |
| `404`  | The secret does not exist, has expired or is used up |
| `429`  | Too many requests                                    |

## Project structure

```text
client/   React frontend (components, features, pages, hooks, utils)
server/   Express API (routes → controllers → services → repositories)
  db/migrations/   SQL migrations
shared/   DTOs and validation shared by client and server
```

## Security and privacy

- Secret contents are never logged.
- IP addresses are treated as personal data under GDPR: they are only stored when an IP lock is chosen, and are deleted together with the secret when it expires or is used up.
- Runs locally. In production it assumes HTTPS through a reverse proxy.
