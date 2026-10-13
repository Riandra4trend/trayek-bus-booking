# API

All endpoints are served by the Worker in `api/`. Request and response types are in `packages/contracts/src/`; input schemas are the zod schemas in `packages/contracts/src/schemas.ts`. Times are Unix epoch milliseconds, dates are WIB calendar dates (`YYYY-MM-DD`), and amounts are integer Rupiah.

Every response carries `x-request-id` (the client's value when it sends a well-formed one, otherwise a new UUID). Every error uses one envelope:

```json
{ "error": { "code": "seat_unavailable", "message": "One or more seats are no longer available for these stops.", "details": { "conflicts": [{ "seat": "2A", "reason": "held" }] }, "request_id": "..." } }
```

## Endpoints

| Method and path | Purpose | Notes |
| --- | --- | --- |
| `GET /health`, `GET /api/health` | Status, service, product version, environment, time | |
| `GET /api/cities` | Cities with their stops | |
| `GET /api/search?from&to&date&pax` | Trips from one city to another on a WIB date, priced for that segment, with free seats for those legs | City codes such as `JKT`, `SMG` |
| `GET /api/trips/:tripId` | Trip detail: stops with times, class, vehicle, seat layout | |
| `GET /api/trips/:tripId/seats?from&to[&booking]` | Seat states for a segment, and the fare | With `booking` and `x-booking-token`, the rider's own held seats show as `yours` |
| `POST /api/trips/:tripId/holds` | Hold seats for a segment: `{fromSeq, toSeq, seats, channel?}` | 201 with the booking and a one-time `accessToken`; 409 `seat_unavailable` with conflicts. While the trip's waiting room is active it also needs `x-admission-pass`, otherwise 428 `admission_required` |
| `POST /api/trips/:tripId/admission` | Join the waiting room for the trip's route and service date | `open` when no room is active; otherwise `waiting` with position, estimate and `pollAfterSeconds`, or `admitted` with a signed pass and its expiry |
| `GET /api/trips/:tripId/admission/:ticketId` | Poll a waiting room ticket | Same shape; `expired` once the pass window has passed; 404 `admission_ticket_not_found` |
| `GET /api/bookings/:code` | Booking with passengers and latest payment | Requires `x-booking-token` |
| `PUT /api/bookings/:code/passengers` | Contact and one passenger name per seat | Requires `x-booking-token` |
| `DELETE /api/bookings/:code/hold` | Cancel an open booking and release its seats | Requires `x-booking-token` |
| `POST /api/bookings/:code/payments` | Start a `QRIS` or `VIRTUAL_ACCOUNT` payment | Reuses a pending payment of the same method |
| `GET /api/bookings/:code/tickets` | Tickets with signed tokens, once confirmed | 409 `tickets_not_issued` before that |
| `POST /api/payments/webhook` | Provider webhook | Signed, see below |
| `GET /api/tickets/public-key` | The Ed25519 public key (JWK) that verifies ticket tokens | |
| `GET /api/operator/trips?date` | Trips departing that WIB date with live leg loads, revenue, tickets, boarded | No authentication in the prototype |
| `GET /api/operator/trips/:tripId/seat-matrix` | Every seat by every leg, with booking codes and resale flags | |
| `GET /api/operator/trips/:tripId/manifest` | Per stop: who boards, who alights, how many are on board after it | Phone numbers masked |
| `PUT /api/operator/trips/:tripId/seats/:seat` | Block or unblock a seat on every leg: `{blocked}` | 409 `seat_occupied` naming the bookings when the seat has a sale or a live hold |
| `GET /api/operator/waiting-rooms?date` | Every route's waiting room for that service date with settings and live queue figures | |
| `PUT /api/operator/waiting-rooms/:routeId/:date` | Switch a room on or off and set `{enabled, ratePerMinute, burst}` | Rate 1 to 600 per minute, burst 1 to 500 |
| `POST /api/operator/check-in` | Board a passenger: `{token, tripId, stopSeq}` | `BOARDED` or `ALREADY_BOARDED` |
| `GET /api/operator/revenue?days` | Confirmed sales by day, route, payment method and channel; seat-leg load and resold seat-legs | Default 14 days |
| `POST /api/dev/seed` | Load the synthetic network `{seed, pastDays, futureDays}` | Demo mode only; skipped when trips exist |
| `POST /api/dev/payments/:paymentId/simulate` | Make the mock provider send a signed `paid`, `failed` or `expired` event | Demo mode only |
| `POST /api/dev/waiting-rooms/:routeId/:date/surge` | Add `{arrivals}` synthetic riders to an active waiting room | Demo mode only; 409 `waiting_room_disabled` when the room is off |

## Webhook

Headers: `x-trayek-timestamp` (Unix seconds) and `x-trayek-signature: v1=<hex HMAC-SHA256 of "<timestamp>.<raw body>">`. Several `v1=` values separated by commas are accepted during secret rotation. Requests outside a 300 second window are rejected.

```json
{ "id": "evt_...", "type": "payment.paid", "created": 1791900000, "data": { "payment_ref": "mock_pay_...", "amount": 280000, "method": "QRIS" } }
```

Types: `payment.paid`, `payment.failed`, `payment.expired`, `payment.refunded`. The acknowledgement says whether the event was a duplicate, whether it changed anything, the resulting payment status and, for a paid event, the seat outcome (`CONFIRMED`, `REACQUIRED`, `REASSIGNED` or `UNAVAILABLE`).

## Admission pass

`ADM1.<base64url claims>.<base64url HMAC-SHA256>`, where the claims are the room (`<routeId>_<serviceDate>`), the waiting room ticket id and an expiry in Unix seconds (`ADMISSION_PASS_TTL_SECONDS` after admission, 900 by default). The Worker verifies it with `ADMISSION_SECRET` through `crypto.subtle.verify` on every hold for a gated trip, without calling the waiting room object again. `details.reason` on a 428 is `missing`, `malformed`, `signature`, `expired` or `wrong_room`.

## Error codes

| Code | HTTP | Meaning |
| --- | --- | --- |
| `validation_error` | 422 | Input failed its schema; `details` lists `{loc, msg}` |
| `not_found`, `trip_not_found`, `booking_not_found`, `payment_not_found` | 404 | Unknown resource |
| `booking_forbidden` | 403 | Missing or wrong `x-booking-token` |
| `trip_closed` | 409 | Sales for that boarding stop closed (15 minutes before) |
| `invalid_segment` | 422 | Boarding stop not before alighting stop on this trip |
| `unknown_seat` | 422 | Seat label not on this vehicle |
| `seat_unavailable` | 409 | At least one seat is sold, held or blocked on those legs; `details.conflicts` |
| `seat_occupied` | 409 | The operator tried to block a seat that has a sale or a live hold; `details.bookings` |
| `route_not_found` | 404 | Unknown route in a waiting room path |
| `admission_required` | 428 | The trip's waiting room is active and the hold carried no valid pass; `details.reason` |
| `admission_ticket_not_found` | 404 | Unknown waiting room ticket |
| `waiting_room_disabled` | 409 | A demo surge on a room that is switched off |
| `hold_expired` | 410 | The hold lapsed |
| `booking_not_editable`, `booking_not_payable` | 409 | Booking no longer open, or no passenger details yet |
| `passengers_mismatch` | 422 | Passenger seats differ from the held seats |
| `webhook_signature_invalid`, `webhook_timestamp_stale` | 401 | Webhook rejected |
| `tickets_not_issued` | 409 | Booking not confirmed |
| `ticket_invalid`, `ticket_expired`, `ticket_wrong_trip`, `ticket_wrong_stop`, `ticket_not_active` | 422 | Boarding rejected; `ticket_wrong_stop` names the boarding stop in `details` |
| `demo_disabled` | 404 | Demo endpoint outside demo mode |
| `service_misconfigured` | 503 | A required secret is missing or malformed |
| `internal_error` | 500 | Unexpected failure; the cause is only in the log under the request id |
