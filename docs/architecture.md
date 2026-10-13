# Architecture

Trayek is one Cloudflare Worker with two kinds of storage. A Durable Object per trip owns that trip's seats, and on peak days a second kind of Durable Object, one per route and service date, runs the waiting room; D1 holds everything around them (catalogue, waiting room settings, bookings, passengers, tickets, payments and the webhook event log). The same Worker serves the built React app as static assets, so the browser talks to one origin.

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

## Components

| Component | Code | Responsibility |
| --- | --- | --- |
| Worker (Hono) | `api/src/app.ts`, `api/src/http/routes/` | Request id and logging middleware, input validation with zod, the error envelope, every HTTP endpoint |
| `TripInventory` Durable Object | `api/src/inventory/trip-inventory.ts` | The single writer for one trip: seats, holds, sales, expiry alarm. SQLite-backed storage |
| Inventory engine | `api/src/inventory/inventory-engine.ts`, `bitmask.ts`, `occupancy.ts`, `allocator.ts`, `seat-block.ts` | Pure rules for holding, confirming, releasing, blocking and allocating seats, called by the Durable Object inside one synchronous transaction |
| `WaitingRoom` Durable Object | `api/src/admission/waiting-room.ts` | The single writer for one route and service date: token bucket and FIFO queue of riders. SQLite-backed storage |
| Admission | `api/src/admission/` | Token bucket and queue rules (`token-bucket.ts`, `room-engine.ts`), HMAC admission passes, the hold gate, operator settings and the demo surge |
| D1 | `api/migrations/`, `*-repo.ts` | Cities, stops, routes with per-leg fares, trips, waiting room settings, bookings, passengers, tickets, payments, payment events |
| Payments | `api/src/payments/` | Provider adapter (a deterministic mock), webhook signature, state machine, webhook processing |
| Tickets | `api/src/tickets/` | Ed25519 ticket tokens, ticket views, boarding check-in |
| Operator | `api/src/operator/` | Trips with live leg loads, seat by leg matrix, manifest per stop, revenue |
| Seed | `api/src/seed/` | Deterministic synthetic network and bookings for demos and tests |
| Contracts | `packages/contracts/` | Domain keys, wire types, zod input schemas and seat layouts shared by API and web |
| Web | `web/src/` | Passenger flow and operator console (React, TanStack Query, React Router, Tailwind CSS v4 tokens) |

## Data flow

1. **Search.** `GET /api/search` finds trips whose route visits the origin city before the destination city, with the boarding stop's time on the chosen WIB date. For each trip the Worker asks the trip's Durable Object for a segment summary (free seats for those legs and the load of every leg) and prices the segment. Trips whose boarding stop is less than 15 minutes away are left out
2. **Waiting room (peak days only).** When the operator has switched on the waiting room for the trip's route and service date, the seat page first calls `POST /api/trips/:tripId/admission`. The rider is either admitted at once with a signed pass or given a queue position and polls until a token frees up (see "Waiting room" below). On ordinary days this step answers `open` and costs nothing
3. **Seat map.** `GET /api/trips/:tripId/seats?from&to` returns every seat's state for that segment: available, yours (when the request carries the rider's booking token), held by others, sold or blocked. The page refreshes it every 10 seconds
4. **Hold.** `POST /api/trips/:tripId/holds` first checks the admission pass when the trip's room is active, then asks the Durable Object to hold the seats for the segment. The object checks and writes in one synchronous step and returns the leg loads it saw, which the Worker uses to price the booking. The Worker then writes the booking to D1 with status `HELD`, the expiry, and a SHA-256 hash of a random access token that only the rider receives. If the D1 write fails, the hold is released
5. **Passengers.** `PUT /api/bookings/:code/passengers` stores the contact and one name per seat
6. **Payment.** `POST /api/bookings/:code/payments` creates a QRIS or virtual account charge through the provider adapter. The payment expires 60 seconds before the hold, so a normal payment cannot complete after the seats were released
7. **Webhook.** The provider calls `POST /api/payments/webhook`. The Worker verifies the signature and timestamp, records the event once, checks the amount, applies the state machine and, for a paid event, confirms the seats in the Durable Object and writes the booking, passengers, tickets, payment status and the processed event in one D1 batch
8. **E-ticket.** `GET /api/bookings/:code/tickets` signs one token per seat with the Ed25519 key and the web app renders it as a QR code
9. **Boarding.** `POST /api/operator/check-in` verifies the token and boards the passenger once, at their boarding stop
10. **Operator views.** The trips list and the seat matrix read live occupancy from each trip's Durable Object; the manifest and revenue read tickets and bookings from D1; the waiting room page reads settings from D1 and live queue figures from each room's Durable Object. From the seat matrix the operator can block a seat (for example for crew or a broken seat), which goes to the trip's Durable Object like any other write

