import { A } from "@mobily/ts-belt";
import { BOOKING_STATUS, type TBookingStatus } from "@trayek/contracts";
import { OPEN_STATUSES, placeholders } from "./booking-repo";

export const transitionStatement = (
	db: D1Database,
	bookingId: string,
	from: readonly TBookingStatus[],
	to: TBookingStatus,
	now: number,
): D1PreparedStatement =>
	db
		.prepare(
			`UPDATE bookings SET status = ?, updated_at = ? WHERE id = ? AND status IN (${placeholders(A.length(from))})`,
		)
		.bind(to, now, bookingId, ...from);

export const transitionBooking = async (
	db: D1Database,
	bookingId: string,
	from: readonly TBookingStatus[],
	to: TBookingStatus,
	now: number,
): Promise<boolean> => {
	const result = await transitionStatement(db, bookingId, from, to, now).run();
	return result.meta.changes > 0;
};

export const markHoldsExpired = async (
	db: D1Database,
	holdIds: readonly string[],
	now: number,
): Promise<void> => {
	await db.batch([
		...A.map(holdIds, (holdId) =>
			db
				.prepare(
					`UPDATE bookings SET status = ?, updated_at = ? WHERE hold_id = ? AND status IN (${placeholders(A.length(OPEN_STATUSES))})`,
				)
				.bind(BOOKING_STATUS.EXPIRED, now, holdId, ...OPEN_STATUSES),
		),
	]);
};
