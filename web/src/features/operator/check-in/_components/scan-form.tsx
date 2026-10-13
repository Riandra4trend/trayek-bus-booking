import { A } from "@mobily/ts-belt";
import type { TOperatorTrip } from "@trayek/contracts";
import { type FC, type ReactElement, useId } from "react";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../../../components/button";
import { Card } from "../../../../components/card";
import { ICON, Icon } from "../../../../components/icon";
import { formatTime } from "../../../../lib/format";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";
import type { TCheckInState } from "../_hooks/use-check-in";

const selectClass =
	"h-12 w-full rounded-field border border-line bg-surface px-3 text-sm font-semibold text-ink";

type TScanFormProps = {
	trips: readonly TOperatorTrip[];
	state: TCheckInState;
};

export const ScanForm: FC<TScanFormProps> = (props): ReactElement => {
	const tokenId = useId();
	const trip = A.find(props.trips, (candidate) => candidate.tripId === props.state.tripId);
	return (
		<Card className="p-4 sm:p-5">
			<form
				className="flex flex-col gap-4"
				onSubmit={(event) => {
					event.preventDefault();
					props.state.submit();
				}}
			>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<label className="flex flex-col gap-1.5 text-sm font-semibold text-ink">
						{OPERATOR_MESSAGE.TRIP}
						<select
							className={selectClass}
							value={props.state.tripId}
							onChange={(event) => props.state.setTripId(event.target.value)}
						>
							{A.map(props.trips, (option) => (
								<option key={option.tripId} value={option.tripId}>
									{formatTime(option.departsAt)} {COMMON_MESSAGE.SEPARATOR} {option.routeName}{" "}
									{COMMON_MESSAGE.SEPARATOR} {option.vehicleCode}
								</option>
							))}
						</select>
					</label>
					<label className="flex flex-col gap-1.5 text-sm font-semibold text-ink">
						{OPERATOR_MESSAGE.STOP}
						<select
							className={selectClass}
							value={props.state.stopSeq}
							onChange={(event) => props.state.setStopSeq(Number.parseInt(event.target.value, 10))}
						>
							{A.map(trip?.legs ?? [], (leg) => (
								<option key={leg.seq} value={leg.seq}>
									{leg.seq + 1}. {leg.fromName}
								</option>
							))}
						</select>
					</label>
				</div>
				<div className="flex flex-col gap-1.5">
					<label htmlFor={tokenId} className="text-sm font-semibold text-ink">
						{OPERATOR_MESSAGE.TOKEN}
					</label>
					<textarea
						id={tokenId}
						value={props.state.token}
						onChange={(event) => props.state.setToken(event.target.value)}
						placeholder={OPERATOR_MESSAGE.TOKEN_PLACEHOLDER}
						rows={3}
						className="rounded-field border border-line bg-surface px-3 py-2.5 font-mono text-xs text-ink placeholder:font-sans placeholder:text-sm placeholder:text-ink-faint"
					/>
				</div>
				<Button
					type="submit"
					variant={BUTTON_VARIANT.CTA}
					size={BUTTON_SIZE.LG}
					block
					disabled={props.state.mutation.isPending || props.state.token.trim().length === 0}
				>
					<Icon name={ICON.SCAN} />
					{props.state.mutation.isPending ? OPERATOR_MESSAGE.VERIFYING : OPERATOR_MESSAGE.VERIFY}
				</Button>
			</form>
		</Card>
	);
};
