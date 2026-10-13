import { A } from "@mobily/ts-belt";
import { LAYOUT_CODE, VEHICLE_CLASS } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { overlaps, segmentMask } from "../../src/inventory/bitmask";
import { MINUTE_MS } from "../../src/platform/time";
import { createRandom } from "../../src/seed/prng";
import { planTripBookings, type TTripPlanInput } from "../../src/seed/seed-plan";

const NOW = Date.parse("2026-10-14T05:00:00Z");
const STOP_OFFSETS: readonly number[] = [0, 80, 215, 305, 370, 480];

const input = (seed: number, blockedSeats: readonly string[] = []): TTripPlanInput => ({
	tripId: "trip-plan",
	layoutCode: LAYOUT_CODE.EXECUTIVE_32,
	vehicleClass: VEHICLE_CLASS.EXECUTIVE,
	legFares: [45000, 85000, 45000, 35000, 60000],
	stopTimes: A.map(STOP_OFFSETS, (offset) => NOW + 3 * 60 * MINUTE_MS + offset * MINUTE_MS),
	blockedSeats,
	now: NOW,
	targetLoad: 0.7,
	random: createRandom(seed),
});

describe("planTripBookings", () => {
	it("is deterministic for a given seed", () => {
		expect(planTripBookings(input(7))).toEqual(planTripBookings(input(7)));
	});

	it("never sells the same seat twice on the same leg", () => {
		const bookings = planTripBookings(input(11));
		const sales = A.flat(
			A.map(bookings, (booking) =>
				A.map(booking.seats, (seat) => ({ seat, mask: segmentMask(booking.fromSeq, booking.toSeq) })),
			),
		);
		A.forEachWithIndex(sales, (index, sale) => {
			A.forEach(A.drop(sales, index + 1), (other) => {
				expect(sale.seat === other.seat && overlaps(sale.mask, other.mask)).toBe(false);
			});
		});
	});

	it("reaches the target load with synthetic contacts and buys before the trip", () => {
		const bookings = planTripBookings(input(3));
		const seatLegs = A.reduce(
			bookings,
			0,
			(sum, booking) => sum + A.length(booking.seats) * (booking.toSeq - booking.fromSeq),
		);
		expect(seatLegs / (32 * 5)).toBeGreaterThanOrEqual(0.7);
		A.forEach(bookings, (booking) => {
			expect(booking.contact.email.endsWith("@example.com")).toBe(true);
			expect(booking.contact.phone.startsWith("+628120000")).toBe(true);
			expect(booking.confirmedAt).toBeLessThan(NOW);
			expect(booking.boardedAt).toBeNull();
		});
	});

	it("never plans a sale on a seat the operator blocked", () => {
		const bookings = planTripBookings(input(5, ["1A", "4C"]));
		const soldSeats = A.flat(A.map(bookings, (booking) => booking.seats));
		expect(A.isNotEmpty(bookings)).toBe(true);
		expect(A.includes(soldSeats, "1A")).toBe(false);
		expect(A.includes(soldSeats, "4C")).toBe(false);
	});
});
