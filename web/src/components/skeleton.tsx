import type { FC, ReactElement } from "react";

type TSkeletonProps = {
	className?: string;
};

export const Skeleton: FC<TSkeletonProps> = (props): ReactElement => (
	<div aria-hidden="true" className={`skeleton rounded-field ${props.className ?? "h-4 w-full"}`} />
);
