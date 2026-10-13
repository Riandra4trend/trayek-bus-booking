import { DurableObject } from "cloudflare:workers";
import { A } from "@mobily/ts-belt";
import { markHoldsExpired } from "../bookings/booking-status-repo";
import type { TEnv } from "../env";
import { readConfig } from "../platform/config";
import { createLogger } from "../platform/logger";
import { LOG_EVENT } from "../shared/log-events";
import { applySeedSales, confirmHold, holdSeats, releaseHold, segmentSummary } from "./inventory-engine";
import { createInventoryStore, type TInventoryStore } from "./inventory-store";
import { blockSeats, setSeatBlock } from "./seat-block";
import type {
	TConfirmResult,
	THoldRequest,
	THoldResult,
	TInventoryConfig,
	TInventorySnapshot,
	TReleaseResult,
	TSeatBlockOutcome,
	TSeedSale,
	TSeedSalesResult,
	TSegmentSummary,
} from "./types";

export class TripInventory extends DurableObject<TEnv> {
	private readonly store: TInventoryStore;

	constructor(ctx: DurableObjectState, env: TEnv) {
		super(ctx, env);
		this.store = createInventoryStore(ctx.storage.sql);
	}

	async hold(config: TInventoryConfig, request: THoldRequest): Promise<THoldResult> {
		const result = this.write(config, () => holdSeats(this.store, request));
		await this.scheduleSweep();
		return result;
	}

	async confirm(config: TInventoryConfig, holdId: string, now: number): Promise<TConfirmResult | null> {
		const result = this.write(config, () => confirmHold(this.store, holdId, now));
		await this.scheduleSweep();
		return result;
	}

	async release(config: TInventoryConfig, holdId: string): Promise<TReleaseResult> {
		const result = this.write(config, () => releaseHold(this.store, holdId));
		await this.scheduleSweep();
		return result;
	}

	async summary(
		config: TInventoryConfig,
		fromSeq: number,
		toSeq: number,
		now: number,
		viewerHoldId: string | null,
	): Promise<TSegmentSummary | null> {
		return this.write(config, () => segmentSummary(this.store, fromSeq, toSeq, now, viewerHoldId));
	}

	async snapshot(config: TInventoryConfig, now: number): Promise<TInventorySnapshot> {
		return this.write(config, () => ({
			legCount: this.store.legCount(),
			seats: this.store.readOccupancy(now),
			holdExpiry: this.store.activeHoldExpiry(now),
		}));
	}

	async block(
		config: TInventoryConfig,
		label: string,
		blocked: boolean,
		now: number,
	): Promise<TSeatBlockOutcome> {
		return this.write(config, () => setSeatBlock(this.store, label, blocked, now));
	}

	async seed(
		config: TInventoryConfig,
		sales: readonly TSeedSale[],
		blockedSeats: readonly string[],
		now: number,
	): Promise<TSeedSalesResult> {
		return this.write(config, () => {
			blockSeats(this.store, blockedSeats, now);
			return applySeedSales(this.store, sales, now);
		});
	}

	override async alarm(): Promise<void> {
		const now = Date.now();
		const expired = this.ctx.storage.transactionSync(() => this.store.expireDueHolds(now));
		if (A.isNotEmpty(expired)) {
			await this.recordExpiry(expired, now);
		}
		await this.scheduleSweep();
	}

	private write<T>(config: TInventoryConfig, operation: () => T): T {
		return this.ctx.storage.transactionSync(() => {
			this.store.configure(config);
			return operation();
		});
	}

	private async scheduleSweep(): Promise<void> {
		const next = this.store.nextExpiry();
		if (next === null) {
			await this.ctx.storage.deleteAlarm();
			return;
		}
		await this.ctx.storage.setAlarm(next);
	}

	private async recordExpiry(holdIds: readonly string[], now: number): Promise<void> {
		const config = readConfig(this.env);
		const logger = createLogger({ environment: config.environment, minLevel: config.logLevel });
		logger.info(LOG_EVENT.HOLDS_EXPIRED, { count: A.length(holdIds) });
		try {
			await markHoldsExpired(this.env.DB, holdIds, now);
		} catch (error) {
			logger.error(LOG_EVENT.ALARM_D1_UPDATE_FAILED, { error, count: A.length(holdIds) });
		}
	}
}
