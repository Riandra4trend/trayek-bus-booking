# Trayek Bus Booking

Trayek (Indonesian for a bus route) is a prototype booking system for intercity bus and shuttle ("travel") operators in Indonesia. It sells every seat leg by leg from one inventory per trip, holds seats while the rider pays, confirms them from signed payment webhooks, issues signed e-tickets, lets the crew board passengers stop by stop, and on peak days meters riders into busy routes through a waiting room.

![Seat map for a later leg of the trip](docs/screenshots/01-seat-map-leg-aware.png)

## The problem

Many operators still sell seats by phone, WhatsApp and through agents, so the same seat can be promised twice and the manifest is written by hand. Multi-stop routes leak capacity: a seat sold from the first stop to the second usually rides empty for the rest of the trip, because nobody can safely resell just the remaining legs. Demand around Lebaran and long weekends overwhelms simple booking pages.

## What the prototype does

- **Leg-aware seat inventory.** One Durable Object per trip keeps every seat as a bitmask of legs. A seat sold from Jakarta to Cikampek is still on sale from Cikampek to Semarang, and two holds over overlapping legs can never both succeed
- **Holds that expire on their own.** A hold lasts 10 minutes. Availability checks ignore lapsed holds immediately, and a Durable Object alarm marks them expired and updates the booking
- **Payments through a mock provider.** QRIS and virtual account charges, HMAC-SHA256 signed webhooks with a timestamp window, idempotent event processing and a payment state machine that reaches the same result whatever order events arrive in. Money that lands after a hold expired re-acquires the seats, moves the rider to free seats on the same legs, or flags a refund
- **Signed e-tickets and boarding.** Each ticket QR carries an Ed25519-signed token. The boarding desk verifies it on the server, accepts it only at the passenger's boarding stop and reports a repeat scan instead of boarding twice
- **Operator console.** Trips per day with load per leg, a seat map per leg, a seat by leg matrix that shows resold seats, a seat inspector that blocks or unblocks a seat (refused while the seat has a booking), a manifest per stop (who boards and who alights where), boarding check-in, waiting room settings with live queue figures, and a 14-day revenue summary by route, payment method and sales channel
- **Waiting room for peak days.** The operator switches it on for a route and service date. A second Durable Object runs a token bucket and a first-in, first-out queue; riders see their place and an estimate, and once admitted they hold seats with an HMAC-signed pass that the Worker checks without calling the queue again
- **Load-factor pricing.** Fares are the sum of the leg fares on the segment, adjusted by the busiest leg's load over the seats that are for sale (and a small weekend uplift), with a cap
- **Bahasa Indonesia interface,** mobile first for riders and desktop first for the operator, checked at 390 px for sideways scrolling

Everything runs locally against synthetic data: 14 days of trips on three routes (Jakarta to Semarang, Bandung to Yogyakarta, and a Jakarta to Bandung shuttle), generated through the same allocator and pricing code the API uses, with one seat kept off sale on each of the two coach routes (none on the shuttle) and a waiting room switched on for one synthetic peak day.

| Screen | Shows |
| --- | --- |
| [`01-seat-map-leg-aware.png`](docs/screenshots/01-seat-map-leg-aware.png) | Seat map for Cirebon to Semarang on a Jakarta to Semarang trip, with all five seat states |
| [`02-waiting-room-peak-day.png`](docs/screenshots/02-waiting-room-peak-day.png) | The waiting room on a peak day, after a simulated surge of 160 riders |
| [`03-signed-e-ticket.png`](docs/screenshots/03-signed-e-ticket.png) | E-ticket with the signed QR token after the webhook confirmed payment |
| [`04-operator-seat-matrix.png`](docs/screenshots/04-operator-seat-matrix.png) | Operator seat map per leg, seat inspector and seat by leg matrix with resold seats |
| [`05-manifest-per-stop.png`](docs/screenshots/05-manifest-per-stop.png) | Manifest for one stop with the passenger boarded by the e-ticket scan |

## Architecture

```
Browser (React) --> Worker (Hono) --> TripInventory Durable Object, one per trip (SQLite)
                        |                seats, holds and sales as leg bitmasks, blocks, alarm for expiry
                        +-------------> WaitingRoom Durable Object, one per route and service date (SQLite)
                        |                token bucket and FIFO queue, only when the operator switches it on
                        +-------------> D1: catalogue, waiting room settings, bookings, passengers, tickets,
                        |                payments, webhook events
                        +-- serves the built web app as static assets
Mock payment provider --> POST /api/payments/webhook (HMAC, timestamp window, idempotent)
```

