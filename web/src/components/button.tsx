import type { ComponentProps, FC, ReactElement } from "react";
import { match } from "ts-pattern";

export const BUTTON_VARIANT = {
	CTA: "cta",
	PRIMARY: "primary",
	SECONDARY: "secondary",
	GHOST: "ghost",
} as const;
export type TButtonVariant = (typeof BUTTON_VARIANT)[keyof typeof BUTTON_VARIANT];

export const BUTTON_SIZE = {
	MD: "md",
	LG: "lg",
	SM: "sm",
} as const;
export type TButtonSize = (typeof BUTTON_SIZE)[keyof typeof BUTTON_SIZE];

type TButtonProps = ComponentProps<"button"> & {
	variant?: TButtonVariant;
	size?: TButtonSize;
	block?: boolean;
};

export const buttonClass = (variant: TButtonVariant, size: TButtonSize, block: boolean): string => {
	const tone = match(variant)
		.with(BUTTON_VARIANT.CTA, () => "bg-cta text-ink hover:bg-cta-strong shadow-sm")
		.with(BUTTON_VARIANT.PRIMARY, () => "bg-primary text-cream hover:bg-primary-strong")
		.with(
			BUTTON_VARIANT.SECONDARY,
			() => "bg-surface text-primary border border-primary-line hover:bg-primary-soft",
		)
		.with(BUTTON_VARIANT.GHOST, () => "bg-transparent text-primary hover:bg-primary-soft")
		.exhaustive();
	const dimension = match(size)
		.with(BUTTON_SIZE.SM, () => "h-9 px-3 text-sm")
		.with(BUTTON_SIZE.MD, () => "h-11 px-4 text-sm")
		.with(BUTTON_SIZE.LG, () => "h-13 px-6 text-base")
		.exhaustive();
	return `inline-flex items-center justify-center gap-2 rounded-field font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${tone} ${dimension} ${block ? "w-full" : ""}`;
};

export const Button: FC<TButtonProps> = (props): ReactElement => {
	const {
		variant = BUTTON_VARIANT.PRIMARY,
		size = BUTTON_SIZE.MD,
		block = false,
		className,
		type,
		...rest
	} = props;
	return (
		<button
			type={type ?? "button"}
			className={`${buttonClass(variant, size, block)} ${className ?? ""}`}
			{...rest}
		/>
	);
};
