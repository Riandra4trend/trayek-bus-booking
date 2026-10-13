import { Hono } from "hono";
import { admissionRoutes } from "./http/routes/admission";
import { bookingRoutes } from "./http/routes/bookings";
import { catalogueRoutes } from "./http/routes/catalogue";
import { devRoutes } from "./http/routes/dev";
import { healthRoutes } from "./http/routes/health";
import { operatorRoutes } from "./http/routes/operator";
import { paymentRoutes } from "./http/routes/payments";
import { handleError, handleNotFound } from "./platform/http/error-handler";
import { requestContext } from "./platform/http/request-context";
import type { THonoEnv } from "./platform/http/types";

export const createApp = (): Hono<THonoEnv> => {
	const app = new Hono<THonoEnv>();
	app.use("*", requestContext());
	app.route("/", healthRoutes);
	app.route("/", catalogueRoutes);
	app.route("/", bookingRoutes);
	app.route("/", admissionRoutes);
	app.route("/", paymentRoutes);
	app.route("/", operatorRoutes);
	app.route("/", devRoutes);
	app.notFound(handleNotFound);
	app.onError(handleError);
	return app;
};
