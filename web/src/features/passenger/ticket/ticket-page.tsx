import { A } from "@mobily/ts-belt";
import { ERROR_CODE, type TTicketsResponse } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { match } from "ts-pattern";
import { BUTTON_SIZE, BUTTON_VARIANT, buttonClass } from "../../../components/button";
import { EmptyState } from "../../../components/empty-state";
import { ErrorState } from "../../../components/error-state";
import { ICON, Icon } from "../../../components/icon";
import { Skeleton } from "../../../components/skeleton";
import { isApiError } from "../../../lib/api-error";
import { TICKET_MESSAGE } from "../../../messages/ticket/message";
import { QUERY_STATUS } from "../../../shared/query-keys";
import { APP_ROUTE, bookingPath } from "../../../shared/routes";
import { useBookingCode } from "../checkout/_hooks/use-booking";
import { TicketCard } from "./_components/ticket-card";
import { useCopy, useTickets } from "./_hooks/use-tickets";

type TNotReadyProps = {
	code: string;
};

const NotReady: FC<TNotReadyProps> = (props): ReactElement => (
	<EmptyState
		icon={ICON.TICKET}
		title={TICKET_MESSAGE.NOT_READY_TITLE}
		body={TICKET_MESSAGE.NOT_READY_BODY}
		action={
			<Link
				to={bookingPath(APP_ROUTE.PAYMENT, props.code)}
				className={buttonClass(BUTTON_VARIANT.CTA, BUTTON_SIZE.MD, false)}
			>
				{TICKET_MESSAGE.TO_PAYMENT}
			</Link>
		}
	/>
);

const TicketsLoading: FC = (): ReactElement => (
	<div className="mx-auto flex max-w-md flex-col gap-4 px-4 py-6">
		<Skeleton className="h-20 w-full rounded-card" />
		<Skeleton className="h-[30rem] w-full rounded-panel" />
	</div>
);

type TTicketsFailedProps = {
	code: string;
	error: unknown;
	onRetry: () => void;
};

const TicketsFailed: FC<TTicketsFailedProps> = (props): ReactElement => (
	<div className="mx-auto max-w-md px-4 py-6">
		{isApiError(props.error) && props.error.code === ERROR_CODE.TICKETS_NOT_ISSUED ? (
			<NotReady code={props.code} />
		) : (
			<ErrorState error={props.error} onRetry={props.onRetry} />
		)}
	</div>
);

type TTicketListProps = {
	data: TTicketsResponse;
};

const TicketList: FC<TTicketListProps> = (props): ReactElement => {
	const copy = useCopy();
	return (
		<div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-6">
			<section className="flex items-center gap-3 rounded-card bg-success-soft px-4 py-3">
				<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success text-cream">
					<Icon name={ICON.CHECK} />
				</span>
				<div>
					<h1 className="text-base font-extrabold text-success">{TICKET_MESSAGE.SUCCESS_TITLE}</h1>
					<p className="text-sm text-ink">{TICKET_MESSAGE.SUCCESS_BODY}</p>
				</div>
			</section>
			{A.map(props.data.tickets, (ticket) => (
				<TicketCard
					key={ticket.id}
					ticket={ticket}
					copied={copy.copiedId === ticket.id}
					onCopy={() => copy.copy(ticket.id, ticket.token)}
				/>
			))}
			<p className="flex items-start gap-2 text-xs text-ink-muted">
				<Icon name={ICON.SHIELD} className="h-4 w-4 shrink-0 text-primary" />
				{TICKET_MESSAGE.SIGNED_NOTE}
			</p>
			<Link to={APP_ROUTE.HOME} className={buttonClass(BUTTON_VARIANT.SECONDARY, BUTTON_SIZE.LG, true)}>
				{TICKET_MESSAGE.BACK_HOME}
			</Link>
		</div>
	);
};

export const TicketPage: FC = (): ReactElement => {
	const code = useBookingCode();
	const tickets = useTickets(code);
	return match(tickets)
		.with({ status: QUERY_STATUS.PENDING }, () => <TicketsLoading />)
		.with({ status: QUERY_STATUS.ERROR }, (query) => (
			<TicketsFailed code={code} error={query.error} onRetry={() => void query.refetch()} />
		))
		.with({ status: QUERY_STATUS.SUCCESS }, (query) => <TicketList data={query.data} />)
		.exhaustive();
};
