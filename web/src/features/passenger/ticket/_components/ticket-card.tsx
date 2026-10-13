import type { TTicket } from "@trayek/contracts";
import { QRCodeSVG } from "qrcode.react";
import type { FC, ReactElement } from "react";
import { BADGE_TONE, Badge } from "../../../../components/badge";
import { ICON, Icon } from "../../../../components/icon";
import { formatDay, formatTime } from "../../../../lib/format";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { TICKET_MESSAGE } from "../../../../messages/ticket/message";

type TTicketCardProps = {
	ticket: TTicket;
	copied: boolean;
	onCopy: () => void;
};

const QR_SIZE = 168;

type TStopProps = {
	label: string;
	name: string;
	at: number;
};

const Stop: FC<TStopProps> = (props): ReactElement => (
	<div className="min-w-0">
		<p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{props.label}</p>
		<p className="tabular text-2xl font-extrabold text-ink">{formatTime(props.at)}</p>
		<p className="truncate text-sm font-medium text-ink">{props.name}</p>
	</div>
);

export const TicketCard: FC<TTicketCardProps> = (props): ReactElement => {
	const ticket = props.ticket;
	return (
		<article className="overflow-hidden rounded-panel bg-surface shadow-card" data-ticket={ticket.id}>
			<header className="flex items-center justify-between bg-primary px-5 py-3 text-cream">
				<span className="flex items-center gap-2 text-sm font-bold">
					<Icon name={ICON.TICKET} className="h-5 w-5" />
					{TICKET_MESSAGE.TICKET}
				</span>
				<span className="font-mono text-sm font-bold tracking-widest">{ticket.bookingCode}</span>
			</header>
			<div className="flex flex-col gap-4 px-5 pt-4">
				<p className="text-sm text-ink-muted">
					{ticket.routeName} {COMMON_MESSAGE.SEPARATOR} {formatDay(ticket.from.at)}
				</p>
				<div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
					<Stop label={TICKET_MESSAGE.BOARD_AT} name={ticket.from.stopName} at={ticket.from.at} />
					<Icon name={ICON.ARROW_RIGHT} className="mb-6 h-5 w-5 text-primary" />
					<Stop label={TICKET_MESSAGE.ALIGHT_AT} name={ticket.to.stopName} at={ticket.to.at} />
				</div>
				<dl className="grid grid-cols-2 gap-3 rounded-field bg-cream px-4 py-3 text-sm">
					<div className="col-span-2">
						<dt className="text-[11px] text-ink-muted">{TICKET_MESSAGE.PASSENGER}</dt>
						<dd className="font-bold">{ticket.passengerName}</dd>
					</div>
					<div>
						<dt className="text-[11px] text-ink-muted">{TICKET_MESSAGE.SEAT}</dt>
						<dd className="text-lg font-extrabold text-primary">{ticket.seat}</dd>
					</div>
					<div>
						<dt className="text-[11px] text-ink-muted">{TICKET_MESSAGE.VEHICLE}</dt>
						<dd className="font-bold">{ticket.vehicleCode}</dd>
					</div>
				</dl>
			</div>
			<div className="ticket-edge my-4 h-5 border-t-2 border-dashed border-line" aria-hidden="true" />
			<div className="flex flex-col items-center gap-3 px-5 pb-5">
				<QRCodeSVG
					value={ticket.token}
					size={QR_SIZE}
					level="M"
					fgColor="var(--color-ink)"
					bgColor="var(--color-surface)"
				/>
				{ticket.boardedAt === null ? (
					<p className="text-center text-xs text-ink-muted">
						{TICKET_MESSAGE.SHOW_QR} {ticket.from.stopName}
					</p>
				) : (
					<Badge tone={BADGE_TONE.SUCCESS}>
						{TICKET_MESSAGE.BOARDED} {formatTime(ticket.boardedAt)}
					</Badge>
				)}
				<button
					type="button"
					onClick={props.onCopy}
					className="flex min-h-11 items-center gap-2 rounded-chip border border-primary-line px-4 text-xs font-semibold text-primary hover:bg-primary-soft"
				>
					<Icon name={props.copied ? ICON.CHECK : ICON.COPY} className="h-4 w-4" />
					{props.copied ? COMMON_MESSAGE.COPIED : TICKET_MESSAGE.COPY_CODE}
				</button>
			</div>
		</article>
	);
};
