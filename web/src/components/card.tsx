import type { ComponentProps, FC, ReactElement } from "react";

export const Card: FC<ComponentProps<"section">> = (props): ReactElement => {
	const { className, ...rest } = props;
	return (
		<section
			className={`rounded-card border border-line bg-surface shadow-card ${className ?? ""}`}
			{...rest}
		/>
	);
};
