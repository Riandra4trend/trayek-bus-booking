import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	API_PATH,
	fillPath,
	type TMatrixRow,
	type TSeatBlockResult,
	type TSeatMatrix,
} from "@trayek/contracts";
import { apiRequest, HTTP_METHOD } from "../../../../lib/api-client";
import { QUERY_KEY } from "../../../../shared/query-keys";
import { rowFor, type TTripView } from "./use-trip-operations";

type TSeatBlockRequest = {
	seat: string;
	blocked: boolean;
};

export type TSeatInspector = {
	row: TMatrixRow | null;
	pending: boolean;
	error: Error | null;
	select: (seat: string) => void;
	close: () => void;
	setBlocked: (blocked: boolean) => void;
};

export const useSeatInspector = (view: TTripView, matrix: TSeatMatrix): TSeatInspector => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		mutationFn: (request: TSeatBlockRequest): Promise<TSeatBlockResult> =>
			apiRequest<TSeatBlockResult>(
				fillPath(API_PATH.OPERATOR_TRIP_SEAT, { tripId: view.tripId, seat: request.seat }),
				{
					method: HTTP_METHOD.PUT,
					body: { blocked: request.blocked },
				},
			),
		onSettled: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY.SEAT_MATRIX, view.tripId] }),
	});
	return {
		row: rowFor(matrix, view.seat),
		pending: mutation.isPending,
		error: mutation.error,
		select: (seat) => {
			mutation.reset();
			view.setSeat(seat === view.seat ? null : seat);
		},
		close: () => {
			mutation.reset();
			view.setSeat(null);
		},
		setBlocked: (blocked) => {
			if (view.seat !== null) {
				mutation.mutate({ seat: view.seat, blocked });
			}
		},
	};
};
