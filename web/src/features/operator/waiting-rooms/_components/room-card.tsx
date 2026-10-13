import type { TWaitingRoomView } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../../../components/button";
import { Card } from "../../../../components/card";
import { Field } from "../../../../components/field";
import { ICON, Icon } from "../../../../components/icon";
import { InlineError } from "../../../../components/inline-error";
import { Switch } from "../../../../components/switch";
import { formatNumber } from "../../../../lib/format";
import { WAITING_ROOM_MESSAGE } from "../../../../messages/waiting-room/message";
import { formatShortDuration } from "../_hooks/room-form-logic";
import { SURGE_ARRIVALS, useRoomForm } from "../_hooks/use-waiting-rooms";

type TRoomCardProps = {
	room: TWaitingRoomView;
};

type TRoomStatProps = {
	label: string;
	value: string;
	highlight: boolean;
};

const RoomStat: FC<TRoomStatProps> = (props): ReactElement => (
	<div
		className={`flex flex-col gap-0.5 rounded-field px-3 py-2 ${props.highlight ? "bg-cta-soft" : "bg-cream"}`}
	>
		<dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{props.label}</dt>
		<dd className="tabular text-lg font-extrabold text-ink">{props.value}</dd>
	</div>
);

export const RoomCard: FC<TRoomCardProps> = (props): ReactElement => {
	const form = useRoomForm(props.room);
	const stats = props.room.stats;
	return (
		<Card className={`flex flex-col gap-4 p-5 ${props.room.enabled ? "ring-2 ring-primary/25" : ""}`}>
			<header className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="font-mono text-xs font-semibold text-ink-muted">{props.room.routeCode}</p>
					<h2 className="text-base font-extrabold leading-snug text-ink">{props.room.routeName}</h2>
				</div>
				<Switch
					checked={props.room.enabled}
					label={WAITING_ROOM_MESSAGE.TOGGLE_LABEL}
					onLabel={WAITING_ROOM_MESSAGE.ACTIVE}
					offLabel={WAITING_ROOM_MESSAGE.INACTIVE}
					disabled={form.saving}
					onChange={form.toggle}
				/>
			</header>
			<dl className="grid grid-cols-2 gap-2">
				<RoomStat
					label={WAITING_ROOM_MESSAGE.WAITING}
					value={`${formatNumber(stats.waiting)} ${WAITING_ROOM_MESSAGE.PEOPLE}`}
					highlight={stats.waiting > 0}
				/>
				<RoomStat
					label={WAITING_ROOM_MESSAGE.ADMITTED}
					value={`${formatNumber(stats.admitted)} ${WAITING_ROOM_MESSAGE.PEOPLE}`}
					highlight={false}
				/>
				<RoomStat label={WAITING_ROOM_MESSAGE.TOKENS} value={formatNumber(stats.tokens)} highlight={false} />
				<RoomStat
					label={WAITING_ROOM_MESSAGE.CLEAR_IN}
					value={formatShortDuration(stats.clearInSeconds)}
					highlight={stats.waiting > 0}
				/>
			</dl>
			<div className="grid grid-cols-2 gap-3">
				<Field
					label={WAITING_ROOM_MESSAGE.RATE}
					type="number"
					inputMode="numeric"
					value={form.draft.ratePerMinute}
					onChange={(event) => form.setRate(event.target.value)}
					error={form.rateValid ? undefined : WAITING_ROOM_MESSAGE.RATE_ERROR}
				/>
				<Field
					label={WAITING_ROOM_MESSAGE.BURST}
					type="number"
					inputMode="numeric"
					value={form.draft.burst}
					onChange={(event) => form.setBurst(event.target.value)}
					error={form.burstValid ? undefined : WAITING_ROOM_MESSAGE.BURST_ERROR}
				/>
			</div>
			<footer className="flex flex-wrap items-center gap-2">
				<Button
					variant={BUTTON_VARIANT.PRIMARY}
					size={BUTTON_SIZE.SM}
					disabled={!form.canSave}
					onClick={form.save}
				>
					{form.saving ? WAITING_ROOM_MESSAGE.SAVING : WAITING_ROOM_MESSAGE.SAVE}
				</Button>
				<Button
					variant={BUTTON_VARIANT.SECONDARY}
					size={BUTTON_SIZE.SM}
					disabled={!props.room.enabled || form.surging}
					onClick={form.surge}
					title={WAITING_ROOM_MESSAGE.SURGE_HINT}
				>
					<Icon name={ICON.USERS} className="h-4 w-4" />
					{WAITING_ROOM_MESSAGE.SURGE} +{SURGE_ARRIVALS}
				</Button>
			</footer>
			{form.error === null ? null : <InlineError error={form.error} />}
		</Card>
	);
};
