-- Waiting rooms: token-bucket admission in front of one route on one service date, switched on for peak days
-- such as Lebaran or a long weekend. The queue and the bucket live in the WaitingRoom Durable Object; this table
-- only holds the operator's settings, so the hold endpoint learns whether a pass is needed from the trip query.
CREATE TABLE waiting_rooms (
	route_id TEXT NOT NULL REFERENCES routes (id),
	service_date TEXT NOT NULL,
	enabled INTEGER NOT NULL DEFAULT 0,
	rate_per_minute INTEGER NOT NULL,
	burst INTEGER NOT NULL,
	updated_at INTEGER NOT NULL,
	PRIMARY KEY (route_id, service_date)
);
