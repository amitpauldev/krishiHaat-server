import express from "express";
import cors from "cors";
import { env } from "./config/env.js";

import connectDB from "./config/db.js";

import cropRoutes from "./modules/crop/crop.route.js";
import batchRoutes, {
	operatorStatsRouter,
} from "./modules/batch/batch.route.js";
import orderRoutes from "./modules/order/order.route.js";
import paymentRoutes from "./modules/payment/payment.route.js";
import aiRoutes from "./modules/ai/ai.route.js";

const app = express();

// Middlewares
app.use(
	cors({
		origin: env.clientUrl, //env.nodeEnv === "development" ? env.clientUrl : "*",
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

// Middleware to ensure database connection is established before processing requests
app.use(async (req, res, next) => {
	try {
		await connectDB();
		next();
	} catch (error) {
		console.error("MongoDB error:", error.message);

		res.status(503).json({
			success: false,
			message: "Database connection unavailable",
		});
	}
});

// API Routes will be added here
app.use("/api/crops", cropRoutes);

app.use("/api/batches", batchRoutes);
app.use("/api", operatorStatsRouter);

app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/ai", aiRoutes);

export default app;