The Worker validates requests, prices segments and keeps the records in D1; the trip's Durable Object is the only writer of that trip's seats, and the room's Durable Object is the only writer of that queue. Details and the reasoning behind each decision are in [`docs/architecture.md`](docs/architecture.md), the endpoints in [`docs/api.md`](docs/api.md) and the visual language in [`docs/design-system.md`](docs/design-system.md).

## Run it on Windows

Requirements: Node.js 24 and npm 11. No Cloudflare account, Docker or API keys are needed; wrangler runs D1 and Durable Objects locally.

```powershell
npm run setup          # npm install, then writes api/.dev.vars with the webhook and admission secrets and an Ed25519 key
npm run db:migrate     # applies the D1 migrations to the local database
npm run preview        # builds the web app and starts wrangler dev on http://127.0.0.1:8787
```

In a second terminal, load the synthetic network (about 20 seconds on the development machine):

```powershell
npm run seed
```

Open http://127.0.0.1:8787 for the passenger app and http://127.0.0.1:8787/operator for the operator console. On the payment page, the "Simulasikan bayar berhasil" button makes the mock provider send a signed webhook, exactly as a real provider would. Use "Salin kode tiket" on the e-ticket and paste the code into the boarding desk to board a passenger. Trips three days ahead on the Jakarta to Semarang route sit behind the waiting room; "Ruang tunggu" in the console shows the queue and can simulate a surge.

For UI work with hot reload, run `npm run dev:api` and `npm run dev:web` (Vite on :5173 proxies `/api` to :8787). `npm run db:reset` wipes the local database and Durable Object state. `npm run dev:keys` adds any missing secret to an existing `api/.dev.vars` without replacing the others.

## Test it

```powershell
npm run lint        # Biome and the em and en dash check
npm run typecheck   # tsc for contracts, api (including the Vitest config), web and e2e
npm test            # API tests inside the Workers runtime, then web unit and component tests
npm run build       # Vite production build and a wrangler dry-run bundle of the Worker
npm run test:e2e    # Playwright: builds, starts wrangler dev on :8788 with fresh state, seeds, then runs five journeys
npm run screenshots # recaptures docs/screenshots with the same flow
```

The API tests run in workerd through `@cloudflare/vitest-plugin` (the npm registry marks `@cloudflare/vitest-pool-workers` as renamed to it), with real D1 migrations and real Durable Objects, at most two workers. They cover the bitmask logic, concurrent holds on one seat and on overlapping legs, seat blocking and its race with holds, alarm expiry, late confirmation, the webhook signature, replay window, idempotency and concurrent redelivery, out-of-order payment events, ticket signing, boarding rules, the token bucket, the waiting room queue under concurrent arrivals, admission passes and the hold gate, the manifest, pricing, redaction and the seed. The Playwright run uses the installed Google Chrome (`channel: "chrome"`).

Latest local run on 14 October 2026: 118 API tests (69 unit, 49 integration) and 39 web tests passed, 5 Playwright journeys passed, and lint, typecheck and the production build were clean. [`docs/status.md`](docs/status.md) has the detail.

## Status

A working prototype, tested with synthetic data on one machine. It has not run against a real payment provider, real operator data, real riders or production traffic, and there is no operator login yet. See [`docs/status.md`](docs/status.md) for exactly what is implemented, how it is tested and what is not validated.

## Repository layout

| Path | Holds |
| --- | --- |
| `packages/contracts/` | Domain keys, wire types, zod input schemas and seat layouts shared by API and web |
| `api/src/inventory/` | The leg bitmask, occupancy rules, seat allocator, seat blocking, SQLite store and the `TripInventory` Durable Object |
| `api/src/admission/` | Token bucket, waiting room queue and the `WaitingRoom` Durable Object, admission passes, the hold gate and operator settings |
| `api/src/payments/` | Mock provider, webhook signature, payment state machine and webhook processing |
| `api/src/tickets/` | Ed25519 ticket tokens, ticket issue and boarding check-in |
| `api/src/operator/` | Seat matrix, seat blocking, manifest and revenue |
| `api/src/seed/` | Deterministic synthetic network, bookings, blocked seats and the peak-day waiting room |
| `web/src/features/` | Passenger flow and operator console, with hooks separate from components |
| `web/src/styles/tokens.css` | Design tokens |
| `e2e/` | Playwright specs and the server launcher |
