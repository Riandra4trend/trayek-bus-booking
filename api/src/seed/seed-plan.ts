import { A } from "@mobily/ts-belt";
import {
	PAYMENT_METHOD,
	SALES_CHANNEL,
	seatLabels,
	type TFareRule,
	type TLayoutCode,
	type TPaymentMethod,
	type TSalesChannel,
	type TVehicleClass,
} from "@trayek/contracts";
import { allocateSeats } from "../inventory/allocator";
import { legCountOf, segmentMask } from "../inventory/bitmask";
import { legLoads, soldMaskOf } from "../inventory/occupancy";
import type { TSeatOccupancy } from "../inventory/types";
import { DAY_MS, MINUTE_MS } from "../platform/time";
import { loadPercent, quoteFare } from "../pricing/fare";
import type { TRandom } from "./prng";
import { syntheticPerson, type TSyntheticPerson } from "./seed-people";

export type TTripPlanInput = {
	tripId: string;
	layoutCode: TLayoutCode;
	vehicleClass: TVehicleClass;
	legFares: readonly number[];
	stopTimes: readonly number[];
	blockedSeats: readonly string[];
	now: number;
	targetLoad: number;
	random: TRandom;
};

export type TPlannedBooking = {
	saleId: string;
	code: string;
	seats: readonly string[];
	fromSeq: number;
	toSeq: number;
	channel: TSalesChannel;
	method: TPaymentMethod;
	amount: number;
	fareRule: TFareRule;
	contact: TSyntheticPerson;
	passengerNames: readonly string[];
	createdAt: number;
	confirmedAt: number;
	boardedAt: number | null;
};

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_ATTEMPTS = 400;
const BOARDED_SHARE = 0.93;

const CHANNEL_WEIGHTS: readonly (readonly [TSalesChannel, number])[] = [
	[SALES_CHANNEL.WEB, 50],
	[SALES_CHANNEL.AGENT, 22],
	[SALES_CHANNEL.COUNTER, 16],
	[SALES_CHANNEL.WHATSAPP, 12],
];

export const syntheticCode = (random: TRandom, length: number): string =>
	A.join(
		A.makeWithIndex(length, () => CODE_ALPHABET.charAt(random.int(0, CODE_ALPHABET.length - 1))),
		"",
	);

const pickSegment = (random: TRandom, legCount: number): readonly [number, number] => {
	if (random.chance(0.35)) {
		return [0, legCount];
	}
	const fromSeq = random.int(0, legCount - 1);
	return [fromSeq, random.int(fromSeq + 1, legCount)];
};

const methodFor = (random: TRandom, channel: TSalesChannel): TPaymentMethod =>
	random.chance(channel === SALES_CHANNEL.WEB || channel === SALES_CHANNEL.COUNTER ? 0.65 : 0.3)
		? PAYMENT_METHOD.QRIS
		: PAYMENT_METHOD.VIRTUAL_ACCOUNT;

const seatLegLoad = (seats: readonly TSeatOccupancy[], legCount: number): number =>
	A.reduce(seats, 0, (sum, seat) => sum + legCountOf(soldMaskOf(seat), legCount)) /
	Math.max(1, A.length(seats) * legCount);

const purchaseTime = (input: TTripPlanInput, boardingAt: number): readonly [number, number] => {
	const latest = Math.min(input.now - 5 * MINUTE_MS, boardingAt - 30 * MINUTE_MS);
	const createdAt = latest - Math.floor(input.random.next() * 6 * DAY_MS);
	return [createdAt, Math.min(createdAt + input.random.int(2, 9) * MINUTE_MS, input.now - MINUTE_MS)];
};

export const emptyOccupancy = (
	layoutCode: TLayoutCode,
	blockedSeats: readonly string[] = [],
): readonly TSeatOccupancy[] =>
	A.mapWithIndex(seatLabels(layoutCode), (position, label) => ({
		label,
		position,
		blocked: A.includes(blockedSeats, label),
		sales: [],
		holds: [],
	}));

const withSale = (
	seats: readonly TSeatOccupancy[],
	labels: readonly string[],
	ref: string,
	mask: number,
): readonly TSeatOccupancy[] =>
	A.map(seats, (seat) =>
		A.includes(labels, seat.label) ? { ...seat, sales: [...seat.sales, { ref, legMask: mask }] } : seat,
	);

const planOne = (
	input: TTripPlanInput,
	seats: readonly TSeatOccupancy[],
	index: number,
): TPlannedBooking | null => {
	const legCount = A.length(input.legFares);
	const random = input.random;
	const [fromSeq, toSeq] = pickSegment(random, legCount);
	const count = random.weighted<number>([
		[1, 55],
		[2, 30],
		[3, 15],
	]);
	const mask = segmentMask(fromSeq, toSeq);
	const chosen = allocateSeats({ seats, requestMask: mask, count, preferred: [], excludeHoldId: null });
	if (chosen === null) {
		return null;
	}
	const fare = quoteFare({
		legFares: input.legFares,
		fromSeq,
		toSeq,
		vehicleClass: input.vehicleClass,
		legLoadPercents: A.map(legLoads(seats, legCount), (load) => loadPercent(load.sold, A.length(seats))),
		weekendUplift: false,
	});
	const channel = random.weighted(CHANNEL_WEIGHTS);
	const contact = syntheticPerson(random);
	const boardingAt = A.getUnsafe(input.stopTimes, fromSeq);
	const [createdAt, confirmedAt] = purchaseTime(input, boardingAt);
	const boarded = boardingAt < input.now && random.chance(BOARDED_SHARE);
	return {
		saleId: `sale-${input.tripId}-${index}`,
		code: syntheticCode(random, 8),
		seats: chosen,
		fromSeq,
		toSeq,
		channel,
		method: methodFor(random, channel),
		amount: fare.amount * A.length(chosen),
		fareRule: fare.rule,
		contact,
		passengerNames: A.mapWithIndex(chosen, (position) =>
			position === 0 ? contact.name : syntheticPerson(random).name,
		),
		createdAt,
		confirmedAt,
		boardedAt: boarded ? boardingAt - random.int(1, 12) * MINUTE_MS : null,
	};
};

export const planTripBookings = (input: TTripPlanInput): readonly TPlannedBooking[] =>
	A.reduce(
		A.makeWithIndex(MAX_ATTEMPTS, (index) => index),
		{
			seats: emptyOccupancy(input.layoutCode, input.blockedSeats),
			bookings: [] as readonly TPlannedBooking[],
		},
		(state, index) => {
			if (seatLegLoad(state.seats, A.length(input.legFares)) >= input.targetLoad) {
				return state;
			}
			const booking = planOne(input, state.seats, index);
			return booking === null
				? state
				: {
						seats: withSale(
							state.seats,
							booking.seats,
							booking.saleId,
							segmentMask(booking.fromSeq, booking.toSeq),
						),
						bookings: [...state.bookings, booking],
					};
		},
	).bookings;
