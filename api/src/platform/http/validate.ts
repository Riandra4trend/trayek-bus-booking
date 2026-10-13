import { A } from "@mobily/ts-belt";
import { ERROR_CODE } from "@trayek/contracts";
import type { z } from "zod";
import { VALIDATION_MESSAGE } from "../../messages/errors/message";
import { appError } from "../errors";
import type { TAppContext } from "./types";

export const VALIDATION_LOCATION = {
	BODY: "body",
	QUERY: "query",
	PATH: "path",
} as const;

export type TValidationIssue = {
	loc: readonly string[];
	msg: string;
};

const toIssues = (error: z.ZodError, root: string): readonly TValidationIssue[] =>
	A.map(error.issues, (issue) => ({
		loc: [root, ...A.map(issue.path, (segment) => String(segment))],
		msg: issue.message,
	}));

export const parseWith = <TSchema extends z.ZodType>(
	schema: TSchema,
	value: unknown,
	root: string,
): z.output<TSchema> => {
	const result = schema.safeParse(value);
	if (!result.success) {
		throw appError(ERROR_CODE.VALIDATION_ERROR, toIssues(result.error, root));
	}
	return result.data;
};

export const parseJson = (raw: string): unknown => {
	try {
		return JSON.parse(raw) as unknown;
	} catch {
		throw appError(ERROR_CODE.VALIDATION_ERROR, [
			{ loc: [VALIDATION_LOCATION.BODY], msg: VALIDATION_MESSAGE.INVALID_JSON },
		]);
	}
};

export const parseBody = async <TSchema extends z.ZodType>(
	c: TAppContext,
	schema: TSchema,
): Promise<z.output<TSchema>> => parseWith(schema, parseJson(await c.req.text()), VALIDATION_LOCATION.BODY);

export const parseQuery = <TSchema extends z.ZodType>(c: TAppContext, schema: TSchema): z.output<TSchema> =>
	parseWith(schema, c.req.query(), VALIDATION_LOCATION.QUERY);
