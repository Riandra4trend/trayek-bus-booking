import { DurableObject } from "cloudflare:workers";
import type { TEnv } from "../env";
import { enterRoom, roomStats, surgeRoom, ticketState } from "./room-engine";
import { createRoomStore, type TRoomStore } from "./room-store";
import type { TRoomStats, TRoomTicketState } from "./room-types";
import type { TBucketRate } from "./token-bucket";

const SYNTHETIC_TICKET_PREFIX = "syn_";

export class WaitingRoom extends DurableObject<TEnv> {
	private readonly store: TRoomStore;

	constructor(ctx: DurableObjectState, env: TEnv) {
		super(ctx, env);
		this.store = createRoomStore(ctx.storage.sql);
	}

	async enter(rate: TBucketRate, ticketId: string, now: number): Promise<TRoomTicketState> {
		return this.ctx.storage.transactionSync(() => enterRoom(this.store, rate, ticketId, now));
	}

	async ticket(rate: TBucketRate, ticketId: string, now: number): Promise<TRoomTicketState | null> {
		return this.ctx.storage.transactionSync(() => ticketState(this.store, rate, ticketId, now));
	}

	async stats(rate: TBucketRate, now: number): Promise<TRoomStats> {
		return this.ctx.storage.transactionSync(() => roomStats(this.store, rate, now));
	}

	async surge(rate: TBucketRate, arrivals: number, now: number): Promise<TRoomStats> {
		return this.ctx.storage.transactionSync(() =>
			surgeRoom(this.store, rate, arrivals, now, () => `${SYNTHETIC_TICKET_PREFIX}${crypto.randomUUID()}`),
		);
	}
}
