import { CHECK_IN_RESULT } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { ICON, Icon } from "../../../../components/icon";
import { formatTime } from "../../../../lib/format";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";
import type { TScan } from "../_hooks/use-check-in";

type TTone = { box: string; badge: string; title: string };

const toneOf = (scan: TScan): TTone =>
	match(scan)
		.with({ ok: true, response: { result: CHECK_IN_RESULT.BOARDED } }, () => ({
			box: "border-success/40 bg-success-soft",
			badge: "bg-success text-cream",
			title: OPERATOR_MESSAGE.SCAN_OK_TITLE,
		}))
		.with({ ok: true }, () => ({
			box: "border-warning/40 bg-warning-soft",
			badge: "bg-warning text-cream",
			title: OPERATOR_MESSAGE.SCAN_REPEAT_TITLE,
		}))
		.with({ ok: false }, () => ({
			box: "border-danger/40 bg-danger-soft",
			badge: "bg-danger text-cream",
			title: OPERATOR_MESSAGE.SCAN_FAIL_TITLE,
		}))
		.exhaustive();

type TScanResultProps = {
	scan: TScan;
	large: boolean;
};

export const ScanResult: FC<TScanResultProps> = (props): ReactElement => {
	const tone = toneOf(props.scan);
	return (
		<div role="status" className={`flex items-start gap-4 rounded-card border p-4 ${tone.box}`}>
			<span
				className={`flex shrink-0 items-center justify-center rounded-full ${tone.badge} ${props.large ? "h-14 w-14" : "h-9 w-9"}`}
			>
				<Icon
					name={props.scan.ok ? ICON.CHECK : ICON.CLOSE}
					className={props.large ? "h-7 w-7" : "h-5 w-5"}
				/>
			</span>
			<div className="min-w-0 flex-1">
				<p className={`font-extrabold text-ink ${props.large ? "text-xl" : "text-sm"}`}>{tone.title}</p>
				{props.scan.ok ? (
					<p className="text-sm text-ink">
						<span className="font-bold">{props.scan.response.passengerName}</span> {COMMON_MESSAGE.SEPARATOR}{" "}
						{COMMON_MESSAGE.SEAT} {props.scan.response.seat} {COMMON_MESSAGE.SEPARATOR}{" "}
						{props.scan.response.fromName} {COMMON_MESSAGE.ARROW} {props.scan.response.toName}
						<span className="block text-xs text-ink-muted">
							<span className="font-mono">{props.scan.response.bookingCode}</span> {COMMON_MESSAGE.SEPARATOR}{" "}
							{formatTime(props.scan.response.boardedAt)} {COMMON_MESSAGE.WIB}
						</span>
					</p>
				) : (
					<p className="text-sm text-ink">
						{props.scan.message}
						{props.scan.boardingStop === null ? null : (
							<span className="block font-semibold">
								{OPERATOR_MESSAGE.BOARDS_AT} {props.scan.boardingStop}
							</span>
						)}
					</p>
				)}
			</div>
			<span className="tabular shrink-0 text-xs text-ink-muted">{formatTime(props.scan.at)}</span>
		</div>
	);
};
