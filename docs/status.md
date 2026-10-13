# Status

Prototype, version 0.1.0. It runs locally with `wrangler dev` against synthetic data. It has not been deployed and has not been used by an operator, a rider or a payment provider.

## Implemented

- Leg-aware seat inventory: one SQLite-backed `TripInventory` Durable Object per trip, seats as leg bitmasks, all-or-nothing holds, resale on later legs (`api/src/inventory/`)
- Holds with a 10 minute TTL, enforced on every read and swept by a Durable Object alarm that also expires the D1 booking
- Race-safe holds: the check and the write run in one synchronous `transactionSync` inside the trip's single writer
- Seat blocking from the operator console: a block takes a seat off sale on every leg, is refused with the booking codes while the seat has a sale or a live hold, and goes through the same single writer as holds
- Late confirmation: re-acquire the same seats, reassign to free seats on the same legs, or mark the booking for a refund
- Search by city and WIB date, segment pricing from per-leg fares with load-factor tiers measured against the seats that are for sale, a weekend uplift and a cap
- Booking access tokens (only the SHA-256 hash is stored), passenger details, cancellation of an open booking
- Mock payment provider for QRIS and virtual account, HMAC-SHA256 signed webhooks with a 300 second timestamp window and secret rotation, idempotent event processing, amount check, precedence-based payment state machine with a matching SQL guard
- Ed25519-signed e-ticket tokens rendered as QR codes, public key endpoint, boarding check-in that accepts a ticket once and only at its boarding stop
- Waiting room for peak days: a `WaitingRoom` Durable Object per route and service date with a lazily refilled token bucket and a first-in, first-out queue, HMAC-signed admission passes with a 15 minute default lifetime, a hold gate that checks the pass in the Worker, operator settings per route and date, and a demo surge (`api/src/admission/`)
- Operator console: trips with live per-leg load, seat map per leg, seat inspector with block and unblock, seat by leg matrix with booking codes and resale flags, manifest per stop with boarded status, boarding desk, waiting room page with live queue figures, 14-day revenue by day, route, payment method and channel
- Passenger app in Bahasa Indonesia: search, results with a queue badge on gated trips, the waiting room screen, seat map with a leg stepper and a hold countdown, passenger details, payment (with a clearly labelled demo simulator), e-tickets
- Deterministic synthetic network (3 routes, 14 days, 140 trips) generated through the same allocator and pricing code, with one seat kept off sale on each coach route and a waiting room on one peak day
- Structured JSON logs with redaction, one error envelope, the product version at `/health`, code-split web bundle served by the same Worker

## Tested, and how

Latest local run, 14 October 2026, Windows 11, Node.js 24.19, at most two test workers (`npm run ci` exited 0, then `npm run test:e2e`):

| Suite | Command | Result |
| --- | --- | --- |
| API unit tests (bitmask, occupancy, allocator, pricing, token bucket, admission pass, webhook signature, ticket tokens, payment state machine, manifest, logger and redaction, seed plan) | `npm run test:api` | 12 files, 69 tests passed |
| API integration tests in the Workers runtime with real D1 migrations and Durable Objects (`@cloudflare/vitest-plugin`): inventory and expiry, seat blocking, waiting room, admission over HTTP, booking flow and guards, webhook security and processing, operator views and seed | `npm run test:api` | 10 files, 49 tests passed |
| Web unit and component tests (format, seat selection and labels, seat map modes, seat inspector, waiting room screen and logic, admission session, room settings form, checkout logic, API client errors, operator helpers) | `npm run test:web` | 10 files, 39 tests passed |
| End to end in Google Chrome against `wrangler dev` with fresh state | `npm run test:e2e` | 5 journeys passed |
| Lint (Biome) and the em and en dash check | `npm run lint` | Clean |
| Type check (contracts, api including the Vitest config, web, e2e) | `npm run typecheck` | Clean |
| Production build (Vite) and Worker dry-run bundle (wrangler) | `npm run build` | Succeeded; Worker bundle 1,064 KiB, 188 KiB gzipped |

