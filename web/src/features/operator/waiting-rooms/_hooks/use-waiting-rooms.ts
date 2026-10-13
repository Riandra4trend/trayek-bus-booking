import { type UseQueryResult, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	API_PATH,
	fillPath,
	type TWaitingRoomInput,
	type TWaitingRoomsResponse,
	type TWaitingRoomView,
} from "@trayek/contracts";
import { useState } from "react";
import { apiRequest, HTTP_METHOD } from "../../../../lib/api-client";
import { QUERY_KEY } from "../../../../shared/query-keys";
import {
	draftInput,
	draftOf,
	isDirty,
	parsedBurst,
	parsedRate,
	type TRoomDraft,
	toggledInput,
} from "./room-form-logic";

const ROOMS_REFRESH_MS = 3000;
export const SURGE_ARRIVALS = 150;

export const useWaitingRooms = (date: string): UseQueryResult<TWaitingRoomsResponse> =>
	useQuery({
		queryKey: [QUERY_KEY.WAITING_ROOMS, date],
		queryFn: ({ signal }): Promise<TWaitingRoomsResponse> =>
			apiRequest<TWaitingRoomsResponse>(`${API_PATH.OPERATOR_WAITING_ROOMS}?date=${date}`, { signal }),
		refetchInterval: ROOMS_REFRESH_MS,
	});

export type TRoomForm = {
	draft: TRoomDraft;
	rateValid: boolean;
	burstValid: boolean;
	canSave: boolean;
	saving: boolean;
	surging: boolean;
	error: Error | null;
	setRate: (value: string) => void;
	setBurst: (value: string) => void;
	toggle: () => void;
	save: () => void;
	surge: () => void;
};

export const useRoomForm = (room: TWaitingRoomView): TRoomForm => {
	const [draft, setDraft] = useState<TRoomDraft>(() => draftOf(room));
	const queryClient = useQueryClient();
	const roomPath = { routeId: room.routeId, date: room.serviceDate };
	const refresh = (): Promise<void> =>
		queryClient.invalidateQueries({ queryKey: [QUERY_KEY.WAITING_ROOMS, room.serviceDate] });
	const configure = useMutation({
		mutationFn: (input: TWaitingRoomInput): Promise<TWaitingRoomView> =>
			apiRequest<TWaitingRoomView>(fillPath(API_PATH.OPERATOR_WAITING_ROOM, roomPath), {
				method: HTTP_METHOD.PUT,
				body: input,
			}),
		onSettled: refresh,
	});
	const surge = useMutation({
		mutationFn: (): Promise<TWaitingRoomView> =>
			apiRequest<TWaitingRoomView>(fillPath(API_PATH.DEV_WAITING_ROOM_SURGE, roomPath), {
				method: HTTP_METHOD.POST,
				body: { arrivals: SURGE_ARRIVALS },
			}),
		onSettled: refresh,
	});
	const input = draftInput(draft, room.enabled);
	return {
		draft,
		rateValid: parsedRate(draft) !== null,
		burstValid: parsedBurst(draft) !== null,
		canSave: input !== null && isDirty(draft, room) && !configure.isPending,
		saving: configure.isPending,
		surging: surge.isPending,
		error: configure.error ?? surge.error,
		setRate: (value) => setDraft((current) => ({ ...current, ratePerMinute: value })),
		setBurst: (value) => setDraft((current) => ({ ...current, burst: value })),
		toggle: () => configure.mutate(toggledInput(draft, room)),
		save: () => {
			if (input !== null) {
				configure.mutate(input);
			}
		},
		surge: () => surge.mutate(),
	};
};
