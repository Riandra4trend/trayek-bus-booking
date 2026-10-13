# Trayek Bus Booking

Leg-aware seat booking for Indonesian intercity bus and shuttle ("travel") operators. Every sales channel draws on one seat inventory per trip, a seat is sold per leg so it can be resold after a passenger alights, holds expire on their own, payments arrive as signed webhooks, the crew boards passengers by scanning a signed e-ticket, and on peak days a token-bucket waiting room meters riders into busy routes. It runs on Cloudflare's developer platform (Workers, Durable Objects, D1) and is a prototype that runs locally only. The design is in `docs/architecture.md`, the visual language in `docs/design-system.md`, and what is and is not validated in `docs/status.md`.

| Path | What | Stack |
| --- | --- | --- |
| `packages/contracts/` | Domain keys, wire types, input schemas and seat layouts shared by the API and the web app | TypeScript, zod |
| `api/` | Worker: Hono API, the `TripInventory` Durable Object (one per trip), the `WaitingRoom` Durable Object (one per route and service date), D1 repositories, payments, tickets, operator views, demo seed | TypeScript, Hono, Durable Objects (SQLite), D1, Web Crypto |
| `api/migrations/` | D1 migrations, forward only | SQL |
| `web/` | Passenger booking flow (mobile first) and operator console, served as Workers static assets | React 19, Vite, React Router, TanStack Query, Tailwind CSS v4 |
| `e2e/` | Playwright booking run against `wrangler dev`, which also captures `docs/screenshots/` | Playwright |
| `scripts/` | Seed, local state reset and the dash check | Node.js |

## Read this before you write

| Before | Read |
| --- | --- |
| Any `.ts` or `.tsx`, including a one-line change | The TypeScript rules below, then the closest existing module of the same kind |
| Seat inventory, holds, blocks, confirmation or the alarm | `api/src/inventory/` end to end and `docs/architecture.md`, section "Seat inventory". The check and the write must stay in one synchronous step |
| The waiting room or admission passes | `api/src/admission/` and `docs/architecture.md`, section "Waiting room". Admission is lazy (no timers) and strictly first in, first out |
| Payments or webhooks | `api/src/payments/state-machine.ts` first: the precedence order is the contract, and the SQL guard is derived from it |
| An endpoint, an error code or a wire type | `docs/api.md`, `packages/contracts/src/` and `api/src/platform/errors.ts` |
| User-facing copy | `web/src/messages/<feature>/message.ts` (Bahasa Indonesia) and `api/src/messages/` (API copy in English) |
| Colours, type, spacing or a seat state | `docs/design-system.md` and `web/src/styles/tokens.css` |
| Running or testing anything | `README.md` |

## Commands

Every command has an npm script at the root, and `Makefile` targets call the same scripts for machines with `make`. Nothing shells into a package directory: workspace scripts run with `npm run <script> -w <workspace>`.

- `npm run setup` installs dependencies and writes local secrets to `api/.dev.vars`
- `npm run db:migrate` applies D1 migrations to the local database; `npm run db:reset` wipes local D1 and Durable Object state first
- `npm run preview` builds the web app and serves API and web from `wrangler dev` on port 8787; `npm run seed` loads the synthetic network
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run ci` for all of them
- `npm run test:e2e` runs the Playwright booking run; `npm run screenshots` recaptures `docs/screenshots/`

## TypeScript rules

- Components are `const X: FC<TProps> = (props): ReactElement =>`, props read as `props.x`, never destructured in the parameter list
- Arrow functions only. The one exception is the two Durable Object classes, `TripInventory` and `WaitingRoom`: Workers RPC exposes only prototype methods, so their public methods (and `alarm()`) are class methods that delegate straight to pure functions in `inventory-engine.ts`, `seat-block.ts` and `room-engine.ts`
- No plain strings: user copy lives in a `messages` module, domain keys in `as const` objects with derived union types (`packages/contracts/src/keys.ts`), log event names in `api/src/shared/log-events.ts`
- `T` prefix for types, `I` only for declaration merging, `E` for error classes (`EAppError`, `EApiError`)
- ts-pattern for anything with more than one meaningful branch, ts-belt (`A`, `D`, `G`) instead of native array and object helpers, in application code and in the Vitest suites. The Playwright files under `e2e/` are the exception: they run in Node's own ESM loader, which cannot load ts-belt's ESM build (it relies on directory imports), so they use native array methods
- Explicit return types, files under 200 lines, logic in hooks or modules and never inside JSX
- Biome is the linter and formatter; `npm run lint` must pass

## Errors and logging

- Expected failures throw `appError(code)` from `api/src/platform/errors.ts`. The code maps to one HTTP status and one message, and `handleError` turns it into `{"error": {"code", "message", "details", "request_id"}}` in one place
- Validation failures are 422 `validation_error` with one `{loc, msg}` per issue
- The web app turns every failure into `EApiError` and shows copy from `web/src/messages/errors/message.ts` by code, plus the request id as a reference; it never shows a raw server message
- Logs are one JSON object per line with `ts`, `level`, `service`, `version`, `env`, `msg` and `request_id`, written only through `api/src/platform/logger.ts` or `web/src/lib/logger.ts`. Values go in fields, never in the message. Secrets, tokens, names, phone numbers and e-mail addresses are redacted by key and by pattern, which is a safety net, not a licence to log them

## Version

The root `package.json` holds the product version. The API serves it at `GET /health` (and `/api/health`), every API log line carries it, and the web footer shows it. Bump it in the same commit as the change: patch for a fix, minor for a feature, major for a breaking change.

## Data and honesty

- Every person, phone number, e-mail address, booking code and vehicle code is synthetic. Phone numbers use the `+62 812-0000-xxxx` block and e-mail addresses use `example.com`. Cities and bus terminals are real places; the operator "PO Armada Demo" is fictional
- The payment provider is a mock with HMAC-signed webhooks. Bank names in the UI are "Bank Demo"; no real bank, wallet or operator is presented as a partner or customer
- Report only what the code does and the tests prove. `docs/status.md` lists what is not validated

## No em dashes

The em dash (U+2014) and the en dash (U+2013) are not used anywhere in this repository: code, comments, docs, UI copy, test names, fixtures, commit messages. Rewrite with a comma, a colon, a semicolon, parentheses or a new sentence. `npm run lint` runs `scripts/check-dashes.mjs`, which fails on either character.

## List items do not end with a full stop

A bullet or numbered item carries no closing full stop, even when it is a full sentence. Paragraphs, table cells and headings are unaffected.

## Commits and pull requests

Branch off `main`, keep branches short-lived and squash-merge once CI is green. Commits and pull requests carry no AI attribution, and they are authored by the account that owns the work.

## Where these rules live

This file is the single source of truth for agent instructions and is vendor-neutral. `CLAUDE.md` only imports it. Edit this file, never the stub.
