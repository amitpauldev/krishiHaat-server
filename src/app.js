import express from "express";
import cors from "cors";
import { env } from "./config/env.js";

import cropRoutes from "./modules/crop/crop.route.js";
import batchRoutes, {
	operatorStatsRouter,
} from "./modules/batch/batch.route.js";
import orderRoutes from "./modules/order/order.route.js";
import paymentRoutes from "./modules/payment/payment.route.js";

const app = express();

// Middlewares
app.use(
	cors({
		origin: env.clientOrigin, //env.nodeEnv === "development" ? env.clientOrigin : "*",
		credentials: true,
	}),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root Route
app.get("/", (req, res) => {
	res.status(200).json({
		success: true,
		message: "Welcome to KrishiHaat API Server!",
	});
});

// API Routes will be added here
app.use("/api/crops", cropRoutes);

app.use("/api/batches", batchRoutes);
app.use("/api", operatorStatsRouter);

app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);

export default app;
