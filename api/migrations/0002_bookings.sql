-- Bookings, passengers, tickets, payments and the webhook event log.
-- Seat inventory itself lives in one Durable Object per trip; these tables hold the records around it.
CREATE TABLE bookings (
	id TEXT PRIMARY KEY,
	code TEXT NOT NULL UNIQUE,
	trip_id TEXT NOT NULL REFERENCES trips (id),
	hold_id TEXT NOT NULL UNIQUE,
	from_seq INTEGER NOT NULL,
	to_seq INTEGER NOT NULL,
	seats TEXT NOT NULL,
	status TEXT NOT NULL,
	amount INTEGER NOT NULL,
	fare_rule TEXT NOT NULL,
	channel TEXT NOT NULL DEFAULT 'WEB',
	access_hash TEXT NOT NULL,
	contact_name TEXT,
	contact_phone TEXT,
	contact_email TEXT,
	created_at INTEGER NOT NULL,
	expires_at INTEGER NOT NULL,
	confirmed_at INTEGER,
	updated_at INTEGER NOT NULL
);

CREATE INDEX bookings_by_trip ON bookings (trip_id, status);
CREATE INDEX bookings_by_confirmation ON bookings (status, confirmed_at);

CREATE TABLE passengers (
	booking_id TEXT NOT NULL REFERENCES bookings (id),
	position INTEGER NOT NULL,
	seat TEXT NOT NULL,
	name TEXT NOT NULL,
	PRIMARY KEY (booking_id, position)
);

CREATE TABLE tickets (
	id TEXT PRIMARY KEY,
	booking_id TEXT NOT NULL REFERENCES bookings (id),
	trip_id TEXT NOT NULL REFERENCES trips (id),
	seat TEXT NOT NULL,
	passenger_name TEXT NOT NULL,
	from_seq INTEGER NOT NULL,
	to_seq INTEGER NOT NULL,
	status TEXT NOT NULL DEFAULT 'ACTIVE',
	issued_at INTEGER NOT NULL,
	boarded_at INTEGER,
	boarded_seq INTEGER,
	UNIQUE (booking_id, seat)
);

CREATE INDEX tickets_by_trip ON tickets (trip_id, from_seq);

CREATE TABLE payments (
	id TEXT PRIMARY KEY,
	booking_id TEXT NOT NULL REFERENCES bookings (id),
	provider_ref TEXT NOT NULL UNIQUE,
	method TEXT NOT NULL,
	status TEXT NOT NULL,
	amount INTEGER NOT NULL,
	qris_payload TEXT,
	va_number TEXT,
	bank_name TEXT,
	expires_at INTEGER NOT NULL,
	paid_at INTEGER,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL
);

CREATE INDEX payments_by_booking ON payments (booking_id, created_at);

CREATE TABLE payment_events (
	event_id TEXT PRIMARY KEY,
	payment_id TEXT NOT NULL REFERENCES payments (id),
	type TEXT NOT NULL,
	occurred_at INTEGER NOT NULL,
	received_at INTEGER NOT NULL,
	result TEXT,
	processed_at INTEGER
);
