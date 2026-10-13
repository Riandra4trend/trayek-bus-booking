import type { FC, ReactElement } from "react";
import { Skeleton } from "../../../../components/skeleton";

export const SeatSkeleton: FC = (): ReactElement => (
	<div className="flex flex-col gap-4">
		<Skeleton className="h-16 w-2/3" />
		<Skeleton className="h-28 w-full rounded-card" />
		<Skeleton className="mx-auto h-96 w-64 rounded-card" />
	</div>
);