Concurrency is tested, not assumed:

- 30 concurrent hold calls on one seat produce exactly one hold
- 40 concurrent holds on one seat over mixed segments produce several winners whose legs never overlap
- 12 concurrent HTTP hold requests return exactly one 201 and eleven 409 responses
- A hold and a block fired at the same moment on each of ten seats never both succeed
- 25 concurrent arrivals at a waiting room with a burst of 5 admit exactly 5 riders and give the other 20 the positions 1 to 20
- Five concurrent deliveries of the same paid webhook confirm the booking once and issue its tickets once

Webhook tests also cover a missing and a forged signature, a replay an hour old, a redelivered event, a second paid event with a new id, an expiry arriving after payment, a payment arriving after expiry (seats re-acquired), after resale (rider moved) and on a full bus (refund flagged), a failed attempt and an amount mismatch. Waiting room tests cover the first burst, strict first-in first-out release as tokens refill, a newcomer who cannot jump the queue when a token has just refilled, a demo surge, a pass that was edited, signed with another secret, expired or issued for another day's room, and the 428 on a hold without a pass.

The five Playwright journeys: a rider books two seats on a later leg, pays by QRIS through the signed webhook, is rejected at the wrong stop, boards at the right one, is reported as already boarded on a second scan and appears as boarded in the manifest, while a tampered code is rejected; a seat held by one rider shows as held to the next; on the peak day a rider waits in the queue, is admitted in turn and holds a seat with the pass while a hold without it gets 428; the operator blocks a free seat, riders then see it as not for sale and cannot hold it, and the operator unblocks it; and nine main passenger and operator screens fit a 390 px phone without sideways page scrolling.

Observed on synthetic data only (seed 2026, 7 past and 7 future days, seeded at 03.30 WIB on 14 October 2026): `npm run seed` took about 19 seconds on the development machine while other builds were running and produced 140 trips, 1,685 bookings and 2,613 tickets; the 14-day revenue view reported a 76 percent seat-leg load factor (5,511 of 7,296 seat-legs) and 680 seat-legs sold again on a seat after its earlier passenger's ride ended. These numbers describe the generator, not any real operator.

## Not validated

- Real hardware and networks: only one development machine and a local `wrangler dev`; no Cloudflare deployment, no mobile networks, no crew devices
- Real data: routes and terminals are real places, but fares, schedules, loads, passengers and bookings are synthetic
- Real users: no rider, agent, counter clerk or crew member has used it; the seat map and the waiting room have not been tested with screen-reader or colour-blind riders
- Production: no load testing (the Lebaran case is untested), so the waiting room's rate and burst are not tuned to real Durable Object throughput; no monitoring, no backups, no incident process
- Payments: no real QRIS or virtual account provider; each provider's signature scheme, retries and refund behaviour still need an adapter and tests
- Legal: handling of passenger names and phone numbers in manifests has not been reviewed against Law No. 27 of 2022 on Personal Data Protection (UU PDP)

## Known limits

- Operator endpoints have no authentication or roles yet
- Waiting room: there is no heartbeat, so a rider who closes the page keeps a place until their turn and then uses a token; an admission pass is not single-use and works for any trip of that route and date until it expires; queue rows stay in the room object for its lifetime; the room follows the departure date, so a trip that leaves late in the evening and boards after midnight belongs to the previous day's room
- No refund flow: a late payment on a full bus is flagged `REFUND_REQUIRED` for the operator, nothing pays it back
- Changing payment method leaves the earlier charge pending at the mock provider; a real adapter must void it
- Boarding verifies tokens on the server; offline verification on crew devices with the published public key is designed but not built
- Check-in accepts a valid ticket at its boarding stop at any time before the token expires; a real deployment would limit boarding to a window around the stop time
- Cancelling a confirmed booking is not implemented
- Search asks every matching trip's Durable Object for availability; a busy production search would need a cached summary
- Trips are limited to 30 legs by the 32-bit bitmask
- The seed endpoint, the payment simulator and the waiting room surge are enabled only when `DEMO_MODE` is `true`
