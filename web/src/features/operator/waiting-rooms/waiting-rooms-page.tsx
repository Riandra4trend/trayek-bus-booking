import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Card } from "../../../components/card";
import { DateField } from "../../../components/date-field";
import { EmptyState } from "../../../components/empty-state";
import { ICON, Icon } from "../../../components/icon";
import { QueryView } from "../../../components/query-view";
import { Skeleton } from "../../../components/skeleton";
import { OPERATOR_MESSAGE } from "../../../messages/operator/message";
import { WAITING_ROOM_MESSAGE } from "../../../messages/waiting-room/message";
import { useOperatorDate } from "../trips/_hooks/use-operator-trips";
import { RoomCard } from "./_components/room-card";
import { useWaitingRooms } from "./_hooks/use-waiting-rooms";

const HOW_IT_WORKS: readonly string[] = [
	WAITING_ROOM_MESSAGE.HOW_RATE,
	WAITING_ROOM_MESSAGE.HOW_BURST,
	WAITING_ROOM_MESSAGE.HOW_PASS,
];

const HowItWorks: FC = (): ReactElement => (
	<Card className="flex flex-col gap-3 p-5">
		<h2 className="flex items-center gap-2 text-sm font-bold text-ink">
			<Icon name={ICON.HOURGLASS} className="h-4 w-4 text-primary" />
			{WAITING_ROOM_MESSAGE.HOW_TITLE}
		</h2>
		<ol className="grid gap-2 md:grid-cols-3">
			{A.mapWithIndex(HOW_IT_WORKS, (index, step) => (
				<li key={step} className="flex items-start gap-2 text-sm text-ink-muted">
					<span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
						{index + 1}
					</span>
					{step}
				</li>
			))}
		</ol>
	</Card>
);

const RoomsSkeleton: FC = (): ReactElement => (
	<div className="grid gap-4 xl:grid-cols-3">
		{A.map([0, 1, 2], (index) => (
			<Skeleton key={index} className="h-80 w-full rounded-card" />
		))}
	</div>
);

export const WaitingRoomsPage: FC = (): ReactElement => {
	const [date, setDate] = useOperatorDate();
	const rooms = useWaitingRooms(date);
	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-wrap items-end justify-between gap-4">
				<div className="max-w-3xl">
					<h1 className="text-2xl font-extrabold text-ink">{WAITING_ROOM_MESSAGE.TITLE}</h1>
					<p className="mt-1 text-sm text-ink-muted">{WAITING_ROOM_MESSAGE.SUBTITLE}</p>
				</div>
				<DateField label={OPERATOR_MESSAGE.DATE} value={date} onChange={setDate} />
			</header>
			<HowItWorks />
			<QueryView query={rooms} loading={<RoomsSkeleton />}>
				{(data) =>
					A.isEmpty(data.rooms) ? (
						<EmptyState icon={ICON.HOURGLASS} title={WAITING_ROOM_MESSAGE.EMPTY} />
					) : (
						<div className="grid gap-4 xl:grid-cols-3">
							{A.map(data.rooms, (room) => (
								<RoomCard
									key={`${room.roomId}-${room.enabled}-${room.ratePerMinute}-${room.burst}`}
									room={room}
								/>
							))}
						</div>
					)
				}
			</QueryView>
		</div>
	);
};