## Seat inventory

Each trip's stops are numbered 0 to n, and leg i runs from stop i to stop i + 1. A segment from stop `f` to stop `t` is the bitmask with bits `f` to `t - 1` set (`segmentMask` in `bitmask.ts`). Every sale and every live hold stores its mask, and a seat is free for a request when the request mask overlaps neither the union of its sales, nor any unexpired hold, nor a block. A seat sold from stop 0 to stop 1 is therefore still free from stop 1 to stop 5. Trips are limited to 30 legs so masks stay positive 32-bit integers.

The `TripInventory` object stores seats, holds, hold seats and sales in SQLite tables. Every operation runs inside `ctx.storage.transactionSync`, with no `await` between reading occupancy and writing the hold. Because one object serializes all requests for its trip and the check and the write are one synchronous step, two holds over overlapping legs can never both succeed. The integration tests fire 30 concurrent holds for one seat and 40 concurrent holds over mixed overlapping segments, and assert that exactly one wins in the first case and that the winners never overlap in the second.

Hold expiry does not depend on timers. Every read only counts holds whose `expires_at` is in the future, so a lapsed hold frees its seats at once. After each change the object sets its single alarm to the earliest pending expiry; the alarm marks lapsed holds `EXPIRED`, sets the matching D1 bookings to `EXPIRED` (only if they are still open) and re-arms for the next expiry. The alarm is idempotent, so a retried alarm does no harm.

Confirmation is idempotent: confirming a confirmed hold returns the same seats. When money arrives after a hold expired or was released, `confirmLate` tries, in order: the same seats if they are still free on those legs (`REACQUIRED`), other free seats on the same legs, preferring one row (`REASSIGNED`), and otherwise reports `UNAVAILABLE`, which marks the booking `REFUND_REQUIRED`.

An operator can block a seat on every leg, for example for the crew or a broken seat (`seat-block.ts`). Blocking is refused with `seat_occupied` while the seat has a sale or a live hold on any leg, and the error names the bookings, so blocking can never strand a passenger. Because a block is a write to the same object, a hold and a block racing for one seat are serialized like two holds: the integration test fires a hold and a block at ten seats at once and checks that on every seat exactly one of them succeeds. Blocked seats count as neither sold nor free in the leg loads, and pricing measures load against the seats that are actually for sale.

The demo seed generates bookings with the same allocator and pricing code and applies them through the object's `seed` method, which blocks the route's crew seat first and then runs every sale through the same hold and confirm path, so seeded data obeys the same rules as live sales.

## Waiting room

On Lebaran and long weekends many riders open the same trips at once. Each trip's Durable Object is a single thread, so the operator can put a waiting room in front of a route for one service date (`waiting_rooms` in D1, edited from the console). The room is a `WaitingRoom` Durable Object named `<routeId>_<serviceDate>` that holds a token bucket and a FIFO queue in SQLite.

