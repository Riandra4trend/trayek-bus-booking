import { QueryClientProvider } from "@tanstack/react-query";
import { type FC, type ReactElement, useState } from "react";
import { RouterProvider } from "react-router";
import { createQueryClient } from "../lib/query-client";
import { createAppRouter } from "./router";

export const App: FC = (): ReactElement => {
	const [queryClient] = useState(createQueryClient);
	const [router] = useState(createAppRouter);
	return (
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>
	);
};
