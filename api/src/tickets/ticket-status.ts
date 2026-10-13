export const TICKET_STATUS = {
	ACTIVE: "ACTIVE",
	CANCELLED: "CANCELLED",
} as const;
export type TTicketStatusKey = (typeof TICKET_STATUS)[keyof typeof TICKET_STATUS];