- **Token bucket.** `token-bucket.ts` is pure: the bucket refills at `ratePerMinute` up to `burst`, keeps fractional tokens between calls, ignores a clock that moves backwards, and caps at once when the operator lowers the burst
- **Lazy admission.** There is no timer. Every call (a rider joining, a rider polling, the operator's stats) first refills the bucket and admits as many queue heads as there are whole tokens, in arrival order, inside one `transactionSync`. A newcomer is admitted at once only when nobody is waiting, so a token that refilled a moment ago goes to the head of the queue, not to whoever asked last. The integration test fires 25 concurrent arrivals at a bucket of 5 and checks that exactly 5 are admitted and the other 20 hold positions 1 to 20
- **Estimates and polling.** A waiting rider gets their position, the time until the token for that position (`(position - tokens) / rate`) and a poll interval of a quarter of that wait, clamped to 2 to 20 seconds, so riders far back ask less often
- **Admission pass.** When a ticket is admitted the Worker signs `ADM1.<claims>.<HMAC-SHA256>` with `ADMISSION_SECRET`; the claims name the room, the ticket and an expiry `ADMISSION_PASS_TTL_SECONDS` after admission. The expiry is derived from the admission time, so polling again cannot extend it
- **Gate.** The trip query joins the room settings (`catalogue-repo.ts`), so the hold endpoint knows whether a pass is needed without another query, and verifies the pass itself without calling the room object again. Holds without a valid pass get 428 `admission_required` with the reason. Trips on other dates, and every trip while the room is off, are not affected
- **Demo surge.** In demo mode the operator can add synthetic arrivals to a room to show the queue; they are ordinary queue entries marked synthetic

## Pricing

`quoteFare` in `api/src/pricing/fare.ts` sums the base fares of the legs in the segment, applies the class factor (Suite 135 percent), rounds up to the next 1,000 rupiah, and applies a multiplier from the busiest leg inside the segment: 100 percent below 60 percent load, 110 percent from 60, 120 percent from 85. Load is sold plus held seats over the seats that are for sale, so a blocked seat does not make a bus look emptier than it is. Friday and Sunday departures add 5 percent, and the multiplier is capped at 125 percent. The quote is taken from the leg loads the Durable Object reports at the moment of the hold and locked into the booking.

## Payments

The provider sits behind `TPaymentProvider` (`createCharge`). The mock returns a QRIS payload or a virtual account number for "Bank Demo". In demo mode `POST /api/dev/payments/:paymentId/simulate` builds the event a provider would send, signs it with the webhook secret and passes the raw body and headers through the same verification as the public webhook.

- **Signature.** `x-trayek-signature: v1=<hex>` is HMAC-SHA256 over `<timestamp>.<raw body>` with `x-trayek-timestamp` in Unix seconds. Several comma-separated `v1=` values are accepted so the secret can be rotated. Verification uses `crypto.subtle.verify`, which compares in constant time, and rejects timestamps more than 300 seconds away from the server clock
- **Idempotency.** Each event id is inserted once into `payment_events` with `ON CONFLICT DO NOTHING`. An event already marked processed is acknowledged as a duplicate. An event that was recorded but not processed (because a later step failed) is processed again on the provider's retry, and every effect is idempotent
- **Amount check.** An event whose amount differs from the charge is recorded and acknowledged without changing anything
- **State machine.** Statuses have a precedence: `PENDING` 0, `FAILED` and `EXPIRED` 1, `PAID` 2, `REFUNDED` 3 (and only from `PAID`). An event applies only if it raises the precedence, so a late `expired` after `paid` is ignored and money that lands after an expiry is still accepted. The SQL update is guarded by `status IN (allowedSources(target))`, derived from the same table, so two deliveries processed at the same time still converge on the highest status
- **Effects.** `paid` confirms the seats in the Durable Object first (idempotent) and then writes payment status, booking status and seats, passengers, tickets and the processed event in one D1 batch. `expired` releases the hold and expires the booking. `failed` only records the attempt; the hold stays so the rider can pay another way

## Tickets and boarding

A ticket token is `TRY1.<base64url claims>.<base64url Ed25519 signature>`, where the claims are the ticket id, trip id, seat, boarding and alighting stop and an expiry 12 hours after arrival. Ed25519 was chosen over a shared HMAC key so that verification needs only the public key, which the API publishes at `GET /api/tickets/public-key`; a crew device could check tickets offline without being able to mint them. In this prototype the boarding desk verifies on the server.

Check-in rejects a malformed or tampered token, an expired token, a ticket that does not exist or does not match its claims, a token for another trip, and a ticket whose booking is not confirmed. A valid ticket presented at another stop is rejected with the stop where the passenger should board. The boarded update is `UPDATE ... WHERE boarded_at IS NULL`, so a repeat or simultaneous scan reports "already boarded" with the original time instead of boarding twice.

## Access, errors and logging

- Booking endpoints require `x-booking-token`; the server stores only its SHA-256 hash. Operator endpoints have no authentication in this prototype (see `docs/status.md`)
- Every expected failure is `appError(code)`; `handleError` maps it once to the HTTP status and the envelope `{"error": {"code", "message", "details", "request_id"}}`. Unknown errors become `internal_error` with the cause in the log only
- Logs are JSON lines with `ts`, `level`, `service`, `version`, `env`, `msg`, `request_id` and fields. Keys such as `token`, `secret`, `phone`, `email` and `passenger_name` are redacted, and phone numbers and e-mail addresses inside free text are masked
- The product version comes from the root `package.json` and is served at `GET /health`

## Key decisions

| Decision | Why |
| --- | --- |
| One Durable Object per trip as the seat authority | A single writer per trip makes "check then hold" atomic without distributed locks, and one trip's traffic never contends with another's |
| Seats as leg bitmasks | Overlap is one AND; resale after a passenger alights falls out of the representation instead of special cases |
| Check and write in one synchronous `transactionSync` | No `await` between reading and writing means no interleaving inside the object, which is what makes concurrent holds safe |
| Expiry enforced on read, alarm only tidies | Correctness never waits for a timer; alarms can be late or retried without double-selling |
| Payment precedence instead of event order | Providers retry and reorder; a monotonic precedence gives one final state for any arrival order, and the SQL guard enforces the same rule under concurrency |
| Durable Object confirm before the D1 batch | The confirm is idempotent, so if the batch fails the provider's retry repeats both steps safely; the D1 records commit atomically |
| Payment window shorter than the hold | A payment normally cannot complete after its seats were released; the late paths handle the rare exception |
| Ed25519 ticket signatures | Verifiable with a public key alone, so scanning devices never hold a secret that could mint tickets |
| One Worker for API and static web | One origin, no CORS, one deployable; the API routes run first via `run_worker_first` |
| Shared contracts package | The web app and the API agree on keys, statuses and wire types at compile time |
| Blocking refused while a seat is occupied | An operator action can never take a seat away from a paying passenger; the conflict names the bookings so the operator can move them first |
| Waiting room per route and service date, as its own Durable Object | Peak demand is concentrated on a route and a day; a separate single writer meters entry without adding work to the trip objects that sell the seats |
| Lazy token bucket, no timers | Admission is computed on each call from elapsed time, so a sleeping room costs nothing and there is no alarm to schedule or retry |
| Signed admission pass checked in the Worker | Each hold verifies an HMAC locally, so admitted riders never send traffic back through the queue object |
| Room settings joined into the trip query | The gate decision needs no extra D1 round trip on the hold path |

## What a production version would add

Operator authentication and roles, a real payment provider adapter (and voiding superseded charges), a queue between webhook receipt and processing, waiting room heartbeats so riders who leave stop holding a place, single-use admission passes, cached availability summaries for search, offline verification on crew devices, cancellation and refund flows, PDP-compliant retention for manifest data, and load tests at Lebaran scale. These are listed with their status in `docs/status.md`.

## Testing note

`@cloudflare/vitest-pool-workers` was renamed to `@cloudflare/vitest-plugin` (the npm registry marks the old name deprecated with that message), so the Workers-runtime tests use the new package. Playwright specs run in Node's own ESM loader, where ts-belt's ESM build cannot load (it uses directory imports that only bundlers resolve), so the files under `e2e/` use native array methods; everything that Vite or Vitest bundles uses ts-belt.
