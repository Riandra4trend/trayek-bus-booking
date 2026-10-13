import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router";
import { PassengerLayout } from "../features/passenger/layout/passenger-layout";
import { SearchPage } from "../features/passenger/search/search-page";
import { APP_ROUTE } from "../shared/routes";
import { NotFoundPage } from "./not-found-page";
import { RouteErrorPage } from "./route-error-page";

type TLazyRoute = () => Promise<{ Component: ComponentType }>;

const page =
	<TModule,>(load: () => Promise<TModule>, pick: (module: TModule) => ComponentType): TLazyRoute =>
	async (): Promise<{ Component: ComponentType }> => ({ Component: pick(await load()) });

export const createAppRouter = (): ReturnType<typeof createBrowserRouter> =>
	createBrowserRouter([
		{
			path: APP_ROUTE.HOME,
			element: <PassengerLayout />,
			errorElement: <RouteErrorPage />,
			children: [
				{ index: true, element: <SearchPage /> },
				{
					path: APP_ROUTE.RESULTS,
					lazy: page(
						() => import("../features/passenger/results/results-page"),
						(module) => module.ResultsPage,
					),
				},
				{
					path: APP_ROUTE.TRIP,
					lazy: page(
						() => import("../features/passenger/seats/seat-page"),
						(module) => module.SeatPage,
					),
				},
				{
					path: APP_ROUTE.PASSENGERS,
					lazy: page(
						() => import("../features/passenger/checkout/passenger-details-page"),
						(module) => module.PassengerDetailsPage,
					),
				},
				{
					path: APP_ROUTE.PAYMENT,
					lazy: page(
						() => import("../features/passenger/checkout/payment-page"),
						(module) => module.PaymentPage,
					),
				},
				{
					path: APP_ROUTE.TICKETS,
					lazy: page(
						() => import("../features/passenger/ticket/ticket-page"),
						(module) => module.TicketPage,
					),
				},
			],
		},
		{
			path: APP_ROUTE.OPERATOR,
			lazy: page(
				() => import("../features/operator/layout/operator-layout"),
				(module) => module.OperatorLayout,
			),
			errorElement: <RouteErrorPage />,
			children: [
				{
					index: true,
					lazy: page(
						() => import("../features/operator/trips/trips-page"),
						(module) => module.TripsPage,
					),
				},
				{
					path: APP_ROUTE.OPERATOR_TRIP,
					lazy: page(
						() => import("../features/operator/trip/trip-detail-page"),
						(module) => module.TripDetailPage,
					),
				},
				{
					path: APP_ROUTE.OPERATOR_CHECK_IN,
					lazy: page(
						() => import("../features/operator/check-in/check-in-page"),
						(module) => module.CheckInPage,
					),
				},
				{
					path: APP_ROUTE.OPERATOR_REVENUE,
					lazy: page(
						() => import("../features/operator/revenue/revenue-page"),
						(module) => module.RevenuePage,
					),
				},
				{
					path: APP_ROUTE.OPERATOR_WAITING_ROOMS,
					lazy: page(
						() => import("../features/operator/waiting-rooms/waiting-rooms-page"),
						(module) => module.WaitingRoomsPage,
					),
				},
			],
		},
		{ path: "*", element: <NotFoundPage /> },
	]);
