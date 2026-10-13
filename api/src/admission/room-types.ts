export type TRoomSettings = {
	enabled: boolean;
	ratePerMinute: number;
	burst: number;
};

export type TRoomTicket = {
	ticketId: string;
	seq: number;
	joinedAt: number;
	admittedAt: number | null;
};

export type TRoomTicketState = {
	ticketId: string;
	joinedAt: number;
	admittedAt: number | null;
	position: number;
	waitMs: number;
};

export type TRoomCounts = {
	waiting: number;
	admitted: number;
};

export type TRoomStats = TRoomCounts & {
	tokens: number;
	clearInMs: number;
};
