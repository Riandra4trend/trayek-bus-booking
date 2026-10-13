import { type ComponentProps, type FC, type ReactElement, useId } from "react";
import { match, P } from "ts-pattern";

type TFieldProps = ComponentProps<"input"> & {
	label: string;
	error?: string;
	hint?: string;
};

export const Field: FC<TFieldProps> = (props): ReactElement => {
	const { label, error, hint, className, ...rest } = props;
	const id = useId();
	const describedBy = match({ error, hint })
		.with({ error: P.string }, () => `${id}-error`)
		.with({ hint: P.string }, () => `${id}-hint`)
		.otherwise(() => undefined);
	return (
		<div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
			<label htmlFor={id} className="text-sm font-semibold text-ink">
				{label}
			</label>
			<input
				id={id}
				aria-invalid={error !== undefined}
				aria-describedby={describedBy}
				className={`h-12 rounded-field border bg-surface px-3.5 text-base text-ink placeholder:text-ink-faint ${
					error === undefined ? "border-line" : "border-danger"
				}`}
				{...rest}
			/>
			{error === undefined ? null : (
				<p id={`${id}-error`} className="text-xs font-medium text-danger">
					{error}
				</p>
			)}
			{hint === undefined || error !== undefined ? null : (
				<p id={`${id}-hint`} className="text-xs text-ink-muted">
					{hint}
				</p>
			)}
		</div>
	);
};
