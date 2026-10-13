import type { z } from "zod";
import type { TAppContext } from "../platform/http/types";
import { parseWith, VALIDATION_LOCATION } from "../platform/http/validate";

export const PATH_PARAM = {
	TRIP_ID: "tripId",
	CODE: "code",
	PAYMENT_ID: "paymentId",
	SEAT: "seat",
	TICKET_ID: "ticketId",
	ROUTE_ID: "routeId",
	DATE: "date",
} as const;
export type TPathParam = (typeof PATH_PARAM)[keyof typeof PATH_PARAM];

export const QUERY_PARAM = {
	BOOKING: "booking",
} as const;

export const pathParam = (c: TAppContext, name: TPathParam): string => c.req.param(name) ?? "";

export const bookingCodeParam = (c: TAppContext): string => pathParam(c, PATH_PARAM.CODE).toUpperCase();

export const parsedParam = <TSchema extends z.ZodType>(
	c: TAppContext,
	name: TPathParam,
	schema: TSchema,
): z.output<TSchema> => parseWith(schema, pathParam(c, name), VALIDATION_LOCATION.PATH);
