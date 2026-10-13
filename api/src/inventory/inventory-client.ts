import type { TLayoutCode } from "@trayek/contracts";
import type { TEnv } from "../env";
import type { TripInventory } from "./trip-inventory";
import type { TInventoryConfig } from "./types";

export type TInventoryTrip = {
	id: string;
	layoutCode: TLayoutCode;
	legCount: number;
};

export const inventoryStub = (env: TEnv, tripId: string): DurableObjectStub<TripInventory> =>
	env.TRIP_INVENTORY.get(env.TRIP_INVENTORY.idFromName(tripId));

export const inventoryConfig = (trip: TInventoryTrip): TInventoryConfig => ({
	tripId: trip.id,
	legCount: trip.legCount,
	layoutCode: trip.layoutCode,
});
