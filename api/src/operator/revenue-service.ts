import { A, D } from "@mobily/ts-belt";
import {
	isLayoutCode,
	seatLabels,
	type TRevenueBreakdown,
	type TRevenueDay,
	type TRevenueSummary,
} from "@trayek/contracts";
import type { TRequestDeps } from "../platform/http/types";
import { addDays, wibDateOf, wibDayWindow } from "../platform/time";
import { loadPercent } from "../pricing/fare";
import {
	listConfirmedSales,
	listTicketLegs,
	listTripCapacity,
	type TSaleRow,
	type TTicketLegRow,
	type TTripCapacityRow,
} from "./operator-repo";

const UNKNOWN_KEY = "UNKNOWN";

export type TSeatLegStats = {
	seatLegsSold: number;
	seatLegsCapacity: number;
	resoldSeatLegs: number;
};

const total = (rows: readonly TSaleRow[]): number => A.reduce(rows, 0, (sum, row) => sum + row.amount);
const seats = (rows: readonly TSaleRow[]): number => A.reduce(rows, 0, (sum, row) => sum + row.seat_count);

const breakdown = (
	rows: readonly TSaleRow[],
	keyOf: (row: TSaleRow) => string,
	labelOf: (row: TSaleRow) => string,
): readonly TRevenueBreakdown[] =>
	A.sortBy(
		A.filterMap(D.values(A.groupBy(rows, keyOf)), (group) => {
			const first = group === undefined ? undefined : A.head(group);
			return group === undefined || first === undefined || first === null
				? undefined
				: { key: keyOf(first), label: labelOf(first), revenue: total(group), tickets: seats(group) };
		}),
		(item) => -item.revenue,
	);

export const summarizeDays = (rows: readonly TSaleRow[], dates: readonly string[]): readonly TRevenueDay[] =>
	A.map(dates, (date) => {
		const sameDay = A.filter(rows, (row) => wibDateOf(row.confirmed_at) === date);
		return { date, revenue: total(sameDay), tickets: seats(sameDay) };
	});

const legsOf = (ticket: TTicketLegRow): number => ticket.to_seq - ticket.from_seq;

export const seatLegStats = (
	trips: readonly TTripCapacityRow[],
	tickets: readonly TTicketLegRow[],
): TSeatLegStats => {
	const capacity = A.reduce(
		trips,
		0,
		(sum, trip) =>
			sum + (isLayoutCode(trip.layout_code) ? A.length(seatLabels(trip.layout_code)) * trip.leg_count : 0),
	);
	const sold = A.reduce(tickets, 0, (sum, ticket) => sum + legsOf(ticket));
	const groups = D.values(A.groupBy(tickets, (ticket) => `${ticket.trip_id}/${ticket.seat}`));
	const resold = A.reduce(groups, 0, (sum, group) => {
		const ordered = A.sortBy(group ?? [], (ticket) => ticket.from_seq);
		return sum + A.reduce(A.drop(ordered, 1), 0, (legs, ticket) => legs + legsOf(ticket));
	});
	return { seatLegsSold: sold, seatLegsCapacity: capacity, resoldSeatLegs: resold };
};

export const revenueSummary = async (deps: TRequestDeps, days: number): Promise<TRevenueSummary> => {
	const toDate = wibDateOf(deps.now);
	const fromDate = addDays(toDate, -(days - 1));
	const start = wibDayWindow(fromDate).start;
	const end = wibDayWindow(toDate).end;
	const [sales, trips, tickets] = await Promise.all([
		listConfirmedSales(deps.env.DB, start, end),
		listTripCapacity(deps.env.DB, start, end),
		listTicketLegs(deps.env.DB, start, end),
	]);
	const stats = seatLegStats(trips, tickets);
	const revenue = total(sales);
	const ticketCount = seats(sales);
	return {
		fromDate,
		toDate,
		revenue,
		tickets: ticketCount,
		bookings: A.length(sales),
		averageFare: ticketCount === 0 ? 0 : Math.round(revenue / ticketCount),
		seatLegsSold: stats.seatLegsSold,
		seatLegsCapacity: stats.seatLegsCapacity,
		loadFactorPercent: loadPercent(stats.seatLegsSold, stats.seatLegsCapacity),
		resoldSeatLegs: stats.resoldSeatLegs,
		days: summarizeDays(
			sales,
			A.makeWithIndex(days, (index) => addDays(fromDate, index)),
		),
		byRoute: breakdown(
			sales,
			(row) => row.route_code,
			(row) => row.route_name,
		),
		byMethod: breakdown(
			sales,
			(row) => row.method ?? UNKNOWN_KEY,
			(row) => row.method ?? UNKNOWN_KEY,
		),
		byChannel: breakdown(
			sales,
			(row) => row.channel,
			(row) => row.channel,
		),
	};
};
