import type { WaitingRoom } from "./admission/waiting-room";
import type { TripInventory } from "./inventory/trip-inventory";

export type TEnv = {
	DB: D1Database;
	TRIP_INVENTORY: DurableObjectNamespace<TripInventory>;
	WAITING_ROOM: DurableObjectNamespace<WaitingRoom>;
	ASSETS?: Fetcher;
	ENVIRONMENT?: string;
	DEMO_MODE?: string;
	LOG_LEVEL?: string;
	HOLD_TTL_SECONDS?: string;
	PAYMENT_MARGIN_SECONDS?: string;
	WEBHOOK_TOLERANCE_SECONDS?: string;
	ADMISSION_PASS_TTL_SECONDS?: string;
	WEBHOOK_SECRET?: string;
	TICKET_SIGNING_JWK?: string;
	ADMISSION_SECRET?: string;
};
