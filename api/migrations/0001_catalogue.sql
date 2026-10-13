-- Catalogue: cities, stops, routes with ordered stops and per-leg fares, and scheduled trips.
CREATE TABLE cities (
	code TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	province TEXT NOT NULL
);

CREATE TABLE stops (
	code TEXT PRIMARY KEY,
	city_code TEXT NOT NULL REFERENCES cities (code),
	name TEXT NOT NULL
);

CREATE TABLE routes (
	id TEXT PRIMARY KEY,
	code TEXT NOT NULL UNIQUE,
	name TEXT NOT NULL,
	vehicle_class TEXT NOT NULL,
	layout_code TEXT NOT NULL
);

-- fare_to_next is the base fare in Rupiah for the leg that starts at this stop; it is NULL on the last stop.
CREATE TABLE route_stops (
	route_id TEXT NOT NULL REFERENCES routes (id),
	seq INTEGER NOT NULL,
	stop_code TEXT NOT NULL REFERENCES stops (code),
	offset_minutes INTEGER NOT NULL,
	fare_to_next INTEGER,
	PRIMARY KEY (route_id, seq)
);

CREATE TABLE trips (
	id TEXT PRIMARY KEY,
	route_id TEXT NOT NULL REFERENCES routes (id),
	departs_at INTEGER NOT NULL,
	service_date TEXT NOT NULL,
	vehicle_code TEXT NOT NULL,
	status TEXT NOT NULL DEFAULT 'SCHEDULED'
);

CREATE INDEX trips_by_date ON trips (service_date, departs_at);
CREATE INDEX trips_by_departure ON trips (departs_at);
